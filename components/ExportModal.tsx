import React, { useState, useEffect } from 'react';
import { InstagramAccount } from '../types';
import { playSound } from '../sounds';
import { CloseIcon, CopyIcon } from './Icons';

interface ExportModalProps {
  accounts: InstagramAccount[];
  onClose: () => void;
  onCopyAndClose: (markAsSold: boolean) => Promise<void>;
}

const ExportModal: React.FC<ExportModalProps> = ({ accounts, onClose, onCopyAndClose }) => {
  const [format, setFormat] = useState('detailed');
  const [version, setVersion] = useState('latest');
  const [exportedText, setExportedText] = useState('');
  const [copied, setCopied] = useState(false);
  const [markAsSold, setMarkAsSold] = useState(true);

  useEffect(() => {
    const text = accounts.map(acc => {
        let accToExport: Partial<InstagramAccount> = { ...acc };
        if (version === 'original' && acc.account_history && acc.account_history.length > 0) {
          const originalData = acc.account_history[acc.account_history.length - 1]; // Last entry is the oldest
          accToExport = { ...acc, ...originalData };
        }

        if (format === 'detailed') {
          const lines = [
            `Username: ${accToExport.username}`,
            `Password: ${accToExport.password || ''}`,
            `Email: ${accToExport.email || ''}`,
            `Email password: ${accToExport.emailPassword || ''}`,
          ];

          if (accToExport.twoFactorCode) {
            lines.push(`2FA Code: ${accToExport.twoFactorCode}`);
          }

          lines.push(
            `Followers: ${accToExport.followers}`,
            `Year: ${accToExport.creationYear}`
          );
          
          return lines.join('\n');
        } else { // combo format
          const parts = [
            accToExport.username,
            accToExport.password || '',
            accToExport.email || '',
            accToExport.emailPassword || '',
          ];

          if (accToExport.twoFactorCode) {
            parts.push(accToExport.twoFactorCode);
          }
          
          return parts.join(':');
        }
      })
      .join(format === 'detailed' ? '\n\n' : '\n');
    
    setExportedText(text);
  }, [accounts, format, version]);

  const handleCopy = async () => {
    if (copied) return;
    playSound('copy');
    try {
      await navigator.clipboard.writeText(exportedText);
      setCopied(true);
      // This was previously in a setTimeout, causing a race condition and a delay.
      // Now, we await the async operation to ensure it completes reliably.
      await onCopyAndClose(markAsSold);
    } catch (error) {
      console.error("Failed to copy or process accounts:", error);
      // Re-enable button on failure
      setCopied(false); 
    }
  };
  
  const handleFormatChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    playSound('click');
    setFormat(e.target.value);
  };

  const handleVersionChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    playSound('click');
    setVersion(e.target.value);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex justify-center items-center z-50 p-4 transition-opacity duration-300">
      <div className="bg-gray-800 rounded-2xl shadow-2xl p-8 w-full max-w-2xl relative animate-fade-in-up max-h-[90vh] overflow-y-auto">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors">
          <CloseIcon />
        </button>
        <h2 className="text-3xl font-bold mb-6 text-center text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-teal-400">
          Export Accounts
        </h2>

        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Export Format</label>
            <div className="flex flex-col sm:flex-row gap-x-6 gap-y-3 p-3 bg-gray-900/50 rounded-lg border border-gray-700">
              <label className="flex items-center space-x-2 cursor-pointer text-gray-300 hover:text-white transition-colors">
                <input
                  type="radio"
                  name="export-format"
                  value="detailed"
                  checked={format === 'detailed'}
                  onChange={handleFormatChange}
                  className="h-4 w-4 accent-blue-500 bg-gray-700 border-gray-600 focus:ring-blue-600 focus:ring-offset-gray-800"
                />
                <span>Detailed List</span>
              </label>
              <label className="flex items-center space-x-2 cursor-pointer text-gray-300 hover:text-white transition-colors">
                <input
                  type="radio"
                  name="export-format"
                  value="combo"
                  checked={format === 'combo'}
                  onChange={handleFormatChange}
                  className="h-4 w-4 accent-blue-500 bg-gray-700 border-gray-600 focus:ring-blue-600 focus:ring-offset-gray-800"
                />
                <span>Combo List (username:xxx...)</span>
              </label>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Export Version</label>
            <div className="flex flex-col sm:flex-row gap-x-6 gap-y-3 p-3 bg-gray-900/50 rounded-lg border border-gray-700">
              <label className="flex items-center space-x-2 cursor-pointer text-gray-300 hover:text-white transition-colors">
                <input
                  type="radio"
                  name="export-version"
                  value="latest"
                  checked={version === 'latest'}
                  onChange={handleVersionChange}
                  className="h-4 w-4 accent-blue-500 bg-gray-700 border-gray-600 focus:ring-blue-600 focus:ring-offset-gray-800"
                />
                <span>Latest Version (Current)</span>
              </label>
              <label className="flex items-center space-x-2 cursor-pointer text-gray-300 hover:text-white transition-colors">
                <input
                  type="radio"
                  name="export-version"
                  value="original"
                  checked={version === 'original'}
                  onChange={handleVersionChange}
                  className="h-4 w-4 accent-blue-500 bg-gray-700 border-gray-600 focus:ring-blue-600 focus:ring-offset-gray-800"
                />
                <span>Original Version (First Entry)</span>
              </label>
            </div>
          </div>

          <div>
            <label htmlFor="exportData" className="block text-sm font-medium text-gray-300 mb-1">
              Selected Account Data ({accounts.length} accounts)
            </label>
            <textarea
              id="exportData"
              readOnly
              value={exportedText}
              className="w-full h-64 bg-gray-900 border border-gray-700 rounded-md px-3 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition font-mono text-sm"
            />
          </div>

          <div className="flex items-center justify-start">
              <input
                type="checkbox"
                id="markAsSoldCheckbox"
                checked={markAsSold}
                onChange={(e) => setMarkAsSold(e.target.checked)}
                className="h-4 w-4 accent-purple-500 bg-gray-700 border-gray-600 rounded focus:ring-purple-600 focus:ring-offset-gray-800"
              />
              <label htmlFor="markAsSoldCheckbox" className="ml-2 block text-sm text-gray-300 cursor-pointer">
                Automatically mark accounts as sold after copying
              </label>
            </div>

          <div className="pt-2 flex justify-end space-x-4">
            <button type="button" onClick={onClose} className="px-6 py-2 rounded-md bg-gray-600 hover:bg-gray-500 text-white font-semibold transition-colors">
              Close
            </button>
            <button
              type="button"
              onClick={handleCopy}
              disabled={copied}
              className={`flex items-center space-x-2 px-6 py-2 rounded-md text-white font-semibold transition-all transform hover:scale-105 disabled:opacity-75 disabled:cursor-wait ${
                copied
                  ? 'bg-green-600 hover:bg-green-700'
                  : 'bg-gradient-to-r from-blue-500 to-teal-500 hover:from-blue-600 hover:to-teal-600'
              }`}
            >
              <CopyIcon />
              <span>{copied ? 'Processing...' : 'Copy & Close'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExportModal;
