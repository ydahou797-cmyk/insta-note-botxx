import React, { useState } from 'react';
import { InstagramAccount } from '../types';
import { playSound } from '../sounds';
import { CloseIcon } from './Icons';

type BulkAccountData = Omit<InstagramAccount, 'id'>;

interface BulkAddFormProps {
  onSubmit: (accounts: BulkAccountData[]) => void;
  onClose: () => void;
}

const BulkAddForm: React.FC<BulkAddFormProps> = ({ onSubmit, onClose }) => {
  const [bulkText, setBulkText] = useState('');
  const [defaultFollowers, setDefaultFollowers] = useState(0);
  const [defaultYear, setDefaultYear] = useState(new Date().getFullYear());
  const [error, setError] = useState<string | null>(null);
  const [format, setFormat] = useState('detailed'); // 'detailed' or 'combo'

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (bulkText.trim() === '') {
      setError('Bulk data cannot be empty.');
      playSound('delete');
      return;
    }

    const newAccounts: BulkAccountData[] = [];

    if (format === 'detailed') {
      const accountBlocks = bulkText.trim().split(/\n\s*\n/); // Split by one or more empty lines

      for (const block of accountBlocks) {
        const lines = block.split('\n').map(line => line.trim()).filter(line => line);
        if (lines.length === 4 || lines.length === 5) {
          newAccounts.push({
            username: lines[0],
            password: lines[1],
            email: lines[2],
            emailPassword: lines[3],
            twoFactorCode: lines.length === 5 ? lines[4] : undefined,
            followers: defaultFollowers,
            creationYear: defaultYear,
          });
        } else if (lines.length > 0) {
          setError(`Invalid data block found. Each account must have 4 or 5 lines (username, password, email, email password, [optional] 2FA code). Problem block:\n\n"${block}"`);
          playSound('delete');
          return;
        }
      }
    } else { // combo format
      const lines = bulkText.trim().split('\n').map(line => line.trim()).filter(line => line);
      
      for (const line of lines) {
        const parts = line.split(':');
        if (parts.length < 2) {
          setError(`Invalid combo list line. Each line must at least contain username:password. Problem line:\n\n"${line}"`);
          playSound('delete');
          return;
        }
        newAccounts.push({
          username: parts[0] || '',
          password: parts[1] || '',
          email: parts[2] || undefined,
          emailPassword: parts[3] || undefined,
          twoFactorCode: parts[4] || undefined,
          followers: defaultFollowers,
          creationYear: defaultYear,
        });
      }
    }
    
    // Check for duplicates within the submission
    const usernames = new Set<string>();
    const duplicates: string[] = [];
    for (const acc of newAccounts) {
      const lowerCaseUsername = acc.username.toLowerCase();
      if (usernames.has(lowerCaseUsername)) {
        duplicates.push(acc.username);
      }
      usernames.add(lowerCaseUsername);
    }

    if (duplicates.length > 0) {
      setError(`Your list contains duplicate usernames. Please remove them and try again. Duplicate found: ${duplicates[0]}`);
      playSound('delete');
      return;
    }

    if (newAccounts.length === 0) {
        setError('No valid account data found. Please check the format.');
        playSound('delete');
        return;
    }
    
    playSound('click');
    onSubmit(newAccounts);
  };

  const handleFormatChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    playSound('click');
    setFormat(e.target.value);
    setError(null); // Clear error when changing format
  }
  
  const getInstructions = () => {
    if (format === 'detailed') {
        return (
            <>
              Paste account data below. Each account must have 4 or 5 lines, separated by an empty line.
              <br/>Format: Username, Password, Email, Email Password, [Optional] 2FA Code.
            </>
        )
    }
    return (
        <>
            Paste account data below, one account per line.
            <br />Format: <code>username:password[:email[:email_password[:2fa_code]]]</code>
        </>
    );
  }
  
  const getPlaceholder = () => {
    if (format === 'detailed') {
        return `@username1\npassword123\nuser1@example.com\nemailpass123\nJBSWY3DPEHPK3PXP\n\n@username2\npassword456\nuser2@example.com\nemailpass456`;
    }
    return `@username1:password123:user1@example.com\n@username2:password456`;
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex justify-center items-center z-50 p-4 transition-opacity duration-300">
      <div className="bg-gray-800 rounded-2xl shadow-2xl p-8 w-full max-w-2xl relative animate-fade-in-up max-h-[90vh] overflow-y-auto">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors">
          <CloseIcon />
        </button>
        <h2 className="text-3xl font-bold mb-6 text-center text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-teal-400">
          Bulk Add Accounts
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Import Format</label>
            <div className="flex flex-col sm:flex-row gap-x-6 gap-y-3 p-3 bg-gray-900/50 rounded-lg border border-gray-700">
              <label className="flex items-center space-x-2 cursor-pointer text-gray-300 hover:text-white transition-colors">
                <input
                  type="radio"
                  name="import-format"
                  value="detailed"
                  checked={format === 'detailed'}
                  onChange={handleFormatChange}
                  className="h-4 w-4 accent-blue-500 bg-gray-700 border-gray-600 focus:ring-blue-600 focus:ring-offset-gray-800"
                />
                <span>Detailed Format</span>
              </label>
              <label className="flex items-center space-x-2 cursor-pointer text-gray-300 hover:text-white transition-colors">
                <input
                  type="radio"
                  name="import-format"
                  value="combo"
                  checked={format === 'combo'}
                  onChange={handleFormatChange}
                  className="h-4 w-4 accent-blue-500 bg-gray-700 border-gray-600 focus:ring-blue-600 focus:ring-offset-gray-800"
                />
                <span>Combo List Format</span>
              </label>
            </div>
          </div>
        
          <div>
            <label htmlFor="bulkText" className="block text-sm font-medium text-gray-300 mb-1">
              Account Data
            </label>
            <p className="text-xs text-gray-400 mb-2">
              {getInstructions()}
            </p>
            <textarea
              id="bulkText"
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              required
              className="w-full h-48 bg-gray-700 border border-gray-600 rounded-md px-3 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition font-mono text-sm"
              placeholder={getPlaceholder()}
            />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="defaultFollowers" className="block text-sm font-medium text-gray-300 mb-1">Default Followers</label>
              <input type="number" id="defaultFollowers" value={defaultFollowers} onChange={(e) => setDefaultFollowers(Number(e.target.value))} className="w-full bg-gray-700 border border-gray-600 rounded-md px-3 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition" />
            </div>
            <div>
              <label htmlFor="defaultYear" className="block text-sm font-medium text-gray-300 mb-1">Default Creation Year</label>
              <input type="number" id="defaultYear" value={defaultYear} onChange={(e) => setDefaultYear(Number(e.target.value))} className="w-full bg-gray-700 border border-gray-600 rounded-md px-3 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition" />
            </div>
          </div>
          
          {error && <p className="text-red-400 text-sm bg-red-900/50 p-3 rounded-md whitespace-pre-wrap">{error}</p>}

          <div className="pt-4 flex justify-end space-x-4">
            <button type="button" onClick={onClose} className="px-6 py-2 rounded-md bg-gray-600 hover:bg-gray-500 text-white font-semibold transition-colors">Cancel</button>
            <button type="submit" className="px-6 py-2 rounded-md bg-gradient-to-r from-blue-500 to-teal-500 hover:from-blue-600 hover:to-teal-600 text-white font-semibold transition-all transform hover:scale-105">
              Add Accounts
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default BulkAddForm;