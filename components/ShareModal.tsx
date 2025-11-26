import React, { useRef, useState } from 'react';
import { Character } from '../types';
import { importCharacters } from '../services/storageService';

interface Props {
  mode: 'import' | 'export';
  isOpen: boolean;
  onClose: () => void;
  exportData?: Character[];
  onImportSuccess?: () => void;
  onGuestLoad?: (data: any, mode: 'full' | 'teaser') => void;
}

const ShareModal: React.FC<Props> = ({ mode, isOpen, onClose, exportData, onImportSuccess, onGuestLoad }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isImporting, setIsImporting] = useState(false);

  if (!isOpen) return null;

  const downloadFile = (data: any, filename: string) => {
    const dataStr = JSON.stringify(data, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDownloadBackup = () => {
    if (!exportData) return;
    const date = new Date().toISOString().split('T')[0].replace(/-/g, '');
    downloadFile(exportData, `charalog_backup_${date}.json`);
  };

  const handleDownloadGuestShare = () => {
    if (!exportData) return;
    const payload = {
        type: 'charalog_guest_pass',
        version: 1,
        data: exportData
    };
    const date = new Date().toISOString().split('T')[0].replace(/-/g, '');
    downloadFile(payload, `charalog_guest_view_${date}.json`);
  };

  const handleDownloadTeaser = () => {
      if (!exportData) return;
      const sanitizedData = exportData.map(c => ({
          ...c,
          lore: '',
          loreItems: [],
          highlights: [],
          chatSessions: [],
          currentProgress: '',
      }));

      const payload = {
          type: 'charalog_teaser',
          version: 1,
          data: sanitizedData
      };
      const date = new Date().toISOString().split('T')[0].replace(/-/g, '');
      downloadFile(payload, `charalog_teaser_${date}.json`);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
        try {
            const json = event.target?.result as string;
            const parsed = JSON.parse(json);
            
            if (parsed.type === 'charalog_guest_pass' && Array.isArray(parsed.data)) {
                if (onGuestLoad) {
                    onGuestLoad(parsed.data, 'full');
                    onClose();
                }
                return;
            }

            if (parsed.type === 'charalog_teaser' && Array.isArray(parsed.data)) {
                if (onGuestLoad) {
                    onGuestLoad(parsed.data, 'teaser');
                    onClose();
                }
                return;
            }

            const dataToImport = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.data) ? parsed.data : null);
            
            if (!dataToImport) throw new Error("格式錯誤");
            
            setIsImporting(true);
            const count = await importCharacters(dataToImport);
            alert(`✅ 成功匯入 ${count} 個角色！\n(若角色已存在會自動更新內容)`);
            if (onImportSuccess) onImportSuccess();
            onClose();
        } catch (err) {
            alert('❌ 匯入失敗：檔案格式錯誤或損毀。請確認您上傳的是正確的 .json 備份檔。');
            console.error(err);
        } finally {
            setIsImporting(false);
        }
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-gray-900 rounded-xl border border-gray-700 w-full max-w-lg p-8 shadow-2xl max-h-[90vh] overflow-y-auto custom-scrollbar">
        <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
          {mode === 'export' ? '📤 匯出資料選項' : '📥 匯入資料檔案'}
        </h2>
        
        {mode === 'export' ? (
            <div className="flex flex-col gap-4">
                <div className="p-4 bg-indigo-900/20 border border-indigo-500/30 rounded-xl">
                    <h3 className="text-indigo-300 font-bold text-sm mb-1">💾 完整備份 (自己用)</h3>
                    <p className="text-xs text-gray-400 mb-3">包含所有詳細設定、對話紀錄與私密內容。請勿隨意分享給陌生人。</p>
                    <button 
                        onClick={handleDownloadBackup}
                        className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold text-sm shadow-lg transition-transform active:scale-95"
                    >
                        下載完整 JSON
                    </button>
                </div>

                <div className="p-4 bg-green-900/20 border border-green-500/30 rounded-xl">
                    <h3 className="text-green-300 font-bold text-sm mb-1">🎁 訪客閱覽包 (給親友)</h3>
                    <p className="text-xs text-gray-400 mb-3">對方只能<b>「唯讀瀏覽」</b>，無法編輯，且不會存入對方的資料庫。適合分享給信任的朋友推坑。</p>
                    <button 
                        onClick={handleDownloadGuestShare}
                        className="w-full py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-bold text-sm shadow-lg transition-transform active:scale-95"
                    >
                        下載訪客分享包
                    </button>
                </div>

                <div className="p-4 bg-orange-900/20 border border-orange-500/30 rounded-xl">
                    <h3 className="text-orange-300 font-bold text-sm mb-1">🎭 推廣預覽包 (公開用)</h3>
                    <p className="text-xs text-gray-400 mb-3">
                        <b>自動移除</b>所有詳細設定、對話紀錄與進度。訪客點擊角色時<b>只會跳出推廣卡</b>。適合公開發布。
                    </p>
                    <button 
                        onClick={handleDownloadTeaser}
                        className="w-full py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg font-bold text-sm shadow-lg transition-transform active:scale-95"
                    >
                        下載安全推廣包 (去敏)
                    </button>
                </div>
            </div>
        ) : (
            <div className="flex flex-col gap-4">
                <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-4">
                    <p className="text-sm text-gray-300 leading-relaxed">
                        系統會自動識別檔案類型：
                    </p>
                    <ul className="list-disc list-inside text-xs text-gray-400 mt-2 space-y-1">
                        <li><b>備份檔</b>：匯入並合併至您的資料庫。</li>
                        <li><b>訪客包/推廣包</b>：自動進入「閱覽模式」，不影響您的資料。</li>
                    </ul>
                </div>
                <div className="relative">
                    <input 
                        type="file"
                        ref={fileInputRef}
                        accept=".json"
                        onChange={handleFileUpload}
                        className="hidden"
                    />
                    <button 
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isImporting}
                        className="w-full py-4 bg-gray-700 hover:bg-gray-600 text-white rounded-xl font-bold border-2 border-dashed border-gray-500 hover:border-indigo-400 flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {isImporting ? (
                            <>
                                <span className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full"></span>
                                匯入中...
                            </>
                        ) : (
                            <>
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" /></svg>
                                選擇檔案 (.json)
                            </>
                        )}
                    </button>
                </div>
            </div>
        )}

        <div className="flex justify-end mt-6 pt-4 border-t border-gray-800">
          <button onClick={onClose} disabled={isImporting} className="px-4 py-2 text-sm text-gray-400 hover:text-white disabled:opacity-50">關閉視窗</button>
        </div>
      </div>
    </div>
  );
};

export default ShareModal;