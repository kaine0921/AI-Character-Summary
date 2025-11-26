import { initializeApp, FirebaseApp, deleteApp, getApps, getApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, User, Auth } from "firebase/auth";
import { getFirestore, doc, getDocs, collection, writeBatch, getDoc, setDoc, Firestore } from "firebase/firestore";
import { FirebaseConfig, Character } from "../types";
import { getCharacters, saveCharacter, importCharacters } from "./storageService";

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

export const initFirebase = (config: FirebaseConfig) => {
    // Basic validation
    if (!config.apiKey || !config.projectId) {
        console.warn("Firebase config missing apiKey or projectId");
        return { app, auth, db };
    }

    try {
        // 1. Check if ANY app is already initialized in the SDK to prevent "[DEFAULT] already exists" error
        if (getApps().length > 0) {
            app = getApp();
            // Update services
            try {
                auth = getAuth(app);
            } catch (e) {
                console.warn("Auth module failed to attach to existing app:", e);
                // Auth might fail if versions mismatched in importmap (fixed now), or if app was in weird state
            }
            db = getFirestore(app);
            console.log("Firebase re-connected to existing app instance");
        } 
        // 2. If no app, initialize new one
        else if (!app) {
            app = initializeApp(config);
            auth = getAuth(app);
            db = getFirestore(app);
            console.log("Firebase initialized successfully");
        }
    } catch (e) {
        console.error("Firebase initialization failed:", e);
        throw e;
    }

    return { app, auth, db };
};

export const resetFirebase = async () => {
    // We try to delete the app from the SDK
    const activeApp = app || (getApps().length > 0 ? getApp() : null);
    
    if (activeApp) {
        try {
            await deleteApp(activeApp);
            console.log("Firebase app deleted");
        } catch (e) {
            console.warn("Error deleting app:", e);
        }
    }
    app = null;
    auth = null;
    db = null;
};

export const loginWithGoogle = async (): Promise<User> => {
    // Double check initialization
    if (!auth) {
        // Try to recover if app exists but auth var is null
        if (getApps().length > 0) {
             try {
                 const existingApp = getApp();
                 auth = getAuth(existingApp);
             } catch (e) {
                 console.error("Fatal: Could not recover Auth instance.", e);
                 throw new Error("Firebase Auth 初始化失敗 (版本衝突或網路問題)。請重新整理頁面。");
             }
        } else {
             throw new Error("Firebase 尚未初始化 (auth is null)。請確認設定已儲存。");
        }
    }
    
    if (!auth) throw new Error("Firebase Auth 初始化失敗。");

    const provider = new GoogleAuthProvider();
    try {
        const result = await signInWithPopup(auth, provider);
        return result.user;
    } catch (error: any) {
        console.error("Google Sign-In Error:", error);
        if (error.code === 'auth/popup-blocked') {
            throw new Error("登入視窗被瀏覽器阻擋。請允許彈出式視窗後再試一次。");
        } else if (error.code === 'auth/popup-closed-by-user') {
            throw new Error("使用者關閉了登入視窗。");
        } else if (error.code === 'auth/cancelled-popup-request') {
             // Benign error, user clicked multiple times or closed quickly
             throw new Error("登入請求已取消。");
        } else if (error.message && error.message.includes("auth has not been registered")) {
             throw new Error("系統偵測到版本衝突，請點擊下方的「重新整理頁面」按鈕來修復。");
        }
        throw error;
    }
};

export const logoutFirebase = async () => {
    if (!auth) return;
    await signOut(auth);
};

export const getCurrentUser = (): User | null => {
    return auth?.currentUser || null;
};

// Upload all local characters to Firestore
// Structure: users/{uid}/characters/{charId}
export const uploadToCloud = async (userId: string, onProgress?: (msg: string) => void) => {
    if (!db) throw new Error("Database not initialized");
    
    const localCharacters = await getCharacters();
    if (localCharacters.length === 0) {
        if(onProgress) onProgress("本地無資料，略過上傳。");
        return;
    }

    const batchSize = 50; // Firestore batch limit is 500, but we keep it safe for large data
    const chunks = [];
    for (let i = 0; i < localCharacters.length; i += batchSize) {
        chunks.push(localCharacters.slice(i, i + batchSize));
    }

    if(onProgress) onProgress(`準備上傳 ${localCharacters.length} 位角色...`);

    let uploadedCount = 0;
    for (const chunk of chunks) {
        const batch = writeBatch(db);
        chunk.forEach(char => {
            const charRef = doc(db, "users", userId, "characters", char.id);
            // Use set with merge: true or simple set. Simple set overwrites completely which is what we want for sync.
            batch.set(charRef, char);
        });
        await batch.commit();
        uploadedCount += chunk.length;
        if(onProgress) onProgress(`已上傳 ${uploadedCount} / ${localCharacters.length}...`);
    }
    
    // Update timestamp metadata
    const metaRef = doc(db, "users", userId);
    await setDoc(metaRef, { lastUploadAt: Date.now(), device: navigator.userAgent }, { merge: true });

    if(onProgress) onProgress("上傳完成！");
};

// Download all characters from Firestore and merge/overwrite local
export const downloadFromCloud = async (userId: string, onProgress?: (msg: string) => void): Promise<number> => {
    if (!db) throw new Error("Database not initialized");

    if(onProgress) onProgress("正在從雲端下載資料...");

    const charsRef = collection(db, "users", userId, "characters");
    const snapshot = await getDocs(charsRef);

    if (snapshot.empty) {
        if(onProgress) onProgress("雲端無資料。");
        return 0;
    }

    const cloudCharacters: Character[] = [];
    snapshot.forEach(doc => {
        cloudCharacters.push(doc.data() as Character);
    });

    if(onProgress) onProgress(`下載完成，正在匯入 ${cloudCharacters.length} 位角色至本地...`);

    // Use existing import logic (migrates and saves)
    await importCharacters(cloudCharacters);

    if(onProgress) onProgress("同步完成！");
    return cloudCharacters.length;
};

export const getCloudMetadata = async (userId: string) => {
    if (!db) return null;
    try {
        const metaRef = doc(db, "users", userId);
        const snap = await getDoc(metaRef);
        if (snap.exists()) {
            return snap.data();
        }
        return null;
    } catch (e) {
        console.error("Failed to get metadata", e);
        return null;
    }
};