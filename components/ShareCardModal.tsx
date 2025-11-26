
import React, { useRef, useState } from 'react';
import { toPng, toBlob } from 'html-to-image';
import { Character } from '../types';

interface Props {
  character: Character;
  onClose: () => void;
}

const ShareCardModal: React.FC<Props> = ({ character, onClose }) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  const handleDownloadImage = async () => {
    if (cardRef.current === null) return;
    setIsGenerating(true);
    
    try {
      await new Promise(resolve => setTimeout(resolve, 100));
      const dataUrl = await toPng(cardRef.current, { cacheBust: true, pixelRatio: 2 });
      const link = document.createElement('a');
      link.download = `${character.name}_推廣卡.png`;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error(err);
      alert('圖片下載失敗，請稍後再試。');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopyImage = async () => {
    if (cardRef.current === null) return;
    setIsGenerating(true);

    try {
        await new Promise(resolve => setTimeout(resolve, 100));
        const blob = await toBlob(cardRef.current, { cacheBust: true, pixelRatio: 2 });
        if (!blob) throw new Error("圖片生成失敗");
        
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        alert('✅ 圖片已複製！\n您可以直接在 Discord 或 Line 貼上 (Ctrl+V)。');
    } catch (err) {
        console.error(err);
        alert('❌ 複製失敗。\n\n原因可能是：\n1. 瀏覽器不支援直接複製圖片\n2. 權限不足 (請嘗試使用 HTTPS 或 localhost)\n\n建議改用「下載圖片」按鈕。');
    } finally {
        setIsGenerating(false);
    }
  };

  const handleCopyText = async () => {
      const text = `
【${character.name}】
標籤：${character.tags.join(', ')}

簡介：
${character.summary}

詳細設定：
${character.lore}
      `.trim();
      
      try {
        await navigator.clipboard.writeText(text);
        alert('✅ 已複製角色詳細設定到剪貼簿！');
      } catch (err) {
        console.error("Copy failed", err);
        alert('❌ 複製文字失敗，請手動選取複製。');
      }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-gray-900 rounded-xl border border-gray-700 w-full max-w-lg shadow-2xl flex flex-col max-h-[90vh]">
        <div className="p-4 border-b border-gray-800 flex justify-between items-center bg-gray-900 rounded-t-xl">
          <h2 className="text-lg font-bold text-white">分享角色推廣卡</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-grow flex flex-col items-center bg-gray-900 custom-scrollbar">
            {/* The Card to be captured */}
            <div ref={cardRef} className="w-full max-w-sm bg-gray-950 rounded-2xl overflow-hidden border border-gray-800 shadow-2xl relative">
                {/* Image Section */}
                <div className="h-72 relative">
                    {character.avatarUrl ? (
                         <img 
                            src={character.avatarUrl} 
                            alt={character.name} 
                            className="w-full h-full object-cover"
                            style={{ 
                                objectPosition: `${character.avatarPositionX ?? 50}% ${character.avatarPositionY ?? 50}%` 
                            }}
                        />
                    ) : (
                        <div className="w-full h-full bg-gradient-to-br from-indigo-900 to-gray-900 flex items-center justify-center">
                             <span className="text-6xl">?</span>
                        </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-gray-950 via-transparent to-transparent"></div>
                    
                    {/* Name Overlay */}
                    <div className="absolute bottom-0 left-0 p-6 w-full">
                         <h2 className="text-4xl font-bold text-white drop-shadow-xl mb-1 tracking-tight">{character.name}</h2>
                    </div>
                </div>
                
                {/* Content Section */}
                <div className="p-6 bg-gray-950 text-white relative">
                     {/* Decorative Element */}
                     <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-indigo-500/10 to-transparent rounded-bl-full -mr-6 -mt-6"></div>

                     {/* Tags Section (Moved to Content Top, Full List) */}
                     <div className="flex flex-wrap gap-2 mb-6 relative z-10">
                        {character.tags.map(tag => (
                            <span key={tag} className="text-xs font-medium bg-indigo-900/40 text-indigo-300 border border-indigo-500/30 px-2.5 py-1 rounded-md shadow-sm">
                                #{tag}
                            </span>
                        ))}
                     </div>

                     <div className="flex items-center gap-2 mb-3 border-b border-gray-800 pb-2">
                        <div className="w-1 h-4 bg-indigo-500 rounded-full"></div>
                        <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest">Character Profile</h3>
                     </div>
                     
                     <p className="text-sm text-gray-300 leading-relaxed font-serif whitespace-pre-wrap">
                        {character.summary || "這個角色很神秘，還沒有留下任何簡介..."}
                     </p>

                     <div className="mt-8 pt-4 border-t border-gray-800 flex justify-between items-center text-gray-600">
                         <div className="text-[10px] font-medium tracking-wide">GENERATED BY CHARALOG</div>
                         <div className="text-[10px] font-mono">{new Date().toLocaleDateString()}</div>
                     </div>
                </div>
            </div>
        </div>

        <div className="p-4 border-t border-gray-800 bg-gray-900 rounded-b-xl flex flex-wrap gap-3 justify-center">
            <button 
                onClick={handleCopyText}
                className="px-3 py-2 bg-gray-800 hover:bg-gray-700 text-white text-sm font-medium rounded-lg transition-colors flex items-center gap-2 border border-gray-700"
            >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" /></svg>
                複製文字
            </button>
            <button 
                onClick={handleCopyImage}
                disabled={isGenerating}
                className="px-4 py-2 bg-indigo-700 hover:bg-indigo-600 text-white text-sm font-bold rounded-lg shadow flex items-center gap-2 disabled:opacity-50 transition-all active:scale-95"
            >
                {isGenerating ? (
                    <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full"></span>
                ) : (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
                )}
                複製圖片
            </button>
            <button 
                onClick={handleDownloadImage}
                disabled={isGenerating}
                className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white text-sm font-bold rounded-lg shadow flex items-center gap-2 disabled:opacity-50 transition-all active:scale-95"
            >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                下載圖片
            </button>
        </div>
      </div>
    </div>
  );
};

export default ShareCardModal;
