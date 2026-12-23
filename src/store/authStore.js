import { create } from 'zustand';
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from '../config/firebase';
import { MOCK_USERS, ROLES } from '../data/mockData';

const STORAGE_KEY = 'udw_auth_user';

/** Chuẩn hóa role từ Firestore (UPPER_SNAKE) hoặc mock về hằng ROLES */
export function normalizeRole(role) {
  const val = String(role || '').toLowerCase();
  if (val === 'admin') return ROLES.ADMIN;
  if (val === 'staff') return ROLES.STAFF;
  if (val === 'kitchen') return ROLES.KITCHEN;
  if (val === 'cashier') return ROLES.CASHIER;
  return null;
}

/** Chuyển role nội bộ sang mã UPPER_SNAKE chuẩn SRS V1.1 khi ghi Firestore */
export function toFirestoreRole(role) {
  const normalized = normalizeRole(role);
  return normalized ? normalized.toUpperCase() : 'STAFF';
}

/** Route mặc định theo vai trò */
export function getHomeRouteByRole(role) {
  const normalized = normalizeRole(role);
  if (normalized === ROLES.KITCHEN) return '/kitchen';
  if (normalized === ROLES.STAFF) return '/staff';
  if (normalized === ROLES.CASHIER) return '/cashier';
  if (normalized === ROLES.ADMIN) return '/admin';
  return '/order/1';
}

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
  loading: isFirebaseConfigured,

  initAuth: () => {
    if (!isFirebaseConfigured || !auth || !db) {
      set({ loading: false });
      return () => {};
    }

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      // Bỏ qua tài khoản ẩn danh của khách quét QR
      if (!fbUser || fbUser.isAnonymous) {
        localStorage.removeItem(STORAGE_KEY);
        set({ user: null, isAuthenticated: false, loading: false });
        return;
      }

      try {
        const snap = await getDoc(doc(db, 'users', fbUser.uid));
        if (!snap.exists()) {
          await signOut(auth);
          localStorage.removeItem(STORAGE_KEY);
          set({ user: null, isAuthenticated: false, loading: false });
          return;
        }
        const data = snap.data();
        const isActive = data.isActive !== false;
        const role = normalizeRole(data.role);

        if (!isActive || !role) {
          await signOut(auth);
          localStorage.removeItem(STORAGE_KEY);
          set({ user: null, isAuthenticated: false, loading: false });
          return;
        }

        const profile = {
          id: fbUser.uid,
          uid: fbUser.uid,
          email: data.email || fbUser.email || '',
          name: data.displayName || data.name || fbUser.email || 'Nhân viên',
          role,
          isActive: true,
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
        set({ user: profile, isAuthenticated: true, loading: false });
      } catch {
        set({ loading: false });
      }
    });

    return unsubscribe;
  },

  login: async (identifier, password) => {
    const cleanId = identifier.trim();
    if (!cleanId || !password) {
      return { success: false, message: 'Vui lòng nhập đầy đủ tài khoản và mật khẩu' };
    }

    // Chế độ Firebase thật
    if (isFirebaseConfigured && auth && db) {
      try {
        const cred = await signInWithEmailAndPassword(auth, cleanId, password);
        const snap = await getDoc(doc(db, 'users', cred.user.uid));
        if (!snap.exists()) {
          await signOut(auth);
          return { success: false, message: 'Tài khoản chưa được cấp hồ sơ nhân viên' };
        }
        const data = snap.data();
        if (data.isActive === false) {
          await signOut(auth);
          return { success: false, message: 'Tài khoản đã bị khóa bởi quản trị viên' };
        }
        const role = normalizeRole(data.role);
        if (!role) {
          await signOut(auth);
          return { success: false, message: 'Vai trò tài khoản không hợp lệ' };
        }
        const safeUser = {
          id: cred.user.uid,
          uid: cred.user.uid,
          email: data.email || cred.user.email || cleanId,
          name: data.displayName || data.name || cleanId,
          role,
          isActive: true,
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(safeUser));
        set({ user: safeUser, isAuthenticated: true, loading: false });
        return { success: true, user: safeUser };
      } catch (err) {
        if (err.code === 'auth/invalid-credential' || err.code === 'auth/wrong-password' || err.code === 'auth/user-not-found') {
          return { success: false, message: 'Sai email hoặc mật khẩu' };
        }
        if (err.code === 'auth/invalid-email') {
          return { success: false, message: 'Email không đúng định dạng' };
        }
        return { success: false, message: 'Không thể đăng nhập. Vui lòng thử lại.' };
      }
    }

    // Chế độ Mock fallback (khi chưa cấu hình .env Firebase)
    const found = MOCK_USERS.find(
      (u) =>
        (u.username.toLowerCase() === cleanId.toLowerCase() ||
          u.email?.toLowerCase() === cleanId.toLowerCase()) &&
        u.password === password
    );
    if (!found) {
      return { success: false, message: 'Sai tài khoản hoặc mật khẩu' };
    }
    if (found.isActive === false) {
      return { success: false, message: 'Tài khoản đã bị khóa bởi quản trị viên' };
    }
    const { password: _pw, ...safeUser } = found;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(safeUser));
    set({ user: safeUser, isAuthenticated: true, loading: false });
    return { success: true, user: safeUser };
  },

  logout: async () => {
    if (isFirebaseConfigured && auth) {
      try {
        await signOut(auth);
      } catch {
        // Bỏ qua lỗi signOut để vẫn xóa phiên local
      }
    }
    localStorage.removeItem(STORAGE_KEY);
    set({ user: null, isAuthenticated: false, loading: false });
  },
}));
