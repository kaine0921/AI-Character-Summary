
import React from 'react';
import { DialogueItem } from '../types';

interface Props {
  dialogue?: DialogueItem[];
  characterName: string;
  avatarUrl?: string;
  avatarPosition?: { x: number; y: number };
}

const ChatLogRenderer: React.FC<Props> = ({ 
  dialogue,
  characterName, 
  avatarUrl, 
  avatarPosition 
}) => {
  
  if (!dialogue || dialogue.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center h-full text-gray-500 opacity-50 p-10">
            <p>暫無對話內容</p>
        </div>
      );
  }

  // Helper to parse inline formatting like **bold**
  const parseInlineFormatting = (text: string) => {
      // Split by ** delimiter (non-greedy match)
      const parts = text.split(/(\*\*.*?\*\*)/g);
      
      return parts.map((part, i) => {
          if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
              // Changed from font-bold to font-extrabold for better visibility
              return <strong key={i} className="font-extrabold mx-0.5 text-inherit">{part.slice(2, -2)}</strong>;
          }
          return <span key={i}>{part}</span>;
      });
  };

  // Helper to process regular text lines (blockquotes, newlines, dividers, headings, lists)
  const renderNormalTextLines = (text: string, isPlayer: boolean) => {
    const lines = text.split('\n');
    return lines.map((line, index) => {
        const trimmed = line.trim();
        
        // 1. Horizontal Rule (---)
        if (trimmed === '---') {
            return <hr key={index} className={`my-3 border-t-2 ${isPlayer ? 'border-indigo-400/30' : 'border-gray-600/50'}`} />;
        }

        // 2. Heading (### Text)
        if (trimmed.startsWith('### ')) {
            const content = trimmed.slice(4); // Remove "### "
            return (
                <h3 key={index} className="text-lg font-extrabold my-2 leading-tight">
                    {parseInlineFormatting(content)}
                </h3>
            );
        }

        // 3. Bullet List (- Text)
        if (trimmed.startsWith('- ')) {
            const content = trimmed.slice(2); // Remove "- "
            return (
                <div key={index} className="flex items-start gap-2 my-1 pl-1">
                    <span className={`font-bold text-lg leading-none mt-0.5 ${isPlayer ? 'text-indigo-200' : 'text-gray-500'}`}>•</span>
                    <span className="leading-relaxed">{parseInlineFormatting(content)}</span>
                </div>
            );
        }

        // 4. Blockquote (> Text)
        if (trimmed.startsWith('>')) {
            // Remove the ">" marker and optional leading space
            const content = line.replace(/^\s*>\s?/, '');
            
            return (
                <blockquote 
                    key={index} 
                    className={`border-l-4 pl-3 py-0.5 my-1 text-sm italic font-medium ${
                        isPlayer 
                            ? 'border-indigo-300 text-indigo-100 bg-indigo-700/20' 
                            : 'border-gray-500 text-gray-400 bg-black/10'
                    }`}
                >
                    {parseInlineFormatting(content)}
                </blockquote>
            );
        }

        // 5. Regular empty line (maintain spacing)
        if (line === '') {
            return <div key={index} className="h-2" />;
        }

        // 6. Regular text
        return (
            <div key={index} className="min-h-[1.2em]">
                {parseInlineFormatting(line)}
            </div>
        );
    });
  };

  // Main content renderer: splits text by ``` code blocks ```
  const renderMessageContent = (text: string, isPlayer: boolean) => {
      // Split by ``` ... ```
      // The regex captures the delimiter so we can identify the blocks
      const parts = text.split(/(```[\s\S]*?```)/g);

      return parts.map((part, i) => {
          // Check if this part is a code block
          if (part.startsWith('```') && part.endsWith('```')) {
              // Remove the backticks
              // slice(3, -3) removes the first 3 and last 3 characters
              const content = part.slice(3, -3).trim();
              
              return (
                  <div 
                    key={i} 
                    className={`my-3 p-3 rounded-lg text-xs md:text-sm font-mono whitespace-pre-wrap border shadow-inner ${
                        isPlayer 
                          ? 'bg-indigo-900/40 border-indigo-400/30 text-indigo-100' 
                          : 'bg-black/40 border-gray-600/40 text-gray-300'
                    }`}
                  >
                      {parseInlineFormatting(content)}
                  </div>
              );
          }

          // Render normal text parts
          if (!part) return null;
          return <div key={i}>{renderNormalTextLines(part, isPlayer)}</div>;
      });
  };

  return (
    <div className="flex flex-col gap-6 py-4 px-2 w-full max-w-4xl mx-auto pb-20">
      {dialogue.map((item) => {
          const isPlayer = item.sender === 'player';
          
          if (isPlayer) {
              // Player Message (Right)
              return (
                <div key={item.id} className="flex justify-end animate-fade-in group">
                    <div className="flex flex-col items-end max-w-[85%] lg:max-w-[75%]">
                        <div className="bg-indigo-600 text-white px-5 py-3 rounded-2xl rounded-tr-sm shadow-md text-sm leading-relaxed w-full">
                            {renderMessageContent(item.content, true)}
                        </div>
                    </div>
                </div>
              );
          } else {
              // Character Message (Left)
              return (
                <div key={item.id} className="flex items-start gap-4 animate-fade-in group">
                    {/* Avatar */}
                    <div className="flex-shrink-0 w-10 h-10 lg:w-12 lg:h-12 rounded-full overflow-hidden bg-gray-800 border border-gray-700 shadow-sm mt-1">
                        {avatarUrl ? (
                                <img 
                                src={avatarUrl} 
                                alt={characterName} 
                                className="w-full h-full object-cover"
                                style={{ 
                                    objectPosition: `${avatarPosition?.x ?? 50}% ${avatarPosition?.y ?? 50}%` 
                                }}
                            />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center text-[10px] text-gray-500">AI</div>
                        )}
                    </div>
                    
                    <div className="flex flex-col items-start max-w-[85%] lg:max-w-[75%]">
                        <span className="text-xs text-gray-400 mb-1 ml-1 font-bold">{characterName}</span>
                        <div className="bg-gray-800 border border-gray-700 text-gray-200 px-5 py-4 rounded-2xl rounded-tl-sm shadow-sm text-sm leading-relaxed w-full">
                            {renderMessageContent(item.content, false)}
                        </div>
                    </div>
                </div>
              );
          }
      })}
    </div>
  );
};

export default ChatLogRenderer;
