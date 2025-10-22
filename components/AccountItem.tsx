import React from 'react';
import { InstagramAccount } from '../types';
import { playSound } from '../sounds';
import { EditIcon, TrashIcon, InstagramIcon, SoldIcon, CopyIcon, HistoryIcon } from './Icons';

interface AccountItemProps {
  account: InstagramAccount;
  onEdit: (account: InstagramAccount) => void;
  onDelete: (id: string) => void;
  onToggleSold: (id: string) => void;
  onSelect: (id: string) => void;
  onViewHistory: (account: InstagramAccount) => void;
  isSelected: boolean;
  selectionNumber: number;
}

const AccountItem: React.FC<AccountItemProps> = ({ account, onEdit, onDelete, onToggleSold, onSelect, onViewHistory, isSelected, selectionNumber }) => {

  const handleButtonClick = (e: React.MouseEvent<HTMLButtonElement>, action: () => void) => {
    e.stopPropagation();
    action();
  }

  const handleCopy = (textToCopy?: string) => {
    if (!textToCopy) return;
    playSound('copy');
    navigator.clipboard.writeText(textToCopy);
  };
  
  const cardBaseClasses = 'relative backdrop-blur-sm border rounded-xl shadow-lg p-6 flex flex-col justify-between transition-all duration-300 h-full';
  const soldStateClasses = 'bg-gradient-to-br from-red-900 to-red-800 border-red-700';
  const availableStateClasses = `bg-gray-800/50 ${isSelected ? 'border-purple-500 scale-105' : 'border-gray-700 hover:-translate-y-1'}`;

  const getIconBgClass = () => {
    if (account.sold) {
      return 'bg-red-700';
    }
    if (isSelected) {
      return 'bg-blue-600';
    }
    return 'bg-gradient-to-br from-purple-600 to-pink-500';
  };
  
  const ProfileRepresentation = () => {
    if (account.sold) {
      return <SoldIcon className="h-8 w-8" />;
    }
    return <InstagramIcon />;
  };

  return (
    <div className={`${cardBaseClasses} ${account.sold ? soldStateClasses : availableStateClasses}`}>
      {/* Top Section: Header + Details */}
      <div>
        <div className="flex justify-between items-start mb-4">
          <div className="flex items-center space-x-3 min-w-0">
             <div 
                className={`relative p-2 rounded-full transition-colors cursor-pointer ${getIconBgClass()}`}
                onClick={(e) => { e.stopPropagation(); onSelect(account.id); }}
                title={isSelected ? "Deselect account" : "Select account"}
             >
                <ProfileRepresentation />
                {isSelected && (
                  <span className="absolute -top-1 -right-1 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-blue-500 px-1 text-xs font-bold text-white ring-2 ring-gray-800">
                    {selectionNumber}
                  </span>
                )}
             </div>
             <div className="flex items-center space-x-1.5 min-w-0">
                <h3 
                  className="text-xl font-bold text-white truncate"
                  title={`@${account.username}`}
                >
                  @{account.username}
                </h3>
                {account.account_history && account.account_history.length > 0 && (
                  <button 
                    onClick={(e) => handleButtonClick(e, () => onViewHistory(account))}
                    className={`text-gray-500 transition-colors ${account.sold ? 'cursor-not-allowed opacity-50' : 'hover:text-purple-400'}`}
                    title={account.sold ? "History not available for sold accounts" : `${account.account_history.length} previous version(s) available. Click to view history.`}
                    disabled={account.sold}
                  >
                    <HistoryIcon className="h-4 w-4" />
                  </button>
                )}
                <button 
                    onClick={(e) => handleButtonClick(e, () => handleCopy(account.username))} 
                    className="text-gray-500 hover:text-white" 
                    title="Copy Username"
                >
                    <CopyIcon />
                </button>
             </div>
          </div>
          <div className="flex space-x-2">
            <button 
              onClick={(e) => handleButtonClick(e, () => onEdit(account))} 
              className="p-2 text-gray-400 hover:text-blue-400 transition-colors rounded-full hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={account.sold}
              title={account.sold ? "Cannot edit a sold account" : "Edit account"}
            >
              <EditIcon />
            </button>
            <button onClick={(e) => handleButtonClick(e, () => { playSound('click'); onDelete(account.id); })} className="p-2 text-gray-400 hover:text-red-400 transition-colors rounded-full hover:bg-gray-700">
              <TrashIcon />
            </button>
          </div>
        </div>
        
        <div className="space-y-3 text-gray-300">
          {account.password && (
            <div className="flex items-center">
              <span className="font-semibold text-gray-400 mr-2 flex-shrink-0">password:</span>
              <span className="flex-grow min-w-0 break-all">{account.password}</span>
              <button 
                onClick={(e) => handleButtonClick(e, () => handleCopy(account.password))} 
                className="ml-2 text-gray-400 hover:text-white" 
                title="Copy Password"
              >
                <CopyIcon />
              </button>
            </div>
          )}
          {account.email && (
            <div className="flex items-center">
              <span className="font-semibold text-gray-400 mr-2 flex-shrink-0">email:</span>
              <span className="flex-grow min-w-0 break-all">{account.email}</span>
              <button 
                onClick={(e) => handleButtonClick(e, () => handleCopy(account.email))} 
                className="ml-2 text-gray-400 hover:text-white" 
                title="Copy Email"
              >
                <CopyIcon />
              </button>
            </div>
          )}
          {account.emailPassword && (
            <div className="flex items-center">
              <span className="font-semibold text-gray-400 mr-2 flex-shrink-0">email password:</span>
              <span className="flex-grow min-w-0 break-all">{account.emailPassword}</span>
              <button 
                onClick={(e) => handleButtonClick(e, () => handleCopy(account.emailPassword))} 
                className="ml-2 text-gray-400 hover:text-white" 
                title="Copy Email Password"
              >
                <CopyIcon />
              </button>
            </div>
          )}
          {account.twoFactorCode && (
            <div className="flex items-center">
              <span className="font-semibold text-gray-400 mr-2 flex-shrink-0">2fa:</span>
              <span className="flex-grow font-mono text-sm tracking-wider min-w-0 break-all">{account.twoFactorCode}</span>
              <button 
                onClick={(e) => handleButtonClick(e, () => handleCopy(account.twoFactorCode))} 
                className="ml-2 text-gray-400 hover:text-white" 
                title="Copy 2FA Code"
              >
                <CopyIcon />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Footer Section: Stats + Action Button */}
      <div className="mt-6">
        <div className={`pt-4 border-t flex justify-between text-center transition-colors text-sm ${account.sold ? 'border-red-700' : 'border-gray-700'}`}>
          <div>
            <p className={`font-bold transition-colors ${account.sold ? 'text-red-200' : 'text-purple-400'}`}>{account.followers.toLocaleString()}</p>
            <p className="text-xs text-gray-400 uppercase">Followers</p>
          </div>
          {account.created_at && (
            <div>
              <p className={`font-bold transition-colors ${account.sold ? 'text-red-200' : 'text-gray-200'}`}>{new Date(account.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' })}</p>
              <p className="text-xs text-gray-400 uppercase">Date Added</p>
            </div>
          )}
          <div>
            <p className={`font-bold transition-colors ${account.sold ? 'text-red-200' : 'text-pink-400'}`}>{account.creationYear}</p>
            <p className="text-xs text-gray-400 uppercase">Year Created</p>
          </div>
        </div>
        <button
          onClick={(e) => handleButtonClick(e, () => onToggleSold(account.id))}
          className={`w-full mt-4 py-2 text-sm font-semibold rounded-md transition-colors ${
            account.sold
              ? 'bg-yellow-500 hover:bg-yellow-600 text-black'
              : 'bg-green-500 hover:bg-green-600 text-white'
          }`}
        >
          {account.sold ? 'Make Available' : 'Mark as Sold'}
        </button>
      </div>
    </div>
  );
};

export default AccountItem;
