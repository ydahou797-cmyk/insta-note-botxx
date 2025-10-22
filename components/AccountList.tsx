import React from 'react';
import { InstagramAccount } from '../types';
import AccountItem from './AccountItem';

interface AccountListProps {
  accounts: InstagramAccount[];
  onEdit: (account: InstagramAccount) => void;
  onDelete: (id: string) => void;
  onToggleSold: (id: string) => void;
  onSelect: (id: string) => void;
  onViewHistory: (account: InstagramAccount) => void;
  selectedAccounts: string[];
}

const AccountList: React.FC<AccountListProps> = ({ accounts, onEdit, onDelete, onToggleSold, onSelect, onViewHistory, selectedAccounts }) => {
  if (accounts.length === 0) {
    return (
      <div className="text-center py-20">
        <h2 className="text-2xl font-semibold text-gray-400">No accounts added yet.</h2>
        <p className="text-gray-500 mt-2">Click the "Add Account" button to get started!</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {accounts.map(account => {
        const selectionIndex = selectedAccounts.indexOf(account.id);
        const isSelected = selectionIndex !== -1;
        const selectionNumber = isSelected ? selectionIndex + 1 : 0;

        return (
            <AccountItem 
                key={account.id} 
                account={account} 
                onEdit={onEdit} 
                onDelete={onDelete} 
                onToggleSold={onToggleSold}
                onSelect={onSelect}
                onViewHistory={onViewHistory}
                isSelected={isSelected}
                selectionNumber={selectionNumber}
            />
        );
      })}
    </div>
  );
};

export default AccountList;