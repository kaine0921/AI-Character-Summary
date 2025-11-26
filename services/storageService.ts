import { Character, CharacterStatus, Highlight, FirebaseConfig } from '../types';

const DB_NAME = 'charalog_db';
const DB_VERSION = 1;
const STORE_NAME = 'characters';
const STORAGE_KEY = 'charalog_data_v1'; // Legacy key for migration
const API_KEY_STORAGE_KEY = 'charalog_api_key';
const FIREBASE_CONFIG_KEY = 'charalog_firebase_config';

// 1. 定义一个完整的、最新的預設角色物件
const DEFAULT_CHARACTER: Character = {
  id: '',
  name: '未命名',
  avatarUrl: undefined,
  avatarPositionX: 50,
  avatarPositionY: 50,
  bannerPositionX: undefined,
  bannerPositionY: undefined,
  sourceUrl: '',
  creatorUrl: '',
  links: [],
  tags: [],
  status: CharacterStatus.NOT_CREATED,
  isBookmarked: false,
  summary: '',
  lore: '',
  loreItems: [],
  currentProgress: '',
  highlights: [],
  chatSessions: [],
  lastInteractedAt: Date.now(),
  createdAt: Date.now(),
};

// Helper to migrate highlights
const migrateHighlight = (h: any): Highlight => {
    // If it already has dialogue array, use it
    if (h.dialogue && Array.isArray(h.dialogue)) {
        return h;
    }

    // Migration: Convert legacy playerMessage/characterMessage to dialogue array
    const newDialogue = [];
    
    // Pattern 1: Split fields
    if (h.playerMessage) {
        newDialogue.push({
            id: crypto.randomUUID(),
            sender: 'player',
            content: h.playerMessage
        });
    }
    if (h.characterMessage) {
        newDialogue.push({
            id: crypto.randomUUID(),
            sender: 'character',
            content: h.characterMessage
        });
    }

    // Pattern 2: Old script text (fallback)
    if (newDialogue.length === 0 && h.text) {
         newDialogue.push({
            id: crypto.randomUUID(),
            sender: 'character', // Default to character for raw script
            content: h.text
        });
    }

    return {
        ...h,
        dialogue: newDialogue
    };
};

// 2. 防呆遷移函式：將傳入的資料 (可能是舊版) 與預設值合併
const migrateCharacter = (data: any): Character => {
  const base = {
    ...DEFAULT_CHARACTER, 
    ...data,              
    tags: Array.isArray(data.tags) ? data.tags : [],
  };
  
  // Migrate Highlights
  if (Array.isArray(data.highlights)) {
      base.highlights = data.highlights.map(migrateHighlight);
  } else {
      base.highlights = [];
  }

  // 3. Lore 遷移邏輯
  if ((!base.loreItems || base.loreItems.length === 0) && base.lore) {
      base.loreItems = [{
          id: crypto.randomUUID(),
          title: '預設設定',
          content: base.lore
      }];
  }

  // 4. ChatSession 遷移
  if (!Array.isArray(base.chatSessions)) {
      base.chatSessions = [];
  }

  // 5. Links Migration (Legacy sourceUrl/creatorUrl -> links array)
  if (!Array.isArray(base.links)) {
      base.links = [];
      if (base.sourceUrl) {
          base.links.push({
              id: crypto.randomUUID(),
              title: '聊天介面',
              url: base.sourceUrl,
              type: 'chat'
          });
      }
      if (base.creatorUrl) {
          base.links.push({
              id: crypto.randomUUID(),
              title: '原始設定 / 作者貼文',
              url: base.creatorUrl,
              type: 'source'
          });
      }
  }

  return base;
};

// --- IndexedDB Implementation ---

let dbInstance: IDBDatabase | null = null;

export const initDB = (): Promise<void> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };

    request.onsuccess = (event) => {
      dbInstance = (event.target as IDBOpenDBRequest).result;
      resolve();
    };

    request.onerror = (event) => {
      console.error("IndexedDB error:", (event.target as IDBOpenDBRequest).error);
      reject((event.target as IDBOpenDBRequest).error);
    };
  });
};

export const migrateFromLocalStorage = async (): Promise<void> => {
    // Check if we have legacy data
    const legacyData = localStorage.getItem(STORAGE_KEY);
    if (legacyData) {
        try {
            const parsed = JSON.parse(legacyData);
            if (Array.isArray(parsed) && parsed.length > 0) {
                console.log(`Migrating ${parsed.length} characters from LocalStorage to IndexedDB...`);
                // Save all to IDB
                for (const char of parsed) {
                    const safeChar = migrateCharacter(char);
                    await saveCharacter(safeChar);
                }
                console.log("Migration complete. Clearing LocalStorage character data.");
                // Clear legacy data to free up space, but keep API key
                localStorage.removeItem(STORAGE_KEY);
            }
        } catch (e) {
            console.error("Migration failed:", e);
        }
    }
};

export const getCharacters = async (): Promise<Character[]> => {
  if (!dbInstance) await initDB();
  return new Promise((resolve, reject) => {
    const transaction = dbInstance!.transaction([STORE_NAME], 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.getAll();

    request.onsuccess = () => {
      const result = request.result || [];
      // Apply migration logic on read to ensure runtime safety
      const migrated = result.map(migrateCharacter);
      // Sort by interaction time desc
      migrated.sort((a, b) => b.lastInteractedAt - a.lastInteractedAt);
      resolve(migrated);
    };

    request.onerror = () => reject(request.error);
  });
};

export const saveCharacter = async (character: Character): Promise<void> => {
  if (!dbInstance) await initDB();
  return new Promise((resolve, reject) => {
    const transaction = dbInstance!.transaction([STORE_NAME], 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.put(character); // put updates if key exists, inserts if not

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
};

export const deleteCharacter = async (id: string): Promise<void> => {
  if (!dbInstance) await initDB();
  return new Promise((resolve, reject) => {
    const transaction = dbInstance!.transaction([STORE_NAME], 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.delete(id);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
};

export const importCharacters = async (newCharacters: any[]): Promise<number> => {
  if (!dbInstance) await initDB();
  
  return new Promise((resolve, reject) => {
      const transaction = dbInstance!.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      let addedCount = 0;
      
      transaction.oncomplete = () => resolve(addedCount);
      transaction.onerror = () => reject(transaction.error);

      newCharacters.forEach(nc => {
          if (!nc.id || !nc.name) return;
          const safeChar = migrateCharacter(nc);
          store.put(safeChar);
          addedCount++;
      });
  });
};

export const getApiKey = (): string | null => {
  return localStorage.getItem(API_KEY_STORAGE_KEY);
};

export const saveApiKey = (key: string): void => {
  localStorage.setItem(API_KEY_STORAGE_KEY, key);
};

export const getFirebaseConfig = (): FirebaseConfig | null => {
    const data = localStorage.getItem(FIREBASE_CONFIG_KEY);
    if (!data) return null;
    try {
        return JSON.parse(data);
    } catch {
        return null;
    }
};

export const saveFirebaseConfig = (config: FirebaseConfig): void => {
    localStorage.setItem(FIREBASE_CONFIG_KEY, JSON.stringify(config));
};

export const clearFirebaseConfig = (): void => {
    localStorage.removeItem(FIREBASE_CONFIG_KEY);
};