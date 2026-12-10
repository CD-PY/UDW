import { create } from 'zustand';
import { MOCK_USERS } from '../data/mockData';

const STORAGE_KEY = 'udw_auth_user';

const getInitialUser = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const useAuthStore = create((set) => ({
  user: getInitialUser(),
  isAuthenticated: Boolean(getInitialUser()),

  login: (username, password) => {
    const found = MOCK_USERS.find(
      (u) => u.username === username.trim() && u.password === password
    );
    if (!found) {
      return { success: false, message: 'Sai tài khoản hoặc mật khẩu' };
    }
    const { password: _, ...safeUser } = found;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(safeUser));
    set({ user: safeUser, isAuthenticated: true });
    return { success: true, user: safeUser };
  },

  logout: () => {
    localStorage.removeItem(STORAGE_KEY);
    set({ user: null, isAuthenticated: false });
  },
}));

