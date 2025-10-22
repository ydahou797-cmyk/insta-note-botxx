import React, { useState, useMemo } from 'react';
import { InstagramAccount, AccountHistoryEntry } from '../types';
import { playSound } from '../sounds';
import { CloseIcon, RevertIcon, TrashIcon, CopyIcon, CheckCircleIcon } from './Icons';

type Version = Partial<InstagramAccount> & Partial<AccountHistoryEntry>;

const VersionDetails: React.FC<{ version: Version }> = ({ version }) => {
  const handleCopy = (textToCopy?: string) => {
    if (!textToCopy) return;
    playSound('copy');
    navigator.clipboard.writeText(textToCopy);
  };

  const renderField = (label: string, value?: string | number | string[], isMono = false, isCopyable = false) => {
    if (value === undefined || value === null || (Array.isArray(value) && value.length === 0)) return null;
    
    const displayValue = Array.isArray(value) ? value.join(', ') : String(value);

    if (displayValue.trim() === '') return null;

    return (
      <div className="flex items-start justify-between text-sm">
          <div className="flex-grow min-w-0">
              <span className="text-gray-400 font-semibold mr-2">{label}:</span>
              <span className={`break-all text-gray-200 ${isMono ? 'font-mono' : 'font-medium'}`}>
                  {displayValue}
              </span>
          </div>
          {isCopyable && (
              <button
                  onClick={() => handleCopy(String(value))}
                  className="ml-2 text-gray-500 hover:text-white flex-shrink-0"
                  title={`Copy ${label}`}
              >
                  <CopyIcon />
              </button>
          )}
      </div>
    );
  };

  return (
    <div className="space-y-1 mt-3">
      {renderField("Username", version.username, false, true)}
      {renderField("Password", version.password, true, true)}
      {renderField("Email", version.email, false, true)}
      {renderField("Email Pass", version.emailPassword, true, true)}
      {renderField("2FA Code", version.twoFactorCode, true, true)}
    </div>
  );
};


interface HistoryModalProps {
  account: InstagramAccount;
  onClose: () => void;
  onRevert: (historyEntry: AccountHistoryEntry) => void;
  onDeleteRequest: (ids: string[]) => void;
}

const HistoryModal: React.FC<HistoryModalProps> = ({ account, onClose, onRevert, onDeleteRequest }) => {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  
  const processedHistory = useMemo(() => {
    if (!account.account_history || account.account_history.length === 0) {
      return [];
    }

    const chronologicalHistory = [...account.account_history].sort((a, b) =>
      new Date(a.changed_at).getTime() - new Date(b.changed_at).getTime()
    );

    const originalEntryId = chronologicalHistory.find(e => e.action === 'create')?.id || chronologicalHistory[0]?.id;

    let editCounter = 0;

    const labeledHistory = chronologicalHistory.map(entry => {
      let displayLabel: string;
      
      if (entry.id === originalEntryId) {
        displayLabel = 'Original Version';
      } else {
        editCounter++;
        displayLabel = `Edit #${editCounter}`;
      }

      const isCurrent = 
        entry.username === account.username &&
        (entry.password || '') === (account.password || '') &&
        (entry.email || '') === (account.email || '') &&
        (entry.emailPassword || '') === (account.emailPassword || '') &&
        (entry.twoFactorCode || '') === (account.twoFactorCode || '');

      return { ...entry, displayLabel, isCurrent };
    });

    return labeledHistory.reverse();
  }, [account]);


  const handleToggleSelection = (id: string) => {
    playSound('toggleOn');
    setSelectedIds(prev => 
      prev.includes(id)
        ? prev.filter(i => i !== id)
        : [...prev, id]
    );
  };

  const handleDeleteClick = () => {
    if (selectedIds.length > 0) {
      playSound('click');
      onDeleteRequest(selectedIds);
      setSelectedIds([]);
    }
  };
  
  const handleRevertClick = (entry: AccountHistoryEntry) => {
    playSound('click');
    onRevert(entry);
  };
  
  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex justify-center items-center z-50 p-4 transition-opacity duration-300">
      <div className="bg-gray-800 rounded-2xl shadow-2xl p-6 sm:p-8 w-full max-w-3xl relative animate-fade-in-up flex flex-col max-h-[90vh]">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors">
          <CloseIcon />
        </button>
        <h2 className="text-3xl font-bold mb-1 text-center text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-600">
          Version History
        </h2>
        <p className="text-center text-gray-400 mb-6 truncate">Track changes for @{account.username}</p>

        <div className="flex-grow overflow-y-auto pr-4 -mr-4 space-y-6">
          {processedHistory.length > 0 ? (
            processedHistory.map((entry, index) => {
              const isOriginal = entry.displayLabel === 'Original Version';

              return (
                <div key={entry.id} className="relative pl-8">
                  <div className={`absolute top-1 left-0 h-full w-0.5 ${index === processedHistory.length - 1 ? 'bg-transparent' : 'bg-gray-700'}`}></div>
                  <div className={`absolute top-1 left-[-9px] h-5 w-5 rounded-full ring-8 ring-gray-800 ${entry.isCurrent ? 'bg-green-500' : 'bg-gray-700'}`}></div>
                  <div className={`bg-gray-900/50 p-4 rounded-lg border ${entry.isCurrent ? 'border-green-500/50' : 'border-gray-700'}`}>
                    <div className="flex flex-col sm:flex-row justify-between items-start gap-3">
                      <div className="flex items-center space-x-3">
                        {!isOriginal && (
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(entry.id)}
                            onChange={() => handleToggleSelection(entry.id)}
                            className="h-4 w-4 accent-red-500 bg-gray-700 border-gray-600 rounded focus:ring-red-600 focus:ring-offset-gray-800 cursor-pointer flex-shrink-0"
                            aria-label={`Select ${entry.displayLabel} for deletion`}
                          />
                        )}
                        <div>
                           <h4 className={`font-bold text-lg ${isOriginal ? 'text-yellow-400' : 'text-gray-300'}`}>
                              {entry.displayLabel}
                          </h4>
                          <p className="text-xs text-gray-500">
                            {new Date(entry.changed_at).toLocaleString(undefined, {
                              dateStyle: 'medium',
                              timeStyle: 'short',
                            })}
                          </p>
                        </div>
                      </div>
                      <div className="self-start sm:self-center flex-shrink-0">
                        {entry.isCurrent ? (
                           <span className="flex items-center gap-1.5 px-3 py-1 text-xs rounded-md bg-green-600 text-white font-semibold">
                              <CheckCircleIcon className="h-4 w-4" />
                              Current
                          </span>
                        ) : (
                          <button 
                            onClick={() => handleRevertClick(entry)}
                            className="flex items-center gap-1.5 px-3 py-1 text-xs rounded-md bg-gray-700 hover:bg-purple-600 text-white font-semibold transition-colors"
                            title={`Use this version`}
                          >
                            <RevertIcon className="h-4 w-4" />
                            Use it
                          </button>
                        )}
                      </div>
                    </div>
                    <VersionDetails version={entry} />
                  </div>
                </div>
              );
            })
          ) : (
            // This fallback shows the current version if history is empty
            <div className="relative pl-8">
                <div className="absolute top-1 left-[-9px] h-5 w-5 rounded-full ring-8 ring-gray-800 bg-green-500"></div>
                <div className="bg-gray-900/50 p-4 rounded-lg border border-green-500/50">
                    <h4 className="font-bold text-lg text-white">Current Version</h4>
                    <p className="text-xs text-gray-500">No previous versions found.</p>
                    <VersionDetails version={account} />
                </div>
            </div>
          )}
        </div>
        
        <div className="pt-6 mt-auto flex flex-col-reverse sm:flex-row justify-between items-center gap-4">
            <div className="w-full sm:w-auto">
                {selectedIds.length > 0 && (
                    <button
                        onClick={handleDeleteClick}
                        className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-md bg-red-600 hover:bg-red-700 text-white font-semibold transition-colors animate-fade-in-up"
                    >
                        <TrashIcon className="h-5 w-5" />
                        Delete Selected ({selectedIds.length})
                    </button>
                )}
            </div>
            <div className="flex space-x-4 w-full sm:w-auto">
                <button type="button" onClick={onClose} className="w-full px-6 py-2 rounded-md bg-gray-600 hover:bg-gray-500 text-white font-semibold transition-colors">Close</button>
            </div>
        </div>
      </div>
    </div>
  );
};

export default HistoryModal;