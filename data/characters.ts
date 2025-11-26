import { Character, CharacterStatus } from '../types';

/**
 * 📚 資料庫檔案 (Static Database)
 * 
 * 這裡存放所有的角色資料。
 * 如果您有 Excel 表格，可以使用線上的 "Excel to JSON" 工具轉換後貼到這裡。
 * 
 * 💡 小技巧：
 * 如果您的資料量很大 (1000+)，請確保圖片連結 (avatarUrl) 是有效的網址。
 * 格式必須嚴格遵守下方的 JSON 結構。
 */

export const CHARACTERS: Character[] = [
  {
    id: 'sample-1',
    name: '範例角色：艾莉亞',
    status: CharacterStatus.CHATTING,
    isBookmarked: true,
    tags: ['奇幻', '魔法師', '傲嬌', '天才'],
    summary: '一位來自古老魔法家族的天才少女，雖然嘴上不饒人，但其實心地善良。目前正在尋找失落的魔導書。這是一個範例角色，用來展示卡片的外觀。',
    lore: '艾莉亞出生於魔法世家，從小就展現驚人天賦...',
    loreItems: [
      {
        id: 'lore-1',
        title: '背景故事',
        content: '艾莉亞出生於魔法世家，從小就展現驚人天賦。但在她12歲那年，一場魔法實驗的意外導致家族沒落，她不得不獨自踏上旅程，尋找能夠逆轉時間的傳說魔導書。'
      },
      {
        id: 'lore-2',
        title: '性格特徵',
        content: '表面高冷，實則內心渴望被認同。對於甜食完全沒有抵抗力，尤其是草莓蛋糕。'
      }
    ],
    currentProgress: '目前我們正在探索地下遺跡的第三層，剛剛擊敗了守門的石像鬼，她受了一點輕傷，正在休息。',
    lastInteractedAt: Date.now(),
    createdAt: Date.now(),
    avatarUrl: 'https://api.dicebear.com/7.x/adventurer/svg?seed=Arya',
    links: [
      { id: 'link-1', title: 'C.AI 對話連結', url: 'https://character.ai/', type: 'chat' }
    ],
    highlights: [
      {
        id: 'h-1',
        note: '初次相遇',
        date: new Date().toISOString(),
        linkedSessionId: 'session-1',
        dialogue: [
            { id: 'd-1', sender: 'character', content: '你是誰？為什麼會出現在這種危險的地方？' },
            { id: 'd-2', sender: 'player', content: '我只是一個路過的冒險者。' },
            { id: 'd-3', sender: 'character', content: '哼，路過的？看起來倒像是個迷路的笨蛋。這座遺跡可是連皇家騎士團都不敢輕易踏足的禁地。' }
        ]
      }
    ],
    chatSessions: [
        {
            id: 'session-1',
            title: '第一章：遺跡探險',
            roundCount: 120,
            summary: '從入口到遭遇陷阱的過程。我們在地下二層遭遇了機關，幸好有她的魔法護盾。',
            lastContext: '... (對話快照內容) ...',
            date: new Date().toISOString()
        }
    ]
  },
  // 您可以在這裡繼續複製貼上更多角色...
  // { ... },
  // { ... },
];
