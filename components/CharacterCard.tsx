
import React, { useState, useRef, useEffect } from 'react';
import { Character, CharacterStatus } from '../types';

interface Props {
  character: Character;
  onClick: (character: Character) => void;
  onUpdate: (character: Character) => void;
}

const CharacterCard: React.FC<Props> = ({ character, onClick, onUpdate }) => {
  const [isRepositioning, setIsRepositioning] = useState(false);
  const [position, setPosition] = useState({ 
    x: character.avatarPositionX ?? 50, 
    y: character.avatarPositionY ?? 50 
  });

  // Reset local state when character changes, unless currently editing
  useEffect(() => {
    if (!isRepositioning) {
        setPosition({
            x: character.avatarPositionX ?? 50, 
            y: character.avatarPositionY ?? 50 
        });
    }
  }, [character.avatarPositionX, character.avatarPositionY, isRepositioning]);

  const imgRef = useRef<HTMLImageElement>(null);
  const dragStart = useRef<{x: number, y: number} | null>(null);
  const startPos = useRef<{x: number, y: number} | null>(null);

  const handleStartReposition = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsRepositioning(true);
  };

  const handleSavePosition = (e: React.MouseEvent) => {
    e.stopPropagation();
    onUpdate({
        ...character,
        avatarPositionX: position.x,
        avatarPositionY: position.y
    });
    setIsRepositioning(false);
  };

  const handleCancelPosition = (e: React.MouseEvent) => {
    e.stopPropagation();
    setPosition({
        x: character.avatarPositionX ?? 50, 
        y: character.avatarPositionY ?? 50 
    });
    setIsRepositioning(false);
  };

  const onMouseDown = (e: React.MouseEvent) => {
    if (!isRepositioning) return;
    e.preventDefault();
    e.stopPropagation();
    dragStart.current = { x: e.clientX, y: e.clientY };
    startPos.current = { ...position };
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  const onMouseMove = (e: MouseEvent) => {
    if (!dragStart.current || !startPos.current || !imgRef.current) return;
    
    const rect = imgRef.current.parentElement?.getBoundingClientRect();
    if(!rect) return;

    const deltaX = e.clientX - dragStart.current.x;
    const deltaY = e.clientY - dragStart.current.y;

    // Calculate percentage change based on container size
    const percentChangeX = (deltaX / rect.width) * 100;
    const percentChangeY = (deltaY / rect.height) * 100;

    let newX = startPos.current.x - percentChangeX;
    let newY = startPos.current.y - percentChangeY;

    // Clamp between 0 and 100
    newX = Math.max(0, Math.min(100, newX));
    newY = Math.max(0, Math.min(100, newY));

    setPosition({ x: newX, y: newY });
  };

  const onMouseUp = () => {
    window.removeEventListener('mousemove', onMouseMove);
    window.removeEventListener('mouseup', onMouseUp);
    dragStart.current = null;
    startPos.current = null;
  };

  // Logic to show only first 3 tags
  const visibleTags = character.tags.slice(0, 3);
  const remainingTags = character.tags.length - 3;

  // Calculate total rounds
  const totalRounds = character.chatSessions?.reduce((acc, s) => acc + (s.roundCount || 0), 0) || 0;

  return (
    <div 
      onClick={(e) => {
        if (!isRepositioning) onClick(character);
      }}
      className={`bg-gray-800 rounded-xl overflow-hidden transition-all shadow-lg hover:shadow-2xl hover:-translate-y-1 group relative ${isRepositioning ? 'ring-2 ring-indigo-500 cursor-default' : 'cursor-pointer hover:ring-2 hover:ring-indigo-500'}`}
    >
      {/* Image Container */}
      <div 
        className={`h-48 w-full bg-gray-700 relative overflow-hidden ${isRepositioning ? 'cursor-move' : ''}`}
        onMouseDown={onMouseDown}
      >
        {character.avatarUrl ? (
          <img 
            ref={imgRef}
            src={character.avatarUrl} 
            alt={character.name} 
            className={`w-full h-full object-cover transition-transform duration-500 ${isRepositioning ? '' : 'group-hover:scale-110'}`}
            style={{ 
                objectPosition: `${position.x}% ${position.y}%` 
            }}
            draggable={false}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-500 bg-gray-900">
            <span className="text-4xl">?</span>
          </div>
        )}
        
        {/* Round Count Badge (Overlay Bottom Right) */}
        {totalRounds > 0 && !isRepositioning && (
            <div className="absolute bottom-2 right-2 z-10">
                <span className="flex items-center gap-1 text-[10px] font-bold text-orange-400 bg-black/60 backdrop-blur-md px-2 py-1 rounded-lg border border-orange-500/30 shadow-sm" title={`累積對話 ${totalRounds} 頁`}>
                    🔥 {totalRounds}
                </span>
            </div>
        )}

        {/* Reposition Overlay Hint */}
        {isRepositioning && (
            <div className="absolute inset-0 bg-black/20 flex items-center justify-center pointer-events-none border-2 border-dashed border-white/50 m-2 rounded">
                 <span className="text-white text-xs font-bold bg-black/50 px-2 py-1 rounded backdrop-blur-md">
                    拖曳圖片以調整位置
                 </span>
            </div>
        )}

        {/* Reposition Controls */}
        {isRepositioning ? (
            <div className="absolute top-2 right-2 flex gap-2 z-20">
                <button 
                    onClick={handleCancelPosition}
                    className="bg-gray-800 text-white text-xs px-3 py-1.5 rounded shadow hover:bg-gray-700 border border-gray-600 font-medium"
                >
                    取消
                </button>
                <button 
                    onClick={handleSavePosition}
                    className="bg-indigo-600 text-white text-xs px-3 py-1.5 rounded shadow hover:bg-indigo-700 font-bold"
                >
                    儲存
                </button>
            </div>
        ) : (
             character.avatarUrl && (
                <button 
                    onClick={handleStartReposition}
                    className="absolute top-2 right-2 z-20 bg-black/60 backdrop-blur-md text-white text-xs px-2 py-1.5 rounded border border-white/20 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black/80 flex items-center gap-1 shadow-lg"
                >
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" /></svg>
                    調整位置
                </button>
             )
        )}
      </div>
      
      {/* Content */}
      <div className="p-4 flex flex-col gap-3">
        {/* Header: Name & Bookmark */}
        <div className="flex justify-between items-start">
            <h3 className="text-lg font-bold text-white truncate flex items-center gap-2">
                {character.name}
                {character.isBookmarked && (
                    <svg className="w-4 h-4 text-yellow-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" /></svg>
                )}
            </h3>
        </div>

        {/* Tags Row */}
        <div className="flex flex-wrap gap-1.5">
             {visibleTags.map(tag => (
                <span key={tag} className="text-[10px] text-indigo-200 bg-indigo-900/30 px-1.5 py-0.5 rounded border border-indigo-500/20 truncate max-w-[100px]">
                    #{tag}
                </span>
             ))}
             {remainingTags > 0 && (
                <span className="text-[10px] text-gray-400 bg-gray-700 px-1.5 py-0.5 rounded">
                    +{remainingTags}
                </span>
             )}
        </div>
        
        {/* Summary */}
        <p className="text-xs text-gray-400 line-clamp-6 whitespace-pre-wrap">
          {character.summary || "暫無簡介"}
        </p>
      </div>
    </div>
  );
};

export default CharacterCard;
