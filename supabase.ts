import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://xxgmyfjdxkduoifiyumh.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inh4Z215ZmpkeGtkdW9pZml5dW1oIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjA4MzQzMzEsImV4cCI6MjA3NjQxMDMzMX0.qFksjuSoK5K9gSSaQlpmm6K12Um0DpTHHE6d76fLE3g';

const getStorage = (): Storage => {
    try {
        const storageType = localStorage.getItem('auth-storage-type');
        if (storageType === 'session') {
            return sessionStorage;
        }
    } catch (e) {
        // localStorage might be unavailable, default to in-memory
    }
    // Default to localStorage
    return localStorage;
}

export const setAuthStorageType = (remember: boolean) => {
    try {
        const type = remember ? 'local' : 'session';
        localStorage.setItem('auth-storage-type', type);
    } catch (e) {
        // ignore if localStorage is unavailable
    }
};

const adaptiveStorage: Storage = {
  getItem: (key: string): string | null => {
    try {
        return getStorage().getItem(key);
    } catch (e) {
        return null;
    }
  },
  setItem: (key: string, value: string): void => {
    try {
        getStorage().setItem(key, value);
    } catch (e) {
        // ignore
    }
  },
  removeItem: (key: string): void => {
    try {
        // When the session is removed (sign out), reset the storage preference to default.
        if (key.includes('auth-token')) {
            localStorage.setItem('auth-storage-type', 'local');
        }
        getStorage().removeItem(key);
    } catch (e) {
        // ignore
    }
  },
  // Fix: Add missing properties to fully implement the Storage interface.
  get length(): number {
    try {
      return getStorage().length;
    } catch (e) {
      return 0;
    }
  },
  clear(): void {
    try {
      getStorage().clear();
    } catch (e) {
      // ignore
    }
  },
  key(index: number): string | null {
    try {
      return getStorage().key(index);
    } catch (e) {
      return null;
    }
  },
};


export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
        storage: adaptiveStorage,
        autoRefreshToken: true,
        persistSession: true,
    }
});