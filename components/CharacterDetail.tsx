import React, { useState, useEffect } from 'react';
import { Character, CharacterStatus } from '../types';
import ChatLogRenderer from './ChatLogRenderer';
import ShareCardModal from './ShareCardModal';

interface Props {
  character: Character;
  onBack: () => void;
  // 移除編輯回調，因為現在是靜態模式
  onEdit?: () => void;
  onDelete?: () => void;
  onUpdate?: (updated: Character) => void;
  isReadOnly?: boolean; 
}

const statusColors: Record<CharacterStatus, string> = {
    [CharacterStatus.NOT_CREATED]: 'bg-slate-500',
    [CharacterStatus.PC_SETUP]: 'bg-blue-500',
    [CharacterStatus.CHATTING]: 'bg-green-500',
    [CharacterStatus.CHANGED_WINDOW]: 'bg-purple-500',
  };

const CharacterDetail: React.FC<Props> = ({ character, onBack, isReadOnly = true }) => {
  const [activeTab, setActiveTab] = useState<'lore' | 'archives' | 'highlights' | 'links'>('lore');
  const [selectedHighlightId, setSelectedHighlightId] = useState<string | null>(null);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [selectedLoreId, setSelectedLoreId] = useState<string | null>(null);
  const [isShareCardOpen, setIsShareCardOpen] = useState(false);

  // Init selections
  useEffect(() => {
    if (activeTab === 'lore' && character.loreItems?.length > 0) {
        if (!selectedLoreId || !character.loreItems.find(i => i.id === selectedLoreId)) {
            setSelectedLoreId(character.loreItems[0].id);
        }
    }
    if (activeTab === 'highlights' && character.highlights?.length > 0) {
         if (!selectedHighlightId || !character.highlights.find(h => h.id === selectedHighlightId)) {
            setSelectedHighlightId(character.highlights[0].id);
         }
    }
    if (activeTab === 'archives' && character.chatSessions && character.chatSessions.length > 0) {
        if (!selectedSessionId || !character.chatSessions.find(s => s.id === selectedSessionId)) {
            setSelectedSessionId(character.chatSessions[0].id);
        }
    }
  }, [character, activeTab, selectedLoreId, selectedHighlightId, selectedSessionId]);

  const activeLoreItem = character.loreItems?.find(i => i.id === selectedLoreId);
  const activeHighlight = character.highlights?.find(h => h.id === selectedHighlightId);
  const activeSession = character.chatSessions?.find(s => s.id === selectedSessionId);
  const totalRounds = character.chatSessions?.reduce((acc, s) => acc + (s.roundCount || 0), 0) || 0;
  
  // Linked content logic
  const linkedHighlights = activeSession ? character.highlights.filter(h => h.linkedSessionId === activeSession.id) : [];
  const activeHighlightSession = activeHighlight && character.chatSessions ? character.chatSessions.find(s => s.id === activeHighlight.linkedSessionId) : null;

  const renderLinkSection = (title: string, links: any[], icon: React.ReactNode, colorClass: string) => {
      if (links.length === 0) return null;
      return (
          <div className="mb-6">
              <h4 className={`text-xs font-bold uppercase tracking-wider mb-3 flex items-center gap-2 ${colorClass}`}>
                  {icon} {title}
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {links.map(link => (
                      <a key={link.id} href={link.url} target="_blank" rel="noreferrer" className="flex items-center justify-between p-4 bg-gray-800 rounded-lg hover:bg-gray-750 transition-colors group border border-transparent hover:border-gray-600">
                          <div className="flex items-center gap-3 overflow-hidden">
                              <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center bg-gray-700 ${colorClass.replace('text-', 'text-')}`}>
                                  {icon}
                              </div>
                              <div className="min-w-0">
                                  <h5 className="text-white text-sm font-bold truncate">{link.title}</h5>
                                  <p className="text-xs text-gray-500 truncate">{link.url}</p>
                              </div>
                          </div>
                          <svg className="w-4 h-4 text-gray-500 group-hover:text-white flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
                      </a>
                  ))}
              </div>
          </div>
      );
  };

  return (
    <div className="flex flex-col h-full bg-gray-950 animate-fade-in relative">
      {/* Top Bar */}
      <div className="flex items-center justify-between p-4 border-b border-gray-800 sticky top-0 z-10 backdrop-blur-md bg-indigo-950/80">
        <button onClick={onBack} className="flex items-center text-gray-400 hover:text-white transition-colors">
          <svg className="w-5 h-5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
          返回列表
        </button>
        
        <div className="flex items-center gap-2">
            <button onClick={() => setIsShareCardOpen(true)} className="p-2 text-gray-400 hover:text-green-400 transition-colors" title="分享推廣卡">
             <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" /></svg>
           </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar">
        {/* Hero Section */}
        <div className="relative h-64 md:h-80 w-full bg-gray-900 overflow-hidden">
           {character.avatarUrl ? (
                <div className="absolute inset-0">
                    <img 
                        src={character.avatarUrl} 
                        alt={character.name} 
                        className="w-full h-full object-cover opacity-60"
                        style={{ 
                            objectPosition: `${character.avatarPositionX ?? 50}% ${character.avatarPositionY ?? 50}%` 
                        }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-gray-950 via-gray-950/60 to-transparent"></div>
                </div>
           ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-indigo-900 to-gray-900 opacity-50"></div>
           )}
           
           <div className="absolute bottom-0 left-0 w-full p-6 md:p-8">
                <div className="flex items-end justify-between">
                    <div>
                        <div className="flex items-center gap-3 mb-2">
                            <h1 className="text-3xl md:text-5xl font-bold text-white drop-shadow-md">{character.name}</h1>
                            <span className={`${statusColors[character.status]} text-white text-xs font-bold px-2 py-1 rounded shadow-md`}>{character.status}</span>
                            {character.isBookmarked && <span className="text-yellow-400 text-xl shadow-sm">★</span>}
                        </div>
                        <div className="flex flex-wrap gap-2">
                            {character.tags.map(tag => (
                                <span key={tag} className="text-sm text-gray-300 bg-black/40 px-2 py-0.5 rounded backdrop-blur-sm border border-white/10 shadow-sm">#{tag}</span>
                            ))}
                        </div>
                    </div>
                    
                    <div className="bg-black/40 backdrop-blur-md border border-white/10 rounded-lg px-4 py-2 flex items-center gap-2">
                        <span className="text-2xl">🔥</span>
                        <div>
                            <div className="text-white font-bold text-lg leading-none">{totalRounds}</div>
                            <div className="text-[10px] text-gray-400 uppercase tracking-wider">累計對話頁數</div>
                        </div>
                    </div>
                </div>
           </div>
        </div>

        {/* Content Tabs */}
        <div className="max-w-7xl mx-auto p-4 md:p-6">
            <div className="flex border-b border-gray-800 mb-6 overflow-x-auto">
                <button onClick={() => setActiveTab('lore')} className={`pb-3 px-4 text-sm font-medium transition-colors border-b-2 whitespace-nowrap ${activeTab === 'lore' ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-gray-500 hover:text-gray-300'}`}>詳細設定 & 世界觀</button>
                <button onClick={() => setActiveTab('archives')} className={`pb-3 px-4 text-sm font-medium transition-colors border-b-2 whitespace-nowrap ${activeTab === 'archives' ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-gray-500 hover:text-gray-300'}`}>對話紀錄 ({character.chatSessions?.length || 0})</button>
                <button onClick={() => setActiveTab('highlights')} className={`pb-3 px-4 text-sm font-medium transition-colors border-b-2 whitespace-nowrap ${activeTab === 'highlights' ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-gray-500 hover:text-gray-300'}`}>精選對話 ({character.highlights.length})</button>
                <button onClick={() => setActiveTab('links')} className={`pb-3 px-4 text-sm font-medium transition-colors border-b-2 whitespace-nowrap ${activeTab === 'links' ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-gray-500 hover:text-gray-300'}`}>外部連結 ({character.links?.length || 0})</button>
            </div>

            {/* Tab: Lore */}
            {activeTab === 'lore' && (
                <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                    <div className="lg:col-span-1 space-y-6">
                        <div className="bg-gray-900 rounded-xl p-5 border border-gray-800 shadow-lg">
                            <h3 className="text-gray-400 text-xs font-bold uppercase tracking-wider mb-4">角色資訊</h3>
                            <div className="space-y-3">
                                <div><span className="block text-xs text-gray-500">上次互動</span><span className="text-sm text-gray-300">{new Date(character.lastInteractedAt).toLocaleDateString()}</span></div>
                                <div><span className="block text-xs text-gray-500">建立日期</span><span className="text-sm text-gray-300">{new Date(character.createdAt).toLocaleDateString()}</span></div>
                            </div>
                        </div>
                        <div className="bg-gray-900 rounded-xl p-5 border border-gray-800 shadow-lg sticky top-24">
                            <h3 className="text-gray-400 text-xs font-bold uppercase tracking-wider mb-4">詳細設定 & 世界觀</h3>
                            <nav className="space-y-1">
                                {character.loreItems && character.loreItems.length > 0 ? (
                                    character.loreItems.map(item => (
                                        <button key={item.id} onClick={() => setSelectedLoreId(item.id)} className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors duration-200 border-l-2 ${selectedLoreId === item.id ? 'bg-indigo-900/30 text-indigo-200 border-indigo-500 font-bold' : 'text-gray-400 hover:bg-gray-800 hover:text-white border-transparent'}`}>{item.title}</button>
                                    ))
                                ) : <div className="text-gray-500 text-xs italic px-2">無章節資料</div>}
                            </nav>
                        </div>
                    </div>

                    <div className="lg:col-span-3 space-y-6">
                        <div className="bg-gray-900 rounded-xl p-6 border border-gray-800 shadow-sm">
                             <h3 className="text-gray-400 text-xs font-bold uppercase tracking-wider mb-3">簡介</h3>
                             <p className="text-gray-200 leading-relaxed whitespace-pre-wrap">{character.summary || "未提供簡介。"}</p>
                        </div>
                        {character.currentProgress && (
                            <div className="bg-gray-900 rounded-xl p-6 border border-gray-800 relative overflow-hidden shadow-sm">
                                <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-green-500 to-green-800"></div>
                                <h3 className="text-green-400 text-xs font-bold uppercase tracking-wider mb-3 flex items-center gap-2">
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                                    當前劇情進度
                                </h3>
                                <div className="prose prose-invert prose-sm max-w-none whitespace-pre-wrap text-gray-300 font-medium">{character.currentProgress}</div>
                            </div>
                        )}
                        <div className="bg-gray-900 rounded-xl p-8 border border-gray-800 shadow-md min-h-[400px]">
                             {activeLoreItem ? (
                                 <article className="animate-fade-in">
                                     <h2 className="text-2xl font-bold text-white mb-6 pb-4 border-b border-gray-800 font-serif">{activeLoreItem.title}</h2>
                                     <div className="prose prose-invert prose-lg max-w-none whitespace-pre-wrap text-gray-300 font-serif leading-loose">{activeLoreItem.content}</div>
                                 </article>
                             ) : (
                                 <div className="flex flex-col items-center justify-center h-full text-gray-500 py-12">
                                     <span className="text-4xl mb-4">📖</span>
                                     <p>請從左側選擇章節閱讀</p>
                                 </div>
                             )}
                        </div>
                    </div>
                </div>
            )}

            {/* Tab: Highlights */}
            {activeTab === 'highlights' && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[750px]">
                    <div className="col-span-1 bg-gray-900 rounded-xl border border-gray-800 flex flex-col overflow-hidden">
                        <div className="p-4 border-b border-gray-800 flex justify-between items-center bg-gray-900/50">
                            <h3 className="text-gray-400 text-xs font-bold uppercase tracking-wider">精選對話</h3>
                        </div>
                        <div className="overflow-y-auto flex-grow custom-scrollbar p-2 space-y-1">
                            {character.highlights.length === 0 && (
                                <div className="text-center py-12 text-gray-500 text-xs">尚無紀錄</div>
                            )}
                            {character.highlights.map(h => {
                                const linkedSession = character.chatSessions?.find(s => s.id === h.linkedSessionId);
                                return (
                                <div 
                                    key={h.id}
                                    onClick={() => setSelectedHighlightId(h.id)}
                                    className={`p-3 rounded-lg cursor-pointer transition-colors group relative ${selectedHighlightId === h.id ? 'bg-indigo-900/30 border border-indigo-500/50' : 'border border-transparent hover:bg-gray-800'}`}
                                >
                                    <div className="flex justify-between items-start">
                                        <h4 className={`text-sm font-medium mb-1 leading-snug whitespace-pre-wrap ${selectedHighlightId === h.id ? 'text-indigo-200' : 'text-gray-300'}`}>{h.note || "無標題"}</h4>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <p className="text-[10px] text-gray-500 truncate">{new Date(h.date).toLocaleDateString()}</p>
                                        {linkedSession && (
                                            <span className="text-[10px] bg-purple-900/30 text-purple-300 px-1.5 rounded truncate max-w-[100px]" title={linkedSession.title}>
                                                🏷️ {linkedSession.title}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            )})}
                        </div>
                    </div>
                    <div className="col-span-1 lg:col-span-2 bg-gray-900 rounded-xl border border-gray-800 flex flex-col overflow-hidden relative">
                         <div className="flex flex-col h-full bg-gray-900/50">
                            {activeHighlight ? (
                                <>
                                    <div className="p-4 border-b border-gray-800 bg-gray-900 sticky top-0 z-10">
                                        <div className="flex justify-between items-start gap-4">
                                            <h4 className="text-lg font-bold text-white whitespace-pre-wrap leading-snug">{activeHighlight.note || "無標題"}</h4>
                                        </div>
                                        <div className="flex items-center gap-3 mt-2 text-xs text-gray-500">
                                            <span>{new Date(activeHighlight.date).toLocaleDateString()}</span>
                                            {activeHighlightSession && (
                                                <span className="bg-purple-900/30 text-purple-300 px-1.5 py-0.5 rounded border border-purple-500/20 truncate max-w-[150px]">
                                                    🏷️ {activeHighlightSession.title}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                    <div className="flex-grow overflow-y-auto custom-scrollbar p-4">
                                        <ChatLogRenderer 
                                            dialogue={activeHighlight.dialogue} 
                                            characterName={character.name} 
                                            avatarUrl={character.avatarUrl} 
                                            avatarPosition={{ x: character.avatarPositionX ?? 50, y: character.avatarPositionY ?? 50 }} 
                                        />
                                    </div>
                                </>
                            ) : (
                                <div className="flex flex-col items-center justify-center h-full text-gray-500 opacity-50">
                                    <p>選擇左側對話以檢視內容</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Tab: Archives */}
            {activeTab === 'archives' && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[750px]">
                    <div className="col-span-1 bg-gray-900 rounded-xl border border-gray-800 flex flex-col overflow-hidden">
                        <div className="p-4 border-b border-gray-800 flex justify-between items-center bg-gray-900/50">
                            <h3 className="text-gray-400 text-xs font-bold uppercase tracking-wider">對話紀錄 (世界線)</h3>
                        </div>
                        <div className="overflow-y-auto flex-grow custom-scrollbar p-2 space-y-1">
                            {(!character.chatSessions || character.chatSessions.length === 0) && (
                                <div className="text-center py-12 text-gray-500 text-xs">尚無紀錄</div>
                            )}
                            {character.chatSessions?.map(s => (
                                <div 
                                    key={s.id}
                                    onClick={() => setSelectedSessionId(s.id)}
                                    className={`p-3 rounded-lg cursor-pointer transition-colors group relative ${selectedSessionId === s.id ? 'bg-indigo-900/30 border border-indigo-500/50' : 'border border-transparent hover:bg-gray-800'}`}
                                >
                                    <div className="flex justify-between items-start">
                                        <h4 className={`text-sm font-medium mb-1 truncate ${selectedSessionId === s.id ? 'text-indigo-200' : 'text-gray-300'}`}>{s.title}</h4>
                                    </div>
                                    <div className="flex items-center gap-2 mt-1">
                                        <span className="text-[10px] text-gray-500">{new Date(s.date).toLocaleDateString()}</span>
                                        <span className="text-[10px] bg-orange-900/40 text-orange-400 px-1.5 rounded flex items-center gap-1">🔥 {s.roundCount} 頁</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                    <div className="col-span-1 lg:col-span-2 bg-gray-900 rounded-xl border border-gray-800 flex flex-col overflow-hidden relative">
                         {activeSession ? (
                                <div className="flex flex-col h-full overflow-y-auto custom-scrollbar">
                                    <div className="p-6 border-b border-gray-800 bg-gray-900 sticky top-0 z-10">
                                        <div className="flex justify-between items-start mb-2">
                                            <h2 className="text-xl font-bold text-white">{activeSession.title}</h2>
                                        </div>
                                        <div className="flex items-center gap-4 text-xs text-gray-500">
                                            <span>{new Date(activeSession.date).toLocaleDateString()}</span>
                                            <span className="bg-orange-900/30 text-orange-400 px-2 py-0.5 rounded border border-orange-500/20 font-bold">🔥 累計 {activeSession.roundCount} 頁</span>
                                        </div>
                                    </div>
                                    
                                    <div className="p-6 space-y-6">
                                        <div className="bg-gray-800/50 p-4 rounded-xl border border-gray-700/50">
                                            <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">劇情摘要</h4>
                                            <p className="text-gray-300 text-sm leading-relaxed whitespace-pre-wrap">{activeSession.summary || "無摘要"}</p>
                                        </div>

                                        <div className="bg-gray-800/50 p-4 rounded-xl border border-gray-700/50">
                                            <div className="flex justify-between items-center mb-2">
                                                <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">最後對話 / Context</h4>
                                            </div>
                                            <div className="bg-gray-950 p-3 rounded-lg border border-gray-800 font-mono text-xs text-gray-400 whitespace-pre-wrap max-h-64 overflow-y-auto custom-scrollbar">
                                                {activeSession.lastContext || "無紀錄內容"}
                                            </div>
                                        </div>

                                        <div className="pt-6 border-t border-gray-800">
                                            <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">屬於此紀錄的精選對話</h4>
                                            {linkedHighlights.length > 0 ? (
                                                <div className="grid grid-cols-1 gap-2">
                                                    {linkedHighlights.map(h => (
                                                        <div 
                                                            key={h.id} 
                                                            onClick={() => { setActiveTab('highlights'); setSelectedHighlightId(h.id); }}
                                                            className="flex justify-between items-center p-3 rounded-lg bg-gray-800/30 border border-gray-700/50 hover:bg-gray-800 cursor-pointer transition-colors group"
                                                        >
                                                            <span className="text-sm text-gray-300">{h.note || "無標題"}</span>
                                                            <span className="text-xs text-indigo-400 opacity-0 group-hover:opacity-100 transition-opacity">前往查看 &rarr;</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            ) : (
                                                <div className="text-xs text-gray-500 italic">尚無關聯的精選對話</div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="flex flex-col items-center justify-center h-full text-gray-500 opacity-50">
                                    <p>選擇左側紀錄以檢視詳情</p>
                                </div>
                            )}
                    </div>
                </div>
            )}

            {/* Tab: Links */}
            {activeTab === 'links' && (
                 <div className="bg-gray-900 rounded-xl p-6 border border-gray-800 min-h-[300px]">
                    {(!character.links || character.links.length === 0) ? (
                        <div className="flex flex-col items-center justify-center h-full text-gray-500 py-10">
                            <span className="text-4xl mb-2">🔗</span>
                            <p className="text-sm">尚未設定外部連結</p>
                        </div>
                    ) : (
                        <div>
                            {renderLinkSection(
                                '對話連結', 
                                character.links.filter(l => l.type === 'chat'), 
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>,
                                'text-indigo-400'
                            )}
                            {renderLinkSection(
                                '設定來源', 
                                character.links.filter(l => l.type === 'source'), 
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>,
                                'text-purple-400'
                            )}
                            {renderLinkSection(
                                '其他資源', 
                                character.links.filter(l => l.type === 'other'), 
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>,
                                'text-green-400'
                            )}
                        </div>
                    )}
                 </div>
            )}
        </div>
      </div>
      
      {/* Share Card Modal */}
      {isShareCardOpen && (
        <ShareCardModal character={character} onClose={() => setIsShareCardOpen(false)} />
      )}
    </div>
  );
};

export default CharacterDetail;