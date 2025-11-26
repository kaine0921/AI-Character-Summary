
import React, { useState, useEffect } from 'react';
import { FirebaseConfig } from '../types';
import { getFirebaseConfig, saveFirebaseConfig, clearFirebaseConfig } from '../services/storageService';
import { initFirebase, resetFirebase, loginWithGoogle, logoutFirebase, getCurrentUser, uploadToCloud, downloadFromCloud, getCloudMetadata } from '../services/firebaseService';

interface Props {
    isOpen: boolean;
    onClose: () => void;
    onSyncComplete: () => void;
}

const CloudSyncModal: React.FC<Props> = ({ isOpen, onClose, onSyncComplete }) => {
    const [config, setConfig] = useState<FirebaseConfig>({
        apiKey: '', authDomain: '', projectId: '', storageBucket: '', messagingSenderId: '', appId: ''
    });
    const [hasConfig, setHasConfig] = useState(false);
    const [user, setUser] = useState<any>(null);
    const [statusMsg, setStatusMsg] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [cloudMeta, setCloudMeta] = useState<any>(null);
    const [showReload, setShowReload] = useState(false);
    const [currentDomain, setCurrentDomain] = useState('');

    // Initial load
    useEffect(() => {
        if (!isOpen) return;
        
        // Standard detection for production environments
        setCurrentDomain(window.location.hostname);

        const savedConfig = getFirebaseConfig();
        if (savedConfig && savedConfig.apiKey) {
            setConfig(savedConfig);
            setHasConfig(true);
            try {
                initFirebase(savedConfig);
                const u = getCurrentUser();
                if (u) {
                    setUser(u);
                    fetchCloudMeta(u.uid);
                }
            } catch (e) {
                console.error(e);
                setStatusMsg("Firebase 自動初始化失敗，請嘗試清除設定後重新輸入。");
            }
        }
    }, [isOpen]);

    const fetchCloudMeta = async (uid: string) => {
        const meta = await getCloudMetadata(uid);
        setCloudMeta(meta);
    };

    const handleSaveConfig = async () => {
        if (!config.apiKey || !config.projectId) {
            alert("請填寫完整的 Firebase 設定 (apiKey 和 projectId 為必填)");
            return;
        }
        
        saveFirebaseConfig(config);
        setHasConfig(true);
        setStatusMsg("設定儲存中...");
        setShowReload(false);
        
        try {
            await resetFirebase();
            initFirebase(config);
            setStatusMsg("設定已儲存並初始化成功！請登入以開始同步。");
        } catch (e: any) {
            console.error(e);
            setStatusMsg(`初始化失敗: ${e.message}`);
            alert("Firebase 初始化失敗，請檢查您的設定參數是否正確。");
        }
    };

    const handleClearConfig = async () => {
        if(confirm("確定要清除 Firebase 設定嗎？")) {
            clearFirebaseConfig();
            await resetFirebase();
            setHasConfig(false);
            setUser(null);
            setConfig({ apiKey: '', authDomain: '', projectId: '', storageBucket: '', messagingSenderId: '', appId: '' });
            setStatusMsg("設定已清除。");
            setShowReload(false);
        }
    };

    const handleLogin = async () => {
        setIsLoading(true);
        setStatusMsg("正在呼叫 Google 登入視窗...");
        setShowReload(false);
        
        try {
            initFirebase(config);
        } catch(e) { console.warn("Auto-init warning:", e); }

        try {
            const u = await loginWithGoogle();
            setUser(u);
            await fetchCloudMeta(u.uid);
            setStatusMsg(`歡迎回來，${u.displayName}`);
        } catch (e: any) {
            console.error("Login Error:", e);
            
            if (e.code === 'auth/unauthorized-domain' || e.message?.includes('unauthorized-domain')) {
                alert(
                    `⚠️ 登入失敗：網域未授權\n\n` +
                    `請確認您已將目前的網域：\n👉 ${window.location.hostname}\n\n` +
                    `新增至 Firebase Console > Authentication > Settings > Authorized domains`
                );
                setStatusMsg(`請至 Firebase 新增網域授權: ${window.location.hostname}`);
            } else {
                setStatusMsg(`登入失敗: ${e.message}`);
                if (e.message.includes("not initialized") || e.message.includes("version")) {
                    setShowReload(true);
                }
            }
        } finally {
            setIsLoading(false);
        }
    };

    const handleLogout = async () => {
        await logoutFirebase();
        setUser(null);
        setCloudMeta(null);
    };

    const handleUpload = async () => {
        if (!user) return;
        if (!confirm("確定要將「本地」資料覆蓋到「雲端」嗎？\n雲端舊資料將被取代。")) return;
        
        setIsLoading(true);
        setStatusMsg("正在上傳...");
        try {
            await uploadToCloud(user.uid, (msg) => setStatusMsg(msg));
            await fetchCloudMeta(user.uid);
            alert("上傳成功！");
        } catch (e: any) {
            console.error(e);
            setStatusMsg("上傳失敗：" + e.message);
            if (e.message.includes("Missing or insufficient permissions")) {
                alert("權限不足！請確認您 Firebase Firestore 的 Rules 是否已設定為允許讀寫。");
            }
        } finally {
            setIsLoading(false);
        }
    };

    const handleDownload = async () => {
        if (!user) return;
        if (!confirm("確定要從「雲端」下載並覆蓋「本地」資料嗎？\n本地新增但未上傳的角色可能會遺失。")) return;

        setIsLoading(true);
        setStatusMsg("正在下載...");
        try {
            const count = await downloadFromCloud(user.uid, (msg) => setStatusMsg(msg));
            alert(`同步完成！共更新 ${count} 筆資料。`);
            onSyncComplete();
            onClose();
        } catch (e: any) {
            console.error(e);
            setStatusMsg("下載失敗：" + e.message);
        } finally {
            setIsLoading(false);
        }
    };

    const handlePasteConfig = () => {
        try {
            navigator.clipboard.readText().then(text => {
                let jsonText = text.trim();
                jsonText = jsonText.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
                const match = jsonText.match(/{[\s\S]*}/);
                if (match) jsonText = match[0];

                try {
                    let fixedJson = jsonText.replace(/([{,]\s*)([a-zA-Z0-9_]+)\s*:/g, '$1"$2":').replace(/'/g, '"').replace(/,\s*}/g, '}');
                    const parsed = JSON.parse(fixedJson);
                    setConfig(prev => ({ ...prev, ...parsed }));
                    alert("已成功讀取設定！請點擊下方「儲存設定」以生效。");
                } catch (jsonError) {
                    alert("無法識別設定格式，請確保複製完整的 firebaseConfig 物件。");
                }
            });
        } catch (e) {
            alert("無法讀取剪貼簿，請手動貼上。");
        }
    };

    const copyHostname = () => {
        navigator.clipboard.writeText(currentDomain).then(() => {
            alert(`已複製網域：${currentDomain}`);
        });
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
            <div className="bg-gray-900 rounded-xl border border-gray-700 w-full max-w-lg p-6 shadow-2xl max-h-[90vh] overflow-y-auto custom-scrollbar">
                <div className="flex justify-between items-center mb-6 border-b border-gray-800 pb-4">
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                        ☁️ 雲端同步 (Firebase)
                    </h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-white">✕</button>
                </div>

                {!hasConfig ? (
                    <div className="space-y-4">
                        <div className="p-4 bg-indigo-900/20 border border-indigo-500/30 rounded-lg text-sm text-indigo-200">
                            <p className="font-bold mb-2">使用說明</p>
                            <ol className="list-decimal list-inside space-y-1 text-gray-300">
                                <li>此功能可將資料備份至您私人的 Firebase 資料庫。</li>
                                <li>請先部署此網頁至正式網域 (如 Vercel/Netlify)。</li>
                                <li>在 Firebase Console 設定 Authentication 與 Firestore。</li>
                                <li>貼上 <b>firebaseConfig</b> 設定碼。</li>
                            </ol>
                        </div>
                        
                        <div className="relative">
                            <button 
                                onClick={handlePasteConfig} 
                                className="absolute right-2 top-0 text-xs bg-indigo-600 hover:bg-indigo-500 text-white px-2 py-1 rounded shadow"
                            >
                                📋 貼上設定代碼
                            </button>
                            <label className="block text-xs font-bold text-gray-400 mb-1">Firebase Configuration</label>
                            <div className="grid grid-cols-2 gap-3">
                                <input type="text" placeholder="apiKey" value={config.apiKey} onChange={e => setConfig({...config, apiKey: e.target.value})} className="bg-gray-800 border border-gray-700 rounded p-2 text-xs text-white" />
                                <input type="text" placeholder="authDomain" value={config.authDomain} onChange={e => setConfig({...config, authDomain: e.target.value})} className="bg-gray-800 border border-gray-700 rounded p-2 text-xs text-white" />
                                <input type="text" placeholder="projectId" value={config.projectId} onChange={e => setConfig({...config, projectId: e.target.value})} className="bg-gray-800 border border-gray-700 rounded p-2 text-xs text-white" />
                                <input type="text" placeholder="storageBucket" value={config.storageBucket} onChange={e => setConfig({...config, storageBucket: e.target.value})} className="bg-gray-800 border border-gray-700 rounded p-2 text-xs text-white" />
                                <input type="text" placeholder="messagingSenderId" value={config.messagingSenderId} onChange={e => setConfig({...config, messagingSenderId: e.target.value})} className="bg-gray-800 border border-gray-700 rounded p-2 text-xs text-white" />
                                <input type="text" placeholder="appId" value={config.appId} onChange={e => setConfig({...config, appId: e.target.value})} className="bg-gray-800 border border-gray-700 rounded p-2 text-xs text-white" />
                            </div>
                        </div>

                        <button onClick={handleSaveConfig} className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold">儲存設定</button>
                        {statusMsg && <p className="text-xs text-yellow-400 text-center">{statusMsg}</p>}
                    </div>
                ) : (
                    <div className="space-y-6">
                        <div className="flex items-center justify-between bg-gray-800 p-4 rounded-lg border border-gray-700">
                            {user ? (
                                <div className="flex items-center gap-3">
                                    {user.photoURL ? <img src={user.photoURL} className="w-10 h-10 rounded-full" /> : <div className="w-10 h-10 bg-indigo-500 rounded-full flex items-center justify-center text-white font-bold">{user.displayName?.[0]}</div>}
                                    <div>
                                        <p className="text-sm font-bold text-white">{user.displayName}</p>
                                        <p className="text-xs text-gray-400">{user.email}</p>
                                    </div>
                                </div>
                            ) : (
                                <p className="text-sm text-gray-400">尚未登入</p>
                            )}
                            
                            {user ? (
                                <button onClick={handleLogout} className="text-xs text-red-400 hover:text-red-300 border border-red-500/30 px-3 py-1 rounded">登出</button>
                            ) : (
                                <div className="flex flex-col items-end w-full">
                                    <div className="bg-blue-900/20 p-3 rounded border border-blue-500/30 mb-3 w-full flex justify-between items-center">
                                        <span className="text-xs text-blue-200">當前網域：<span className="font-mono font-bold">{currentDomain}</span></span>
                                        <button onClick={copyHostname} className="text-xs bg-blue-600 text-white px-2 py-1 rounded hover:bg-blue-500">複製</button>
                                    </div>
                                    <button onClick={handleLogin} disabled={isLoading} className="bg-white text-gray-900 px-4 py-2 rounded font-bold text-sm hover:bg-gray-200 flex items-center gap-2 w-full justify-center">
                                        <svg className="w-4 h-4" viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
                                        Google 登入
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* Actions */}
                        {user && (
                            <div className="grid grid-cols-2 gap-4">
                                <div className="col-span-2">
                                    <div className="text-xs text-gray-500 text-center mb-2">
                                        雲端最後上傳時間：{cloudMeta?.lastUploadAt ? new Date(cloudMeta.lastUploadAt).toLocaleString() : '無紀錄'}
                                        <br/>
                                        <span className="text-[10px]">{cloudMeta?.device ? `(${cloudMeta.device})` : ''}</span>
                                    </div>
                                </div>

                                <button 
                                    onClick={handleUpload}
                                    disabled={isLoading}
                                    className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-700 text-white p-4 rounded-xl flex flex-col items-center justify-center gap-2 transition-all active:scale-95 shadow-lg border border-indigo-500/20"
                                >
                                    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" /></svg>
                                    <span className="font-bold">⬇️ 上傳至雲端</span>
                                    <span className="text-xs opacity-70">本地資料覆蓋雲端</span>
                                </button>

                                <button 
                                    onClick={handleDownload}
                                    disabled={isLoading}
                                    className="bg-green-600 hover:bg-green-700 disabled:bg-gray-700 text-white p-4 rounded-xl flex flex-col items-center justify-center gap-2 transition-all active:scale-95 shadow-lg border border-green-500/20"
                                >
                                    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" transform="rotate(180 12 12)" /></svg>
                                    <span className="font-bold">⬇️ 從雲端下載</span>
                                    <span className="text-xs opacity-70">雲端資料覆蓋本地</span>
                                </button>
                            </div>
                        )}

                        <div className="border-t border-gray-800 pt-4">
                             {isLoading && <p className="text-center text-sm text-indigo-400 animate-pulse mb-2">處理中...</p>}
                             {statusMsg && <p className="text-center text-xs text-gray-400 mb-4 bg-gray-800 p-2 rounded border border-gray-700">{statusMsg}</p>}
                             
                             {showReload && (
                                 <div className="text-center mb-4">
                                     <button onClick={() => window.location.reload()} className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded text-sm font-bold shadow animate-pulse">
                                         ⚠️ 偵測到版本衝突，點此重新整理頁面
                                     </button>
                                 </div>
                             )}

                             <div className="flex justify-center">
                                <button onClick={handleClearConfig} className="text-xs text-gray-600 hover:text-red-400 underline">
                                    清除 Firebase 設定 (登出)
                                </button>
                             </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default CloudSyncModal;
