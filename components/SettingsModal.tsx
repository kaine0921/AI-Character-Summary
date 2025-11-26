
import React, { useState, useEffect } from 'react';
import { getApiKey, saveApiKey } from '../services/storageService';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

const SettingsModal: React.FC<Props> = ({ isOpen, onClose }) => {
  const [apiKey, setApiKey] = useState('');

  useEffect(() => {
    const key = getApiKey();
    if (key) setApiKey(key);
  }, [isOpen]);

  const handleSave = () => {
    saveApiKey(apiKey.trim());
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
        <div className="bg-gray-900 rounded-xl border border-gray-700 p-6 w-full max-w-md shadow-2xl">
            <h2 className="text-xl font-bold text-white mb-4">設定</h2>
            
            <div className="mb-6">
                <label className="block text-sm font-medium text-gray-300 mb-2">Google Gemini API 金鑰 (Key)</label>
                
                <div className="bg-indigo-900/20 border border-indigo-500/20 rounded p-3 mb-3">
                   <p className="text-xs text-gray-300">
                     ✨ <b>免費使用提示：</b><br/>
                     Google Gemini API 目前對個人開發者提供免費額度 (Free Tier)。<br/>
                     只要您不是用於大規模商業服務，基本上都是<b>免費</b>的。
                   </p>
                </div>
                
                <p className="text-xs text-gray-500 mb-2">需要此金鑰才能使用「AI 智慧填寫」功能。金鑰僅會儲存在您的瀏覽器中，不會上傳至伺服器。</p>
                <input 
                    type="password" 
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="AIzaSy..."
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg p-3 text-white focus:ring-2 focus:ring-indigo-500 outline-none"
                />
                 <div className="mt-2 text-right">
                    <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" className="inline-flex items-center text-indigo-400 text-xs hover:underline hover:text-indigo-300 font-bold">
                        <span>👉 點此前往 Google AI Studio 取得免費 Key</span>
                        <svg className="w-3 h-3 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
                    </a>
                </div>
            </div>

            <div className="flex justify-end gap-3">
                <button onClick={onClose} className="px-4 py-2 text-sm text-gray-400 hover:text-white">取消</button>
                <button onClick={handleSave} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium">儲存設定</button>
            </div>
        </div>
    </div>
  );
};

export default SettingsModal;
