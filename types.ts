export interface AccountHistoryEntry {
  id: string;
  account_id: string;
  user_id: string;
  changed_at: string;
  action: 'edit' | 'revert' | 'create';
  username?: string;
  password?: string;
  email?: string;
  emailPassword?: string;
  twoFactorCode?: string;
}

export interface InstagramAccount {
  id: string;
  username: string;
  password?: string;
  email?: string;
  emailPassword?: string;
  twoFactorCode?: string;
  followers: number;
  creationYear: number;
  sold?: boolean;
  tags?: string[];
  created_at?: string;
  account_history?: AccountHistoryEntry[];
}