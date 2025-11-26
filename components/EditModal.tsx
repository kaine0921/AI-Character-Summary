import React, { useState, useEffect } from 'react';
import { Character, CharacterStatus, LoreItem, LinkItem } from '../types';
import { analyzeCharacterText } from '../services/geminiService';
import { getApiKey } from '../services/storageService';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSave: (character: Character) => Promise<void>; // Changed to Promise
  onOpenSettings: () => void;
  initialData?: Character;
}

const EditModal: React.FC<Props> = ({ isOpen, onClose, onSave, onOpenSettings, initialData }) => {
  const [formData, setFormData] = useState<Partial<Character>>({
    name: '',
    status: CharacterStatus.NOT_CREATED,
    isBookmarked: false,
    tags: [],
    lore: '',
    loreItems: [],
    summary: '',
    currentProgress: '',
    sourceUrl: '',
    creatorUrl: '',
    links: [],
    avatarPositionX: 50,
    avatarPositionY: 50,
    bannerPositionX: undefined,
    bannerPositionY: undefined,
  });
  const [tagInput, setTagInput] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  
  // Lore Chapter Management State
  const [activeLoreId, setActiveLoreId] = useState<string | null>(null);
  const [showAutoSplitInput, setShowAutoSplitInput] = useState(false);
  const [autoSplitText, setAutoSplitText] = useState('');
  
  // Chapter Deletion State
  const [chapterToDeleteId, setChapterToDeleteId] = useState<string | null>(null);

  // Drag and Drop state for tags
  const [draggedTagIndex, setDraggedTagIndex] = useState<number | null>(null);
  
  // AI State
  const [aiInput, setAiInput] = useState(''); 
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null); 
  
  const [aiSuggestedSummary, setAiSuggestedSummary] = useState('');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);

  useEffect(() => {
    if (initialData) {
      setFormData(initialData);
      if (initialData.loreItems && initialData.loreItems.length > 0) {
        setActiveLoreId(initialData.loreItems[0].id);
      }
    } else {
      setFormData({
        name: '',
        status: CharacterStatus.NOT_CREATED,
        isBookmarked: false,
        tags: [],
        lore: '',
        loreItems: [],
        summary: '',
        currentProgress: '',
        sourceUrl: '',
        creatorUrl: '',
        links: [],
        avatarPositionX: 50,
        avatarPositionY: 50,
        bannerPositionX: undefined,
        bannerPositionY: undefined,
      });
      setAiInput('');
      setAiSuggestedSummary('');
      setAvatarFile(null);
      setAiError(null);
      setActiveLoreId(null);
    }
  }, [initialData, isOpen]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleCheckboxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, checked } = e.target;
    setFormData(prev => ({ ...prev, [name]: checked }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.size > 5 * 1024 * 1024) { // 5MB limit warning, though IDB can handle more, huge images slow down UI
          alert("圖片檔案較大 (>5MB)，可能會影響載入速度，建議壓縮後再上傳。");
      }
      setAvatarFile(file);
    }
  };

  const handleAddTag = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && tagInput.trim()) {
      e.preventDefault();
      setFormData(prev => ({ ...prev, tags: [...(prev.tags || []), tagInput.trim()] }));
      setTagInput('');
    }
  };

  const removeTag = (tagToRemove: string) => {
    setFormData(prev => ({ ...prev, tags: (prev.tags || []).filter(t => t !== tagToRemove) }));
  };

  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedTagIndex(index);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault(); 
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault();
    if (draggedTagIndex === null || draggedTagIndex === dropIndex) return;

    const newTags = [...(formData.tags || [])];
    const [movedTag] = newTags.splice(draggedTagIndex, 1);
    newTags.splice(dropIndex, 0, movedTag);

    setFormData(prev => ({ ...prev, tags: newTags }));
    setDraggedTagIndex(null);
  };

  const handleAddChapter = () => {
    const newChapter: LoreItem = {
      id: crypto.randomUUID(),
      title: '新章節',
      content: ''
    };
    const newItems = [...(formData.loreItems || []), newChapter];
    setFormData(prev => ({ ...prev, loreItems: newItems }));
    setActiveLoreId(newChapter.id);
  };

  const handleDeleteClick = (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setChapterToDeleteId(id);
  };

  const confirmDeleteChapter = () => {
    if (chapterToDeleteId) {
        const newItems = (formData.loreItems || []).filter(item => item.id !== chapterToDeleteId);
        setFormData(prev => ({ ...prev, loreItems: newItems }));
        if (activeLoreId === chapterToDeleteId) {
            setActiveLoreId(newItems.length > 0 ? newItems[0].id : null);
        }
        setChapterToDeleteId(null);
    }
  };

  const updateActiveChapter = (field: 'title' | 'content', value: string) => {
    const newItems = (formData.loreItems || []).map(item => 
      item.id === activeLoreId ? { ...item, [field]: value } : item
    );
    setFormData(prev => ({ ...prev, loreItems: newItems }));
  };

  const handleAutoSplit = () => {
    if (!autoSplitText.trim()) return;
    const regex = /(?:【|\[)(.*?)(?:】|\])/g;
    let match;
    const newItems: LoreItem[] = [];
    
    const firstMatchIndex = autoSplitText.search(regex);
    if (firstMatchIndex > 0) {
        newItems.push({
            id: crypto.randomUUID(),
            title: '前言 / 基礎設定',
            content: autoSplitText.substring(0, firstMatchIndex).trim()
        });
    } else if (firstMatchIndex === -1) {
        newItems.push({
            id: crypto.randomUUID(),
            title: '完整設定',
            content: autoSplitText.trim()
        });
        setFormData(prev => ({ ...prev, loreItems: [...(prev.loreItems || []), ...newItems] }));
        setShowAutoSplitInput(false);
        setAutoSplitText('');
        if (newItems.length > 0) setActiveLoreId(newItems[0].id);
        return;
    }

    while ((match = regex.exec(autoSplitText)) !== null) {
      const title = match[1];
      const startIndex = match.index + match[0].length;
      const nextMatch = autoSplitText.substring(startIndex).search(regex);
      const endIndex = nextMatch !== -1 ? startIndex + nextMatch : autoSplitText.length;
      const content = autoSplitText.substring(startIndex, endIndex).trim();
      if (title && content) {
          newItems.push({
            id: crypto.randomUUID(),
            title: title,
            content: content
          });
      }
    }

    if (newItems.length > 0) {
        setFormData(prev => ({ ...prev, loreItems: [...(prev.loreItems || []), ...newItems] }));
        setActiveLoreId(newItems[0].id);
        alert(`成功識別並分割了 ${newItems.length} 個章節！`);
    } else {
        alert("未能識別章節格式。請確保文章包含 【標題】 或 [標題] 格式。");
    }
    
    setShowAutoSplitInput(false);
    setAutoSplitText('');
  };

  // --- Link Management ---
  const handleAddLink = () => {
      const newLink: LinkItem = {
          id: crypto.randomUUID(),
          title: '連結',
          url: '',
          type: 'chat'
      };
      setFormData(prev => ({ ...prev, links: [...(prev.links || []), newLink] }));
  };

  const updateLink = (id: string, field: keyof LinkItem, value: string) => {
      const newLinks = (formData.links || []).map(link => 
          link.id === id ? { ...link, [field]: value } : link
      );
      setFormData(prev => ({ ...prev, links: newLinks }));
  };

  const removeLink = (id: string) => {
      setFormData(prev => ({ ...prev, links: (prev.links || []).filter(l => l.id !== id) }));
  };

  const handleAiAnalyze = async () => {
    if (!aiInput.trim()) return;
    setAiError(null);
    
    const apiKey = getApiKey();
    if (!apiKey) {
      if (window.confirm("需要設定 Google Gemini API Key 才能使用 AI 功能。\n\n目前 Google 對個人使用者提供免費額度，是否現在前往設定？")) {
        onOpenSettings();
      }
      return;
    }

    setIsAnalyzing(true);
    setAiSuggestedSummary('');
    try {
      const result = await analyzeCharacterText(aiInput, apiKey);
      setAiSuggestedSummary(result.summary);
      setFormData(prev => ({
        ...prev,
        name: prev.name || result.name,
        tags: [...new Set([...(prev.tags || []), ...result.tags])],
        loreItems: [...(prev.loreItems || []), {
            id: crypto.randomUUID(),
            title: 'AI 分析設定',
            content: result.loreSnippet
        }]
      }));
    } catch (error) {
      const msg = error instanceof Error ? error.message : "發生未知錯誤";
      console.error(error);
      setAiError(msg);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const applySuggestedSummary = () => {
    setFormData(prev => ({ ...prev, summary: aiSuggestedSummary }));
    setAiSuggestedSummary('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name?.trim()) {
        alert("請輸入角色名稱 (必填)");
        return;
    }

    setIsSaving(true);

    const processSave = async (avatarBase64?: string) => {
      const legacyLore = formData.loreItems?.map(l => `【${l.title}】\n${l.content}`).join('\n\n') || formData.lore;

      const newCharacter: Character = {
        id: initialData?.id || crypto.randomUUID(),
        name: formData.name || '未命名',
        avatarUrl: avatarBase64 || formData.avatarUrl,
        avatarPositionX: formData.avatarPositionX ?? 50,
        avatarPositionY: formData.avatarPositionY ?? 50,
        bannerPositionX: formData.bannerPositionX ?? initialData?.bannerPositionX, 
        bannerPositionY: formData.bannerPositionY ?? initialData?.bannerPositionY, 
        sourceUrl: formData.sourceUrl,
        creatorUrl: formData.creatorUrl,
        links: formData.links || [],
        tags: formData.tags || [],
        status: formData.status as CharacterStatus,
        isBookmarked: formData.isBookmarked || false,
        summary: formData.summary || '',
        lore: legacyLore || '',
        loreItems: formData.loreItems || [],
        currentProgress: formData.currentProgress || '',
        highlights: initialData?.highlights || [],
        chatSessions: initialData?.chatSessions || [],
        lastInteractedAt: Date.now(),
        createdAt: initialData?.createdAt || Date.now(),
      };

      try {
        await onSave(newCharacter);
        onClose();
      } catch (error: any) {
        console.error("Save failed:", error);
        alert("儲存失敗，發生未知錯誤。請檢查控制台資訊。");
      } finally {
        setIsSaving(false);
      }
    };

    if (avatarFile) {
      const reader = new FileReader();
      reader.onloadend = () => {
        processSave(reader.result as string);
      };
      reader.readAsDataURL(avatarFile);
    } else {
      processSave();
    }
  };

  const activeLoreItem = formData.loreItems?.find(i => i.id === activeLoreId);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="bg-gray-900 w-full max-w-6xl max-h-[95vh] rounded-2xl shadow-2xl border border-gray-700 flex flex-col relative">
        
        <div className="p-5 border-b border-gray-800 flex justify-between items-center bg-gray-900 rounded-t-2xl">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            {initialData ? '編輯角色' : '新增角色'}
            {isAnalyzing && <span className="text-xs font-normal text-indigo-400 animate-pulse">(AI 正在讀取資料中...)</span>}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <div className="overflow-y-auto p-6 space-y-8 custom-scrollbar bg-gray-900/50">
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
             {/* Left Column: Basic Info */}
             <div className="space-y-6">
                
                {/* AI Auto-Fill */}
                <div className="bg-indigo-900/20 p-4 rounded-xl border border-indigo-500/30">
                    <label className="block text-sm font-bold text-indigo-300 mb-2 flex items-center">
                    <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm0 18a8 8 0 1 1 8-8 8 8 0 0 1-8 8z"/><path d="M12 6a6 6 0 0 0-6 6h2a4 4 0 0 1 4-4z"/></svg>
                    AI 智慧填寫 (基本資料)
                    </label>
                    <textarea 
                        value={aiInput}
                        onChange={(e) => {
                            setAiInput(e.target.value);
                            setAiError(null);
                        }}
                        placeholder="貼上 Threads 貼文、角色卡內容或一大段設定文...AI 會自動幫您推論出常見的小說標籤！"
                        className="w-full bg-gray-950 border border-gray-700 rounded-lg p-3 text-sm text-gray-200 focus:ring-1 focus:ring-indigo-500 outline-none h-24 resize-none mb-2"
                    />
                    <button 
                        type="button"
                        onClick={handleAiAnalyze}
                        disabled={isAnalyzing || !aiInput}
                        className={`w-full py-2 rounded-lg text-sm font-bold flex items-center justify-center transition-all ${
                            isAnalyzing ? 'bg-gray-700 text-gray-400 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg'
                        }`}
                    >
                        {isAnalyzing ? (
                        <>
                            <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full mr-2"></span>
                            AI 分析中...
                        </>
                        ) : '✨ 產生基本資料與推薦標籤'}
                    </button>
                    {aiError && (
                        <div className="mt-2 p-2 bg-red-900/30 border border-red-500/50 rounded text-xs text-red-300 flex items-start gap-2">
                             <svg className="w-4 h-4 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                             <span>{aiError}</span>
                        </div>
                    )}
                </div>

                <form id="characterForm" onSubmit={handleSubmit} className="space-y-4">
                    {/* Status & Bookmark */}
                    <div className="flex gap-4 items-end">
                        <div className="flex-grow">
                            <label className="block text-xs font-medium text-gray-400 mb-1">目前狀態</label>
                            <select 
                            name="status" 
                            value={formData.status} 
                            onChange={handleInputChange} 
                            className="w-full bg-gray-800 border border-gray-700 rounded-lg p-2.5 text-white focus:border-indigo-500 outline-none"
                            >
                            {Object.values(CharacterStatus).map(s => (
                                <option key={s} value={s}>{s}</option>
                            ))}
                            </select>
                        </div>
                        <div className="pb-3">
                             <label className="flex items-center gap-2 cursor-pointer select-none">
                                <input 
                                    type="checkbox" 
                                    name="isBookmarked"
                                    checked={formData.isBookmarked}
                                    onChange={handleCheckboxChange}
                                    className="w-5 h-5 rounded border-gray-600 bg-gray-700 text-indigo-600 focus:ring-indigo-500"
                                />
                                <span className="text-sm text-yellow-500 font-bold flex items-center gap-1">
                                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path d="M5 4a2 2 0 012-2h6a2 2 0 012 2v14l-5-2.5L5 18V4z" /></svg>
                                    已歸檔至書籤
                                </span>
                             </label>
                        </div>
                    </div>

                    {/* Name */}
                    <div>
                        <label className="block text-xs font-medium text-gray-400 mb-1">角色名稱 <span className="text-red-500">*</span></label>
                        <input 
                        type="text" 
                        name="name" 
                        value={formData.name} 
                        onChange={handleInputChange} 
                        className="w-full bg-gray-800 border border-gray-700 rounded-lg p-2.5 text-white focus:border-indigo-500 outline-none"
                        />
                    </div>

                    {/* Avatar */}
                    <div>
                        <label className="block text-xs font-medium text-gray-400 mb-1">頭像圖片</label>
                        <div className="flex flex-col gap-3">
                            <div className="flex items-start gap-4">
                                {formData.avatarUrl || avatarFile ? (
                                    <div className="relative group">
                                        <img 
                                            src={avatarFile ? URL.createObjectURL(avatarFile) : formData.avatarUrl} 
                                            alt="Preview" 
                                            className="w-24 h-24 rounded-lg object-cover border border-gray-600" 
                                        />
                                    </div>
                                ) : (
                                    <div className="w-24 h-24 rounded-lg bg-gray-800 border border-gray-700 flex items-center justify-center text-gray-500">
                                        無圖片
                                    </div>
                                )}
                                <div className="flex-1">
                                    <input 
                                        type="file" 
                                        accept="image/*"
                                        onChange={handleFileChange}
                                        className="block w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-gray-700 file:text-white hover:file:bg-gray-600 mb-2"
                                    />
                                    <p className="text-[10px] text-gray-500">
                                        提示：圖片位置可以在列表頁面透過滑鼠拖曳調整。詳細頁面的封面圖也可單獨調整。
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Tags */}
                    <div>
                        <label className="block text-xs font-medium text-gray-400 mb-1">標籤 (輸入後按 Enter，可拖曳排序)</label>
                        <div className="flex flex-wrap gap-2 mb-2 p-2 bg-gray-800 border border-gray-700 rounded-lg min-h-[42px]">
                        {formData.tags?.map((tag, index) => (
                            <span 
                              key={tag} 
                              draggable
                              onDragStart={(e) => handleDragStart(e, index)}
                              onDragOver={handleDragOver}
                              onDrop={(e) => handleDrop(e, index)}
                              className="bg-indigo-900/50 text-indigo-200 text-xs px-2 py-1 rounded flex items-center gap-1 cursor-move hover:bg-indigo-800/50 transition-colors border border-transparent hover:border-indigo-500/30"
                              title="拖曳以排序"
                            >
                              {tag}
                              <button type="button" onClick={() => removeTag(tag)} className="hover:text-white ml-1 text-indigo-400">×</button>
                            </span>
                        ))}
                        <input 
                            type="text" 
                            value={tagInput}
                            onChange={(e) => setTagInput(e.target.value)}
                            onKeyDown={handleAddTag}
                            placeholder={formData.tags?.length === 0 ? "例如：病嬌, 奇幻, 義兄..." : ""}
                            className="bg-transparent outline-none text-sm text-white flex-grow min-w-[100px]"
                        />
                        </div>
                    </div>

                    {/* Summary */}
                    <div>
                        <label className="block text-xs font-medium text-gray-400 mb-1">簡易介紹</label>
                        <textarea 
                        name="summary" 
                        value={formData.summary} 
                        onChange={handleInputChange} 
                        rows={3}
                        className="w-full bg-gray-800 border border-gray-700 rounded-lg p-3 text-sm text-white focus:border-indigo-500 outline-none resize-none mb-2"
                        />
                        
                        {/* AI Suggested Summary Block */}
                        {aiSuggestedSummary && (
                            <div className="bg-indigo-900/10 border border-indigo-500/20 rounded-lg p-3 animate-fade-in mt-2">
                                <div className="flex items-center justify-between mb-2">
                                    <span className="text-xs font-bold text-indigo-300 flex items-center gap-1">
                                        <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3zM6 8a2 2 0 11-4 0 2 2 0 014 0zM16 18v-3a5.972 5.972 0 00-.75-2.906A3.005 3.005 0 0119 15v3h-3zM4.75 12.094A5.973 5.973 0 004 15v3H1v-3a3 3 0 013.75-2.906z" /></svg>
                                        AI 建議的簡介
                                    </span>
                                    <button 
                                        type="button"
                                        onClick={applySuggestedSummary}
                                        className="text-xs bg-indigo-600 hover:bg-indigo-500 text-white px-2 py-1 rounded transition-colors flex items-center gap-1"
                                    >
                                        ✨ 採用此簡介
                                    </button>
                                </div>
                                <p className="text-sm text-gray-300 italic border-l-2 border-indigo-500 pl-2">
                                    {aiSuggestedSummary}
                                </p>
                            </div>
                        )}
                    </div>
                </form>
             </div>

             {/* Right Column: Lore & Progress */}
             <div className="space-y-6 flex flex-col h-full">
                
                {/* Current Progress Section */}
                <div className="bg-green-900/10 p-4 rounded-xl border border-green-500/20">
                    <label className="block text-sm font-bold text-green-400 mb-2 flex items-center justify-between">
                       <span className="flex items-center gap-2">
                         <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                         當前劇情進度紀錄
                       </span>
                    </label>
                    <textarea 
                        name="currentProgress"
                        value={formData.currentProgress}
                        onChange={handleInputChange}
                        rows={3}
                        placeholder="在此貼上您整理好的劇情進度..."
                        className="w-full bg-gray-800 border border-gray-700 rounded-lg p-3 text-sm text-white focus:border-green-500 outline-none resize-none"
                    />
                </div>

                {/* Lore Management Section */}
                <div className="flex-grow flex flex-col bg-gray-900/50 rounded-xl border border-gray-800 overflow-hidden min-h-[350px]">
                    <div className="p-3 bg-gray-800 border-b border-gray-700 flex justify-between items-center">
                        <label className="text-sm font-bold text-gray-300">詳細設定 & 世界觀 (章節管理)</label>
                        <div className="flex gap-2">
                           <button 
                                type="button"
                                onClick={() => setShowAutoSplitInput(true)}
                                className="px-2 py-1 text-xs bg-indigo-600 hover:bg-indigo-500 text-white rounded flex items-center gap-1"
                                title="貼上包含【標題】的長文，自動切分章節"
                           >
                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.384-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" /></svg>
                                🪄 智能分章
                           </button>
                           <button 
                                type="button"
                                onClick={handleAddChapter}
                                className="px-2 py-1 text-xs bg-gray-700 hover:bg-gray-600 text-white rounded"
                           >
                                + 新增章節
                           </button>
                        </div>
                    </div>
                    
                    {showAutoSplitInput ? (
                        <div className="flex-grow p-4 bg-indigo-900/10 flex flex-col">
                            <h4 className="text-indigo-300 text-sm font-bold mb-2">✨ 貼上長文自動分割</h4>
                            <p className="text-xs text-gray-400 mb-2">系統會自動識別 <span className="text-white">【標題】</span> 或 <span className="text-white">[標題]</span> 格式來切割章節。</p>
                            <textarea 
                                value={autoSplitText}
                                onChange={(e) => setAutoSplitText(e.target.value)}
                                placeholder="請在此貼上整篇文章..."
                                className="flex-grow w-full bg-gray-950 border border-gray-700 rounded-lg p-3 text-xs text-white outline-none mb-3 resize-none font-mono"
                            />
                            <div className="flex justify-end gap-2">
                                <button 
                                    onClick={() => setShowAutoSplitInput(false)}
                                    className="px-3 py-1 text-xs text-gray-400 hover:text-white"
                                >
                                    取消
                                </button>
                                <button 
                                    onClick={handleAutoSplit}
                                    className="px-3 py-1 text-xs bg-indigo-600 text-white rounded hover:bg-indigo-500 font-bold"
                                >
                                    開始分割
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="flex-grow flex flex-col md:flex-row">
                            {/* Chapter List */}
                            <div className="w-full md:w-1/3 border-r border-gray-700 flex flex-col bg-gray-900/30 overflow-hidden">
                                <div className="flex-grow overflow-y-auto custom-scrollbar p-2 space-y-1">
                                    {(formData.loreItems || []).length === 0 && (
                                        <div className="text-center py-10 text-gray-500 text-xs px-2">
                                            尚未建立章節。<br/>點擊右上角新增，或使用智能分章。
                                        </div>
                                    )}
                                    {formData.loreItems?.map(item => (
                                        <div 
                                            key={item.id}
                                            onClick={() => setActiveLoreId(item.id)}
                                            className={`p-2 rounded cursor-pointer text-xs flex justify-between items-center group ${
                                                activeLoreId === item.id ? 'bg-indigo-600 text-white shadow' : 'text-gray-400 hover:bg-gray-800 hover:text-gray-200'
                                            }`}
                                        >
                                            <span className="truncate font-medium">{item.title || "無標題"}</span>
                                            <button 
                                                type="button"
                                                onClick={(e) => handleDeleteClick(item.id, e)}
                                                className={`text-gray-500 hover:text-red-400 p-1 opacity-0 group-hover:opacity-100 transition-opacity ${activeLoreId === item.id ? 'text-indigo-200 hover:text-white' : ''}`}
                                            >
                                                ×
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Chapter Editor */}
                            <div className="w-full md:w-2/3 flex flex-col bg-gray-800/20">
                                {activeLoreItem ? (
                                    <>
                                        <input 
                                            type="text" 
                                            value={activeLoreItem.title}
                                            onChange={(e) => updateActiveChapter('title', e.target.value)}
                                            className="bg-gray-800 border-b border-gray-700 p-3 text-sm font-bold text-white outline-none focus:bg-gray-800"
                                            placeholder="章節標題..."
                                        />
                                        <textarea 
                                            value={activeLoreItem.content}
                                            onChange={(e) => updateActiveChapter('content', e.target.value)}
                                            className="flex-grow bg-transparent p-3 text-sm text-gray-300 outline-none resize-none custom-scrollbar font-serif leading-relaxed"
                                            placeholder="章節內容..."
                                        />
                                    </>
                                ) : (
                                    <div className="flex-grow flex items-center justify-center text-gray-500 text-xs">
                                        請選擇或新增一個章節
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>

                {/* External Links Manager */}
                <div className="bg-gray-900/50 border border-gray-800 rounded-xl p-3">
                    <div className="flex justify-between items-center mb-2">
                        <label className="text-sm font-bold text-gray-300">外部連結管理</label>
                        <button 
                            type="button" 
                            onClick={handleAddLink}
                            className="text-xs bg-indigo-600 hover:bg-indigo-500 text-white px-2 py-1 rounded flex items-center gap-1"
                        >
                            + 新增連結
                        </button>
                    </div>
                    <div className="space-y-2 max-h-32 overflow-y-auto custom-scrollbar">
                        {(formData.links || []).length === 0 && (
                            <div className="text-center py-4 text-gray-500 text-xs">尚無外部連結</div>
                        )}
                        {formData.links?.map(link => (
                            <div key={link.id} className="flex items-center gap-2 bg-gray-800 p-2 rounded border border-gray-700">
                                <select 
                                    value={link.type}
                                    onChange={(e) => updateLink(link.id, 'type', e.target.value)}
                                    className="bg-gray-900 text-white text-xs p-1.5 rounded border border-gray-600 outline-none w-24"
                                >
                                    <option value="chat">💬 對話</option>
                                    <option value="source">📄 來源</option>
                                    <option value="other">🔗 其他</option>
                                </select>
                                <input 
                                    type="text" 
                                    value={link.title} 
                                    onChange={(e) => updateLink(link.id, 'title', e.target.value)}
                                    placeholder="標題 (例: C.AI)" 
                                    className="bg-gray-900 text-white text-xs p-1.5 rounded border border-gray-600 outline-none w-32"
                                />
                                <input 
                                    type="text" 
                                    value={link.url} 
                                    onChange={(e) => updateLink(link.id, 'url', e.target.value)}
                                    placeholder="https://..." 
                                    className="bg-gray-900 text-white text-xs p-1.5 rounded border border-gray-600 outline-none flex-grow"
                                />
                                <button 
                                    type="button"
                                    onClick={() => removeLink(link.id)}
                                    className="text-gray-500 hover:text-red-400 p-1"
                                >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
             </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-800 flex justify-end gap-3 bg-gray-900 rounded-b-2xl">
          <button onClick={onClose} className="px-4 py-2 text-sm text-gray-400 hover:text-white" disabled={isSaving}>取消</button>
          <button 
            type="submit" 
            form="characterForm"
            disabled={isSaving}
            className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold rounded-lg shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSaving ? '儲存中...' : '儲存角色'}
          </button>
        </div>
        
        {chapterToDeleteId && (
            <div className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm rounded-2xl">
                <div className="bg-gray-800 border border-gray-600 p-5 rounded-xl shadow-2xl w-full max-w-xs text-center">
                    <h4 className="text-white font-bold mb-2">確認刪除章節？</h4>
                    <p className="text-xs text-gray-400 mb-4">此動作無法復原。</p>
                    <div className="flex gap-2 justify-center">
                        <button 
                            type="button"
                            onClick={() => setChapterToDeleteId(null)}
                            className="px-3 py-1.5 text-xs bg-gray-700 hover:bg-gray-600 text-white rounded"
                        >
                            取消
                        </button>
                        <button 
                            type="button"
                            onClick={confirmDeleteChapter}
                            className="px-3 py-1.5 text-xs bg-red-600 hover:bg-red-700 text-white rounded font-bold"
                        >
                            刪除
                        </button>
                    </div>
                </div>
            </div>
        )}
      </div>
    </div>
  );
};

export default EditModal;