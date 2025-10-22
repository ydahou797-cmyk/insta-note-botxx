import React, { useState, useEffect } from 'react';
import { InstagramAccount } from '../types';
import { playSound } from '../sounds';
import { CloseIcon, AlertIcon, ExternalLinkIcon } from './Icons';

interface AccountFormProps {
  onSubmit: (account: Omit<InstagramAccount, 'id'> | InstagramAccount) => void;
  onClose: () => void;
  initialData?: InstagramAccount | null;
}

const AccountForm: React.FC<AccountFormProps> = ({ onSubmit, onClose, initialData }) => {
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    email: '',
    emailPassword: '',
    twoFactorCode: '',
    followers: 0,
    creationYear: new Date().getFullYear(),
    tags: '',
  });

  const isEditing = !!initialData;

  useEffect(() => {
    if (initialData) {
      setFormData({
        username: initialData.username || '',
        password: initialData.password || '',
        email: initialData.email || '',
        emailPassword: initialData.emailPassword || '',
        twoFactorCode: initialData.twoFactorCode || '',
        followers: initialData.followers || 0,
        creationYear: initialData.creationYear || new Date().getFullYear(),
        tags: initialData.tags ? initialData.tags.join(', ') : '',
      });
    }
  }, [initialData]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'number' ? parseInt(value, 10) || 0 : value,
    }));
  };

  const handleClose = () => {
    playSound('close');
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.username.trim() === '') {
      alert('Username is required.');
      playSound('delete');
      return;
    }
    playSound('click');

    const { tags, ...restOfData } = formData;
    const processedTags = tags.split(',').map(t => t.trim()).filter(Boolean);
    const finalData = { ...restOfData, tags: processedTags };

    onSubmit(isEditing ? { ...finalData, id: initialData!.id } : finalData);
  };

  const handleCheckUsername = () => {
    playSound('click');
    if (formData.username.trim()) {
        const username = formData.username.startsWith('@') ? formData.username.substring(1) : formData.username;
        const url = `https://www.instagram.com/${username.trim()}`;
        window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex justify-center items-center z-50 p-4 transition-opacity duration-300">
      <div className="bg-gray-800 rounded-2xl shadow-2xl p-8 w-full max-w-lg relative animate-fade-in-up max-h-[95vh] overflow-y-auto">
        <button onClick={handleClose} className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors">
          <CloseIcon />
        </button>
        <h2 className="text-3xl font-bold mb-6 text-center text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-600">
          {isEditing ? 'Edit Account' : 'Add New Account'}
        </h2>
        
        <div className="mb-6 bg-yellow-900/30 border border-yellow-600 text-yellow-300 px-4 py-3 rounded-lg flex items-start space-x-3">
          <AlertIcon />
          <p className="text-sm">
            <strong>Security Warning:</strong> Storing passwords is risky. Use a dedicated password manager for better security. This app stores data locally and is for note-taking purposes only.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="username" className="block text-sm font-medium text-gray-300 mb-1">Username</label>
            <div className="relative">
              <input type="text" id="username" name="username" value={formData.username} onChange={handleChange} required className="w-full bg-gray-700 border border-gray-600 rounded-md px-3 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 transition pr-10" placeholder="@username" />
              <button 
                type="button" 
                onClick={handleCheckUsername}
                disabled={!formData.username.trim()}
                className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-purple-400 disabled:text-gray-600 disabled:cursor-not-allowed transition-colors"
                title="Check username on Instagram"
              >
                <ExternalLinkIcon />
              </button>
            </div>
             <p className="text-xs text-gray-500 mt-1">Check username on Instagram to verify availability and follower count.</p>
          </div>
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-300 mb-1">Password</label>
            <input type="text" id="password" name="password" value={formData.password} onChange={handleChange} className="w-full bg-gray-700 border border-gray-600 rounded-md px-3 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 transition" placeholder="Enter password" />
          </div>
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-300 mb-1">Email</label>
            <input type="email" id="email" name="email" value={formData.email} onChange={handleChange} className="w-full bg-gray-700 border border-gray-600 rounded-md px-3 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 transition" placeholder="user@example.com" />
          </div>
          <div>
            <label htmlFor="emailPassword" className="block text-sm font-medium text-gray-300 mb-1">Email Password</label>
            <input type="text" id="emailPassword" name="emailPassword" value={formData.emailPassword} onChange={handleChange} className="w-full bg-gray-700 border border-gray-600 rounded-md px-3 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 transition" placeholder="Enter email password" />
          </div>
          <div>
            <label htmlFor="twoFactorCode" className="block text-sm font-medium text-gray-300 mb-1">2FA Code</label>
            <input type="text" id="twoFactorCode" name="twoFactorCode" value={formData.twoFactorCode} onChange={handleChange} className="w-full bg-gray-700 border border-gray-600 rounded-md px-3 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 transition" placeholder="e.g., JBSWY3DPEHPK3PXP" />
          </div>
          <div>
            <label htmlFor="tags" className="block text-sm font-medium text-gray-300 mb-1">Tags (comma-separated)</label>
            <input type="text" id="tags" name="tags" value={formData.tags} onChange={handleChange} className="w-full bg-gray-700 border border-gray-600 rounded-md px-3 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 transition" placeholder="e.g., OG, rare, personal" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="followers" className="block text-sm font-medium text-gray-300 mb-1">Followers</label>
              <input type="number" id="followers" name="followers" value={formData.followers} onChange={handleChange} className="w-full bg-gray-700 border border-gray-600 rounded-md px-3 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 transition" />
            </div>
            <div>
              <label htmlFor="creationYear" className="block text-sm font-medium text-gray-300 mb-1">Creation Year</label>
              <input type="number" id="creationYear" name="creationYear" value={formData.creationYear} onChange={handleChange} className="w-full bg-gray-700 border border-gray-600 rounded-md px-3 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 transition" />
            </div>
          </div>
          <div className="pt-4 flex justify-end space-x-4">
            <button type="button" onClick={handleClose} className="px-6 py-2 rounded-md bg-gray-600 hover:bg-gray-500 text-white font-semibold transition-colors">Cancel</button>
            <button type="submit" className="px-6 py-2 rounded-md bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-semibold transition-all transform hover:scale-105">
              {isEditing ? 'Save Changes' : 'Add Account'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AccountForm;