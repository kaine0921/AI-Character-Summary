import React from 'react';
import { Highlight } from '../types';

interface Props {
  highlight: Highlight;
  onDelete: (id: string) => void;
}

const HighlightCard: React.FC<Props> = ({ highlight, onDelete }) => {
  return (
    <div className="bg-gray-800 p-4 rounded-lg border border-gray-700 relative group transition-all hover:bg-gray-750">
      <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
        <button 
          onClick={() => onDelete(highlight.id)}
          className="text-gray-500 hover:text-red-400"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
      <blockquote className="text-gray-200 italic font-medium mb-2 pl-3 border-l-2 border-indigo-500">
        "{highlight.text}"
      </blockquote>
      {highlight.note && (
        <p className="text-sm text-gray-400 mb-2">{highlight.note}</p>
      )}
      <p className="text-xs text-gray-500 text-right">{new Date(highlight.date).toLocaleDateString()}</p>
    </div>
  );
};

export default HighlightCard;
