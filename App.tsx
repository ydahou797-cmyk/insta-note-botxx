import React, { useState, useEffect, useMemo, useCallback } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './supabase';
import { InstagramAccount, AccountHistoryEntry } from './types';
import AccountList from './components/AccountList';
import AccountForm from './components/AccountForm';
import BulkAddForm from './components/BulkAddForm';
import ExportModal from './components/ExportModal';
import ConfirmationModal from './components/ConfirmationModal';
import HistoryModal from './components/HistoryModal';
import Auth from './components/Auth';
import ScrollControls from './components/ScrollControls';
import { playSound } from './sounds';
import { UploadIcon, SearchIcon, MuteIcon, UnmuteIcon, PlusIcon, ClipboardListIcon, SoldIcon, TrashIcon, CloseIcon, AlertIcon, CheckCircleIcon } from './components/Icons';


const App: React.FC = () => {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [accounts, setAccounts] = useState<InstagramAccount[]>([]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isBulkFormOpen, setIsBulkFormOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<InstagramAccount | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAccounts, setSelectedAccounts] = useState<string[]>([]);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [viewingHistoryAccount, setViewingHistoryAccount] = useState<InstagramAccount | null>(null);
  const [isMuted, setIsMuted] = useState(() => {
    try {
      return localStorage.getItem('insta-note-bot-muted') === 'true';
    } catch {
      return false;
    }
  });
  
  const [deleteConfirmation, setDeleteConfirmation] = useState<{ isOpen: boolean; id: string | null; type: 'single' | 'multiple' }>({
    isOpen: false,
    id: null,
    type: 'single'
  });
  
  const [historyDeleteConfirmation, setHistoryDeleteConfirmation] = useState<{ isOpen: boolean; accountId: string | null, ids: string[] }>({
    isOpen: false,
    accountId: null,
    ids: [],
  });
  
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  const user = useMemo(() => session?.user, [session]);

  const showNotification = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setNotification({ message, type });
    const timer = setTimeout(() => {
        setNotification(null);
    }, 5000);
    return () => clearTimeout(timer);
  }, []);

  const getAccounts = useCallback(async () => {
    if (!user) return;
    try {
      // Fetch accounts and their related history in a single query
      const { data, error } = await supabase
        .from('accounts')
        .select('*, account_history(*, user_id)')
        .order('created_at', { ascending: false });

      if (error) {
        // Handle cases where the history table is misconfigured
        if ((error.code === 'PGRST205' && error.message.includes("account_history")) || 
            (error.code === 'PGRST200' && error.message.includes("relationship"))) {
          
          let errorMessage = "Could not load version history. ";
          if (error.code === 'PGRST205') {
            errorMessage += "Please ensure the 'account_history' table exists in Supabase.";
          } else { // PGRST200
            errorMessage += "Please create a foreign key from 'account_history.account_id' to 'accounts.id' in your Supabase dashboard.";
          }
          showNotification(errorMessage, 'error');

          // Fallback to fetching only accounts
          const { data: accountsOnlyData, error: accountsOnlyError } = await supabase
            .from('accounts')
            .select('*')
            .order('created_at', { ascending: false });

          if (accountsOnlyError) throw accountsOnlyError;
          // Set accounts without history data, the UI will handle this gracefully.
          setAccounts(accountsOnlyData || []);
        } else {
          throw error;
        }
      } else {
        setAccounts(data as InstagramAccount[]);
      }
    } catch (error) {
        console.error("Error fetching accounts:", error);
        showNotification(`Error fetching data: ${(error as Error).message}`, 'error');
    }
  }, [user, showNotification]);

  useEffect(() => {
    const getSession = async () => {
        const { data: { session } } = await supabase.auth.getSession();
        setSession(session);
        setLoading(false);
    }
    getSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
        setSession(session);
        if (_event === 'SIGNED_IN') {
          playSound('success');
        }
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (user) {
      getAccounts();
    } else {
      setAccounts([]);
    }
  }, [user, getAccounts]);

  const isAnyModalOpen = useMemo(() =>
    isFormOpen ||
    isBulkFormOpen ||
    isExportModalOpen ||
    isHistoryModalOpen ||
    deleteConfirmation.isOpen ||
    historyDeleteConfirmation.isOpen,
    [isFormOpen, isBulkFormOpen, isExportModalOpen, isHistoryModalOpen, deleteConfirmation.isOpen, historyDeleteConfirmation.isOpen]
  );

  useEffect(() => {
    if (isAnyModalOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isAnyModalOpen]);


  const handleLogout = async () => {
    playSound('close');
    await supabase.auth.signOut();
    setSession(null);
  };
  
  const openForm = (account: InstagramAccount | null = null) => {
    playSound('open');
    setEditingAccount(account);
    setIsFormOpen(true);
  };

  const closeForm = () => {
    setIsFormOpen(false);
    setEditingAccount(null);
  };
  
  const handleFormSubmit = async (accountData: Omit<InstagramAccount, 'id'> | InstagramAccount) => {
    if (!user) return;
    closeForm();

    if ('id' in accountData) { // Editing an existing account
      const originalAccount = accounts.find(acc => acc.id === accountData.id);
      if (!originalAccount) {
        showNotification("Original account not found for editing.", 'error');
        return;
      }
      
      const { id, account_history, ...updatePayload } = accountData as InstagramAccount;

      const { error: updateError } = await supabase.from('accounts').update(updatePayload).eq('id', id);
      
      if (updateError) {
        console.error("Error updating account:", updateError);
        showNotification('Failed to update account.', 'error');
        return;
      }

      const hasSensitiveDataChanged =
        originalAccount.username !== accountData.username ||
        originalAccount.password !== accountData.password ||
        originalAccount.email !== accountData.email ||
        originalAccount.emailPassword !== accountData.emailPassword ||
        originalAccount.twoFactorCode !== accountData.twoFactorCode;
      
      if (hasSensitiveDataChanged) {
        const historyEntryPayload = {
          account_id: originalAccount.id,
          user_id: user.id,
          changed_at: new Date().toISOString(),
          action: 'edit' as const,
          username: originalAccount.username,
          password: originalAccount.password,
          email: originalAccount.email,
          emailPassword: originalAccount.emailPassword,
          twoFactorCode: originalAccount.twoFactorCode,
        };
        const { error: historyError } = await supabase.from('account_history').insert([historyEntryPayload]);
        if (historyError) {
          console.error("Error saving history:", historyError);
          showNotification('Account updated, but failed to save version history.', 'error');
        }
      }
      
      playSound('success');
      getAccounts(); // Refresh data from source of truth
    } else { // Adding a new account
      const { account_history, ...accountDataForSupabase } = accountData as any;
      const payload = { ...accountDataForSupabase, user_id: user.id };
      
      const { data: newAccountsData, error } = await supabase.from('accounts').insert([payload]).select();

      if (error) {
        console.error("Error adding account:", error);
        showNotification(`Error: ${error.message}`, 'error');
      } else if (newAccountsData && newAccountsData.length > 0) {
        const newAccount = newAccountsData[0];
        
        const historyEntryPayload = {
          account_id: newAccount.id,
          user_id: user.id,
          changed_at: newAccount.created_at,
          action: 'create' as const,
          username: newAccount.username,
          password: newAccount.password,
          email: newAccount.email,
          emailPassword: newAccount.emailPassword,
          twoFactorCode: newAccount.twoFactorCode,
        };
        const { error: historyError } = await supabase.from('account_history').insert([historyEntryPayload]);
        
        if (historyError) {
          console.error("Error creating initial history:", historyError);
          showNotification('Account added, but failed to create initial version history.', 'error');
        }

        playSound('success');
        getAccounts(); 
      }
    }
  };
  
  const handleBulkFormSubmit = async (newAccounts: Omit<InstagramAccount, 'id'>[]) => {
    if (!user) return;

    setIsBulkFormOpen(false);
    
    const existingUsernames = new Set(accounts.map(acc => acc.username.toLowerCase()));
    
    const accountsToAdd = newAccounts.filter(acc => !existingUsernames.has(acc.username.toLowerCase()));
    
    const duplicateCount = newAccounts.length - accountsToAdd.length;

    if (accountsToAdd.length === 0) {
      if (duplicateCount > 0) {
        showNotification(`No new accounts added. ${duplicateCount} duplicates were found and ignored.`, 'info');
      } else {
        showNotification('No accounts to add.', 'info');
      }
      playSound('close');
      return;
    }
    
    const accountsWithUserId = accountsToAdd.map(acc => ({...acc, user_id: user.id}));
    const { data: newAccountsData, error } = await supabase.from('accounts').insert(accountsWithUserId).select();

    if (error) {
      console.error("Error bulk adding accounts:", error);
      showNotification(`Error: ${error.message}`, 'error');
      playSound('delete');
    } else if (newAccountsData && newAccountsData.length > 0) {
      const historyEntries = newAccountsData.map(acc => ({
        account_id: acc.id,
        user_id: user.id,
        changed_at: acc.created_at,
        action: 'create' as const,
        username: acc.username,
        password: acc.password,
        email: acc.email,
        emailPassword: acc.emailPassword,
        twoFactorCode: acc.twoFactorCode,
      }));
    
      const { error: historyError } = await supabase.from('account_history').insert(historyEntries);
      if (historyError) {
        console.error("Error bulk creating initial history:", historyError);
        showNotification('Accounts added, but failed to save version history.', 'error');
      }

      let successMessage = `Successfully added ${newAccountsData.length} accounts.`;
      if (duplicateCount > 0) {
        successMessage += ` ${duplicateCount} duplicates were ignored.`;
      }
      showNotification(successMessage, 'success');
      playSound('success');
      getAccounts();
    }
  };

  const handleDelete = async (id: string) => {
    if (!user) return;
    const { error } = await supabase.from('accounts').delete().eq('id', id);
    if (error) {
        console.error("Error deleting account:", error);
        showNotification(`Error: ${error.message}`, 'error');
    } else {
        getAccounts();
        setSelectedAccounts(prev => prev.filter(accId => accId !== id));
    }
    setDeleteConfirmation({ isOpen: false, id: null, type: 'single' });
  };
  
  const openDeleteConfirmation = (id: string) => {
    setDeleteConfirmation({ isOpen: true, id: id, type: 'single' });
  };
  
  const openBulkDeleteConfirmation = () => {
    setDeleteConfirmation({ isOpen: true, id: null, type: 'multiple' });
  };

  const executeDeleteSelected = async () => {
    if (selectedAccounts.length === 0 || !user) return;
    
    const { error } = await supabase
      .from('accounts')
      .delete()
      .in('id', selectedAccounts);
  
    if (error) {
      console.error("Error deleting selected accounts:", error);
      showNotification(`Error: ${error.message}`, 'error');
    } else {
      setAccounts(current => current.filter(acc => !selectedAccounts.includes(acc.id)));
      setSelectedAccounts([]);
    }
  
    setDeleteConfirmation({ isOpen: false, id: null, type: 'single' });
  };

  const handleToggleSold = async (id: string) => {
    if (!user) return;

    const accountToUpdate = accounts.find(acc => acc.id === id);
    if (!accountToUpdate) return;

    const newSoldStatus = !accountToUpdate.sold;
    const originalAccounts = [...accounts];

    setAccounts(currentAccounts =>
      currentAccounts.map(acc =>
        acc.id === id ? { ...acc, sold: newSoldStatus } : acc
      )
    );
    playSound(newSoldStatus ? 'sold' : 'success');

    const { error } = await supabase
      .from('accounts')
      .update({ sold: newSoldStatus })
      .eq('id', id);

    if (error) {
      console.error("Error toggling sold status:", error);
      setAccounts(originalAccounts);
      showNotification(`Error: ${error.message}`, 'error');
    }
  };
  
  const handleMarkSelectedSold = async () => {
    if (selectedAccounts.length === 0 || !user) return;
  
    const originalAccounts = [...accounts];
    
    setAccounts(current => current.map(acc => selectedAccounts.includes(acc.id) ? { ...acc, sold: true } : acc));
    playSound('sold');
  
    const { error } = await supabase
      .from('accounts')
      .update({ sold: true })
      .in('id', selectedAccounts);
    
    if (error) {
      console.error("Error marking selected accounts as sold:", error);
      setAccounts(originalAccounts);
      showNotification(`Error: ${error.message}`, 'error');
    }
    
    setSelectedAccounts([]);
  };

  const handleSelectAccount = (id: string) => {
    setSelectedAccounts(prev => {
      const isSelected = prev.includes(id);
      playSound(isSelected ? 'toggleOff' : 'toggleOn');
      if (isSelected) {
        return prev.filter(accId => accId !== id);
      } else {
        return [...prev, id];
      }
    });
  };

  const handleViewHistory = (account: InstagramAccount) => {
    playSound('open');
    setViewingHistoryAccount(account);
    setIsHistoryModalOpen(true);
  };

  const handleRevertAccount = async (accountToRevert: InstagramAccount, historyEntryToRevertTo: AccountHistoryEntry) => {
    if (!user) return;

    const isAlreadyCurrentVersion =
      (historyEntryToRevertTo.username === accountToRevert.username) &&
      ((historyEntryToRevertTo.password || '') === (accountToRevert.password || '')) &&
      ((historyEntryToRevertTo.email || '') === (accountToRevert.email || '')) &&
      ((historyEntryToRevertTo.emailPassword || '') === (accountToRevert.emailPassword || '')) &&
      ((historyEntryToRevertTo.twoFactorCode || '') === (accountToRevert.twoFactorCode || ''));

    if (isAlreadyCurrentVersion) {
        showNotification("This is already the current version of the account.", 'info');
        playSound('close');
        setIsHistoryModalOpen(false);
        setViewingHistoryAccount(null);
        return;
    }
    
    const { error: updateError } = await supabase
      .from('accounts')
      .update({
        username: historyEntryToRevertTo.username || accountToRevert.username,
        password: historyEntryToRevertTo.password,
        email: historyEntryToRevertTo.email,
        emailPassword: historyEntryToRevertTo.emailPassword,
        twoFactorCode: historyEntryToRevertTo.twoFactorCode,
      })
      .eq('id', accountToRevert.id);

    if (updateError) {
      console.error("Error reverting account:", updateError);
      showNotification('Failed to revert account.', 'error');
      return;
    }

    const currentStateSnapshot = {
        username: accountToRevert.username,
        password: accountToRevert.password,
        email: accountToRevert.email,
        emailPassword: accountToRevert.emailPassword,
        twoFactorCode: accountToRevert.twoFactorCode,
    };

    const isSnapshotAlreadyInHistory = accountToRevert.account_history?.some(entry => 
      (entry.username === currentStateSnapshot.username) &&
      ((entry.password || '') === (currentStateSnapshot.password || '')) &&
      ((entry.email || '') === (currentStateSnapshot.email || '')) &&
      ((entry.emailPassword || '') === (currentStateSnapshot.emailPassword || '')) &&
      ((entry.twoFactorCode || '') === (currentStateSnapshot.twoFactorCode || ''))
    );

    if (!isSnapshotAlreadyInHistory) {
        const snapshotOfCurrentStateForDB = {
            account_id: accountToRevert.id,
            user_id: user.id,
            changed_at: new Date().toISOString(),
            action: 'revert' as const,
            ...currentStateSnapshot
        };
        
        const { error: historyError } = await supabase.from('account_history').insert([snapshotOfCurrentStateForDB]);
        if (historyError) {
            console.error("Error saving revert action to history:", historyError);
            showNotification('Account reverted, but failed to save revert action to history.', 'error');
        }
    }
    
    setIsHistoryModalOpen(false);
    setViewingHistoryAccount(null);
    playSound('success');
    showNotification(`Account @${accountToRevert.username} reverted successfully.`);
    getAccounts();
  };

  const handleHistoryDeleteRequest = (accountId: string, ids: string[]) => {
    setHistoryDeleteConfirmation({ isOpen: true, accountId, ids });
  };

  const executeHistoryDeletion = async () => {
    const { accountId, ids } = historyDeleteConfirmation;
    if (!accountId || ids.length === 0) return;

    const { error } = await supabase.from('account_history').delete().in('id', ids);
    
    if (error) {
      console.error("Error deleting history entries:", error);
      showNotification('Failed to delete history entries.', 'error');
    } else {
      showNotification(`Deleted ${ids.length} history entries.`);
      // Optimistically update the viewing account if modal is open
      if (viewingHistoryAccount?.id === accountId) {
        setViewingHistoryAccount(prev => prev ? ({
          ...prev,
          account_history: prev.account_history?.filter(entry => !ids.includes(entry.id))
        }) : null);
      }
      getAccounts(); // Refresh full state from DB
    }

    setHistoryDeleteConfirmation({ isOpen: false, accountId: null, ids: [] });
  };

  const filteredAccounts = useMemo(() => {
    if (!searchQuery.trim()) {
      return accounts;
    }
    return accounts.filter(account => {
      const query = searchQuery.toLowerCase();
      
      const checkMatch = (data: Partial<InstagramAccount & AccountHistoryEntry>) => {
        return (
          (data.username && data.username.toLowerCase().includes(query)) ||
          (data.email && data.email.toLowerCase().includes(query)) ||
          (data.password && data.password.toLowerCase().includes(query)) ||
          (data.emailPassword && data.emailPassword.toLowerCase().includes(query)) ||
          (data.twoFactorCode && data.twoFactorCode.toLowerCase().includes(query)) ||
          (data.followers?.toString().includes(query)) ||
          (data.creationYear?.toString().includes(query)) ||
          (data.tags && data.tags.some(tag => tag.toLowerCase().includes(query)))
        );
      };

      if (checkMatch(account)) {
        return true;
      }

      if (account.account_history) {
        for (const historyEntry of account.account_history) {
          if (checkMatch(historyEntry)) {
            return true;
          }
        }
      }
      
      return false;
    });
  }, [accounts, searchQuery]);

  const soldCount = useMemo(() => accounts.filter(a => a.sold).length, [accounts]);
  const availableCount = accounts.length - soldCount;

  const toggleMute = () => {
    const newMuteState = !isMuted;
    setIsMuted(newMuteState);
    try {
      localStorage.setItem('insta-note-bot-muted', String(newMuteState));
      playSound(newMuteState ? 'toggleOff' : 'toggleOn');
    } catch {}
  };

  const handleExportCopyAndClose = async (markAsSold: boolean) => {
    if (markAsSold && selectedAccounts.length > 0) {
      await handleMarkSelectedSold();
    }
    setIsExportModalOpen(false);
  };
  

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-gray-900 text-white">Loading...</div>;
  }

  if (!user) {
    return <Auth onAuthSuccess={() => {}} />;
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white font-sans p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <header className="flex flex-col sm:flex-row justify-between items-center mb-8 gap-4">
          <h1 className="text-3xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-600">
            Insta Note Bot
          </h1>
          <div className="flex items-center space-x-2">
            <button onClick={toggleMute} className="p-2 rounded-full bg-gray-800 hover:bg-gray-700 transition-colors">
              {isMuted ? <MuteIcon /> : <UnmuteIcon />}
            </button>
            <button onClick={handleLogout} className="px-4 py-2 text-sm rounded-md bg-red-600 hover:bg-red-700 text-white font-semibold transition-colors">
              Logout
            </button>
          </div>
        </header>

        <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-xl p-4 mb-6 flex flex-col md:flex-row items-center gap-4">
            <div className="flex-grow w-full relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <SearchIcon />
                </div>
                <input
                    type="text"
                    placeholder="Search by username, email, tags, etc..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-gray-700 border border-gray-600 rounded-md pl-10 pr-28 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 transition"
                />
                <div className="absolute inset-y-0 right-0 pr-3 flex items-center space-x-2">
                  {searchQuery && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          playSound('close');
                        }}
                        className="text-gray-500 hover:text-white transition-colors p-1 rounded-full focus:outline-none focus:bg-gray-700"
                        aria-label="Clear search"
                      >
                        <CloseIcon className="h-4 w-4" />
                      </button>
                      <span 
                        key={filteredAccounts.length}
                        className="text-sm text-gray-400 pointer-events-none animate-pop-in"
                      >
                        {filteredAccounts.length} found
                      </span>
                    </>
                  )}
                </div>
            </div>
            <div className="flex items-center justify-end w-full md:w-auto space-x-2">
               <button 
                  onClick={() => { playSound('open'); setIsBulkFormOpen(true); }} 
                  className="flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-md bg-blue-600 hover:bg-blue-700 text-white font-semibold transition-colors"
                >
                  <ClipboardListIcon className="h-4 w-4" />
                  <span>Bulk Add</span>
              </button>
              <button 
                  onClick={() => openForm()} 
                  className="flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-md bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-semibold transition-all transform hover:scale-105"
              >
                  <PlusIcon className="h-4 w-4" />
                  <span>Add Account</span>
              </button>
            </div>
        </div>
        
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-x-6 gap-y-2 flex-wrap">
              <div className="text-sm">
                  <span className="font-bold text-gray-200">{accounts.length}</span>
                  <span className="text-gray-400"> Total</span>
              </div>
              <div className="text-sm">
                  <span className="font-bold text-green-400">{availableCount}</span>
                  <span className="text-gray-400"> Available</span>
              </div>
              <div className="text-sm">
                  <span className="font-bold text-red-400">{soldCount}</span>
                  <span className="text-gray-400"> Sold</span>
              </div>
               <div className="text-sm">
                  <span className="font-bold text-blue-400">{selectedAccounts.length}</span>
                  <span className="text-gray-400"> Selected</span>
              </div>
            </div>
            {selectedAccounts.length > 0 && (
                <div className="flex items-center flex-wrap gap-2">
                    <button onClick={() => { playSound('open'); setIsExportModalOpen(true); }} className="flex items-center gap-2 px-3 py-1.5 text-sm rounded-md bg-teal-600 hover:bg-teal-700 text-white font-semibold transition-colors">
                        <UploadIcon />
                        Export Selected
                    </button>
                    <button onClick={handleMarkSelectedSold} className="flex items-center gap-2 px-3 py-1.5 text-sm rounded-md bg-green-600 hover:bg-green-700 text-white font-semibold transition-colors">
                        <SoldIcon className="h-4 w-4" />
                        Mark as Sold
                    </button>
                    <button onClick={openBulkDeleteConfirmation} className="flex items-center gap-2 px-3 py-1.5 text-sm rounded-md bg-red-600 hover:bg-red-700 text-white font-semibold transition-colors">
                        <TrashIcon className="h-4 w-4" />
                        Delete Selected
                    </button>
                </div>
            )}
        </div>

        <AccountList
          accounts={filteredAccounts}
          onEdit={openForm}
          onDelete={openDeleteConfirmation}
          onToggleSold={handleToggleSold}
          onSelect={handleSelectAccount}
          onViewHistory={handleViewHistory}
          selectedAccounts={selectedAccounts}
        />

        <footer className="text-center py-8">
          <p className="text-gray-500 text-sm">Made by DAHOX</p>
        </footer>
      </div>

      {isFormOpen && <AccountForm onSubmit={handleFormSubmit} onClose={closeForm} initialData={editingAccount} />}
      {isBulkFormOpen && <BulkAddForm onSubmit={handleBulkFormSubmit} onClose={() => { playSound('close'); setIsBulkFormOpen(false); }} />}
      {isExportModalOpen && <ExportModal 
        accounts={accounts.filter(acc => selectedAccounts.includes(acc.id))} 
        onClose={() => { playSound('close'); setIsExportModalOpen(false); }}
        onCopyAndClose={handleExportCopyAndClose}
      />}
      {isHistoryModalOpen && viewingHistoryAccount && (
        <HistoryModal
          account={viewingHistoryAccount}
          onClose={() => {
            playSound('close');
            setIsHistoryModalOpen(false);
            setViewingHistoryAccount(null);
          }}
          onRevert={(historyEntry) => handleRevertAccount(viewingHistoryAccount, historyEntry)}
          onDeleteRequest={(ids) => handleHistoryDeleteRequest(viewingHistoryAccount.id, ids)}
        />
      )}
      <ConfirmationModal
        isOpen={deleteConfirmation.isOpen}
        onClose={() => setDeleteConfirmation({ isOpen: false, id: null, type: 'single' })}
        onConfirm={() => {
          if (deleteConfirmation.type === 'multiple') {
            executeDeleteSelected();
          } else if (deleteConfirmation.id) {
            handleDelete(deleteConfirmation.id);
          }
        }}
        title={deleteConfirmation.type === 'multiple' ? `Delete ${selectedAccounts.length} Accounts` : "Delete Account"}
        message={deleteConfirmation.type === 'multiple' ? `Are you sure you want to permanently delete these ${selectedAccounts.length} accounts? This action cannot be undone.` : "Are you sure you want to permanently delete this account? This action cannot be undone."}
        confirmText={deleteConfirmation.type === 'multiple' ? 'Delete All' : 'Confirm Delete'}
      />
      
      <ConfirmationModal
        isOpen={historyDeleteConfirmation.isOpen}
        onClose={() => setHistoryDeleteConfirmation({ isOpen: false, accountId: null, ids: [] })}
        onConfirm={executeHistoryDeletion}
        title={`Delete ${historyDeleteConfirmation.ids.length} History Entries`}
        message={`Are you sure you want to permanently delete these ${historyDeleteConfirmation.ids.length} history entries? This action cannot be undone.`}
        confirmText={`Delete ${historyDeleteConfirmation.ids.length} ${historyDeleteConfirmation.ids.length === 1 ? 'Entry' : 'Entries'}`}
      />

      {notification && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-gray-800 border border-gray-700 text-white px-6 py-3 rounded-lg shadow-lg flex items-center space-x-3 z-50 animate-fade-in-up">
            {notification.type === 'success' && <CheckCircleIcon className="h-5 w-5 text-green-400" />}
            {notification.type === 'error' && <AlertIcon className="h-5 w-5 text-red-400" />}
            {notification.type === 'info' && <AlertIcon className="h-5 w-5 text-blue-400" />}
            <span>{notification.message}</span>
            <button onClick={() => setNotification(null)} className="text-gray-500 hover:text-white">
                <CloseIcon className="h-4 w-4"/>
            </button>
        </div>
      )}

      <ScrollControls />
    </div>
  );
};

export default App;
