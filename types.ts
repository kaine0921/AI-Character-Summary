export enum CharacterStatus {
  NOT_CREATED = '尚未建立人設',
  PC_SETUP = 'PC已開局',
  CHATTING = '第一窗已開聊',
  CHANGED_WINDOW = '已換窗'
}

export interface DialogueItem {
  id: string;
  sender: 'player' | 'character';
  content: string;
}

export interface Highlight {
  id: string;
  text?: string;
  playerMessage?: string;
  characterMessage?: string;
  dialogue?: DialogueItem[];
  note?: string;
  date: string;
  linkedSessionId?: string;
}

export interface LoreItem {
  id: string;
  title: string;
  content: string;
}

export interface ChatSession {
  id: string;
  title: string;
  roundCount: number;
  summary: string;
  lastContext: string;
  date: string;
}

export interface LinkItem {
  id: string;
  title: string;
  url: string;
  type: 'chat' | 'source' | 'other';
}

export interface Character {
  id: string;
  name: string;
  avatarUrl?: string;
  avatarPositionX?: number;
  avatarPositionY?: number;
  bannerPositionX?: number;
  bannerPositionY?: number;
  sourceUrl?: string;
  creatorUrl?: string;
  links?: LinkItem[];
  tags: string[];
  status: CharacterStatus;
  isBookmarked: boolean;
  summary: string;
  lore: string;
  loreItems?: LoreItem[];
  currentProgress: string;
  highlights: Highlight[];
  chatSessions?: ChatSession[];
  lastInteractedAt: number;
  createdAt: number;
}

export interface AiAnalyzeResponse {
  name: string;
  summary: string;
  tags: string[];
  loreSnippet: string;
}

export interface FirebaseConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
}