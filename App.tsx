import React, { useState, useMemo, useEffect } from 'react';
import { Character, CharacterStatus } from './types';
import { getCharacters, saveCharacter, deleteCharacter } from './services/storageService';
import CharacterCard from './components/CharacterCard';
import CharacterDetail from './components/CharacterDetail';
import EditModal from './components/EditModal';
import SettingsModal from './components/SettingsModal';
import ShareModal from './components/ShareModal';
import ShareCardModal from './components/ShareCardModal';
import CloudSyncModal from './components/CloudSyncModal';

const ITEMS_PER_PAGE = 24;

const App: React.FC = () => {
  const [characters, setCharacters] = useState<Character[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedCharacter, setSelectedCharacter] = useState<Character | null>(null);
  
  // UI States
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [shareModalMode, setShareModalMode] = useState<'import' | 'export' | null>(null);
  const [isCloudSyncModalOpen, setIsCloudSyncModalOpen] = useState(false);
  const [editingCharacter, setEditingCharacter] = useState<Character | undefined>(undefined);
  
  // Filter & Sort
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('全部');
  const [sortOption, setSortOption] = useState<'updated' | 'rounds'>('updated');
  const [visibleCount, setVisibleCount] = useState(ITEMS_PER_PAGE);

  // Guest/Teaser Mode
  const [guestCharacter, setGuestCharacter] = useState<Character | null>(null);
  const [guestMode, setGuestMode] = useState<'full' | 'teaser'>('full');

  const loadData = async () => {
    setIsLoading(true);
    try {
      const data = await getCharacters();
      setCharacters(data);
    } catch (error) {
      console.error("Failed to load characters", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Reset pagination when filters change
  useEffect(() => {
    setVisibleCount(ITEMS_PER_PAGE);
  }, [searchQuery, statusFilter, sortOption]);

  const handleSaveCharacter = async (character: Character) => {
    try {
      await saveCharacter(character);
      await loadData();
      
      // If we are currently viewing this character, update the view
      if (selectedCharacter && selectedCharacter.id === character.id) {
          setSelectedCharacter(character);
      }
      setIsEditModalOpen(false);
      setEditingCharacter(undefined);
    } catch (error) {
      console.error("Save failed", error);
      alert("儲存失敗，請檢查控制台");
    }
  };

  const handleDeleteCharacter = async () => {
    if (!selectedCharacter) return;
    if (confirm(`確定要刪除角色「${selectedCharacter.name}」嗎？此動作無法復原。`)) {
      try {
        await deleteCharacter(selectedCharacter.id);
        await loadData();
        setSelectedCharacter(null);
      } catch (error) {
        console.error("Delete failed", error);
      }
    }
  };

  const handleEditCharacter = () => {
    if (selectedCharacter) {
        setEditingCharacter(selectedCharacter);
        setIsEditModalOpen(true);
    }
  };

  const handleGuestDataLoaded = (data: any, mode: 'full' | 'teaser') => {
      // Guest mode only supports single character viewing for now in this UI flow
      // If data is array, we take the first one or show a selector? 
      // For simplicity, if it's a list, we might need a different UI, but let's assume single char flow for "Teaser" usually.
      // But ShareModal exports an array. 
      // Let's just set the first character as the guest character to view.
      if (Array.isArray(data) && data.length > 0) {
          setGuestCharacter(data[0]);
          setGuestMode(mode);
      } else if (!Array.isArray(data) && data.id) {
          setGuestCharacter(data);
          setGuestMode(mode);
      }
  };

  // Stats
  const counts = useMemo(() => {
    const statusCounts = characters.reduce((acc, char) => {
      const s = char.status;
      acc[s] = (acc[s] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return {
      total: characters.length,
      bookmarked: characters.filter(c => c.isBookmarked).length,
      status: statusCounts
    };
  }, [characters]);

  // Filtering
  const filteredCharacters = useMemo(() => {
    let result = characters.filter(c => {
      const query = searchQuery.toLowerCase();
      const matchesSearch = c.name.toLowerCase().includes(query) || 
                            c.tags.some(t => t.toLowerCase().includes(query));
      
      const matchesStatus = statusFilter === '全部' || c.status === statusFilter;
      
      if (statusFilter === '已歸檔至書籤') {
        return matchesSearch && c.isBookmarked;
      }
      return matchesSearch && matchesStatus;
    });

    result = result.sort((a, b) => {
        if (sortOption === 'updated') {
            return b.lastInteractedAt - a.lastInteractedAt;
        } else if (sortOption === 'rounds') {
            const roundsA = a.chatSessions?.reduce((acc, s) => acc + (s.roundCount || 0), 0) || 0;
            const roundsB = b.chatSessions?.reduce((acc, s) => acc + (s.roundCount || 0), 0) || 0;
            return roundsB - roundsA;
        }
        return 0;
    });

    return result;
  }, [characters, searchQuery, statusFilter, sortOption]);

  const displayedCharacters = useMemo(() => {
    return filteredCharacters.slice(0, visibleCount);
  }, [filteredCharacters, visibleCount]);

  const hasMore = filteredCharacters.length > visibleCount;

  // Render Teaser Mode
  if (guestCharacter && guestMode === 'teaser') {
      return (
          <ShareCardModal 
            character={guestCharacter} 
            onClose={() => { setGuestCharacter(null); setGuestMode('full'); }} 
          />
      );
  }

  // Render Guest Full Mode
  if (guestCharacter && guestMode === 'full') {
      return (
        <>
            <div className="bg-indigo-900 text-white text-center text-xs py-1 font-bold sticky top-0 z-50">
                👁️ 正在預覽訪客分享檔案 (唯讀模式)
                <button onClick={() => setGuestCharacter(null)} className="ml-4 underline">關閉預覽</button>
            </div>
            <CharacterDetail 
                character={guestCharacter} 
                onBack={() => setGuestCharacter(null)}
                isReadOnly={true}
            />
        </>
      );
  }

  // Render Detail View
  if (selectedCharacter) {
    return (
      <CharacterDetail 
        character={selectedCharacter} 
        onBack={() => setSelectedCharacter(null)}
        onEdit={handleEditCharacter}
        onDelete={handleDeleteCharacter}
        onUpdate={handleSaveCharacter}
        isReadOnly={false}
      />
    );
  }

  if (isLoading) {
      return (
          <div className="min-h-screen bg-gray-950 flex items-center justify-center">
              <div className="text-indigo-500 animate-pulse flex flex-col items-center gap-4">
                  <svg className="w-12 h-12 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                  <span className="text-sm font-bold">資料庫讀取中...</span>
              </div>
          </div>
      );
  }

  return (
    <div className="min-h-screen bg-gray-950 text-gray-200 font-sans custom-scrollbar pb-20">
      {/* Header */}
      <header className="border-b border-gray-800 sticky top-0 z-20 bg-gray-900 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-2xl">📂</span>
            <h1 className="text-xl font-bold text-white tracking-tight">AI角色整理</h1>
          </div>
          <div className="flex items-center gap-3">
             <button 
                onClick={() => setIsCloudSyncModalOpen(true)}
                className="hidden md:flex items-center gap-2 text-xs bg-gray-800 hover:bg-indigo-600 hover:text-white text-gray-300 px-3 py-1.5 rounded-lg transition-colors border border-gray-700"
             >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" /></svg>
                雲端同步
             </button>
             <div className="h-6 w-px bg-gray-700 mx-1"></div>
             <button 
                onClick={() => setShareModalMode('import')}
                className="flex items-center gap-2 text-xs text-gray-400 hover:text-white transition-colors"
             >
                📥 匯入資料
             </button>
             <button 
                onClick={() => setShareModalMode('export')}
                className="flex items-center gap-2 text-xs text-gray-400 hover:text-white transition-colors"
             >
                📤 匯出資料
             </button>
             <div className="h-6 w-px bg-gray-700 mx-1"></div>
             <button 
                onClick={() => setIsSettingsModalOpen(true)}
                className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-full transition-colors"
                title="設定"
             >
               <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
             </button>
             <button 
                onClick={() => { setEditingCharacter(undefined); setIsEditModalOpen(true); }}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-bold shadow-lg flex items-center gap-2 transition-all active:scale-95"
             >
               <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
               新增角色
             </button>
          </div>
        </div>
      </header>

      {/* Filter Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative w-full md:w-96">
            <input 
              type="text" 
              placeholder="搜尋角色名稱或標籤..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-gray-800 border border-gray-700 text-white text-sm rounded-lg block p-2.5 pl-3 focus:ring-2 focus:ring-indigo-500 outline-none placeholder-gray-500"
            />
            <div className="mt-2 text-xs text-gray-400 pl-1">
                {searchQuery || statusFilter !== '全部' 
                  ? <span>🔍 搜尋結果：<span className="text-indigo-400 font-bold">{filteredCharacters.length}</span> 筆 (共 {characters.length} 筆)</span>
                  : <span>📊 總計：共 <span className="text-white font-bold">{characters.length}</span> 位角色</span>
                }
            </div>
          </div>
          
          <div className="flex flex-col gap-2 md:items-end">
            <div className="flex items-center gap-2">
                <select 
                    value={sortOption}
                    onChange={(e) => setSortOption(e.target.value as 'updated' | 'rounds')}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-gray-800 border border-gray-700 text-gray-300 hover:text-white outline-none cursor-pointer"
                >
                    <option value="updated">🕒 依更新時間</option>
                    <option value="rounds">🔥 依對話熱度 (頁數)</option>
                </select>
            </div>
            
            <div className="flex gap-2 overflow-x-auto pb-2 md:pb-0 custom-scrollbar max-w-[calc(100vw-40px)] md:max-w-none">
                {['全部', '已歸檔至書籤', ...Object.values(CharacterStatus)].map((status) => {
                  let count = 0;
                  if (status === '全部') count = counts.total;
                  else if (status === '已歸檔至書籤') count = counts.bookmarked;
                  else count = counts.status[status] || 0;

                  return (
                    <button
                        key={status}
                        onClick={() => setStatusFilter(status)}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors border flex items-center gap-2 ${
                        statusFilter === status 
                            ? 'bg-indigo-600 border-indigo-500 text-white' 
                            : 'bg-gray-800 border-gray-700 text-gray-400 hover:text-white hover:bg-gray-700'
                        }`}
                    >
                        {status === '已歸檔至書籤' && (
                            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path d="M5 4a2 2 0 012-2h6a2 2 0 012 2v14l-5-2.5L5 18V4z" /></svg>
                        )}
                        {status}
                        <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                             statusFilter === status ? 'bg-indigo-500 text-white' : 'bg-gray-700 text-gray-500'
                        }`}>
                           {count}
                        </span>
                    </button>
                  );
                })}
            </div>
          </div>
        </div>

        {/* Character Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mt-6">
          {displayedCharacters.map(char => (
            <CharacterCard 
              key={char.id} 
              character={char} 
              onClick={(c) => setSelectedCharacter(c)} 
              onUpdate={handleSaveCharacter}
            />
          ))}
          {filteredCharacters.length === 0 && (
             <div className="col-span-full text-center py-20 text-gray-500 bg-gray-900/50 rounded-xl border border-dashed border-gray-800 mt-4">
                <p className="text-xl mb-2">沒有找到符合條件的角色</p>
                <p className="text-sm">點擊右上角「新增角色」開始建立檔案</p>
             </div>
          )}
        </div>

        {/* Load More Button */}
        {hasMore && (
            <div className="flex justify-center mt-12">
                <button 
                    onClick={() => setVisibleCount(prev => prev + ITEMS_PER_PAGE)}
                    className="bg-gray-800 hover:bg-gray-700 text-white px-8 py-3 rounded-full font-bold shadow-lg border border-gray-700 transition-transform active:scale-95 flex items-center gap-2"
                >
                    <svg className="w-5 h-5 animate-bounce" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" /></svg>
                    載入更多角色 ({filteredCharacters.length - visibleCount})
                </button>
            </div>
        )}
      </div>

      {/* Modals */}
      <EditModal 
        isOpen={isEditModalOpen} 
        onClose={() => setIsEditModalOpen(false)} 
        onSave={handleSaveCharacter}
        onOpenSettings={() => {
            setIsEditModalOpen(false);
            setIsSettingsModalOpen(true);
        }}
        initialData={editingCharacter}
      />
      
      <SettingsModal 
        isOpen={isSettingsModalOpen} 
        onClose={() => setIsSettingsModalOpen(false)} 
      />

      <ShareModal 
        mode={shareModalMode === 'import' ? 'import' : 'export'}
        isOpen={shareModalMode !== null} 
        onClose={() => setShareModalMode(null)} 
        exportData={characters}
        onImportSuccess={loadData}
        onGuestLoad={handleGuestDataLoaded}
      />

      <CloudSyncModal 
        isOpen={isCloudSyncModalOpen}
        onClose={() => setIsCloudSyncModalOpen(false)}
        onSyncComplete={loadData}
      />
    </div>
  );
};

export default App;