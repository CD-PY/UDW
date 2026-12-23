import { initializeApp, getApps } from 'firebase/app';
import { createUserWithEmailAndPassword, getAuth, signOut } from 'firebase/auth';
import {
  collection,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../config/firebase';
import { normalizeRole, toFirestoreRole } from '../store/authStore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

function getSecondaryAuth() {
  const existing = getApps().find((a) => a.name === 'Secondary');
  const secondaryApp = existing || initializeApp(firebaseConfig, 'Secondary');
  return getAuth(secondaryApp);
}

/**
 * Lắng nghe danh sách nhân viên thời gian thực từ Firestore `users`
 */
export function subscribeUsers(callback, onError) {
  if (!isFirebaseConfigured || !db) return () => {};
  return onSnapshot(
    collection(db, 'users'),
    (snapshot) => {
      const list = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          uid: d.id,
          name: data.displayName || data.name || data.email || 'Nhân viên',
          email: data.email || '',
          role: normalizeRole(data.role) || 'staff',
          active: data.isActive !== false,
          isActive: data.isActive !== false,
          permissions: Array.isArray(data.permissions) ? data.permissions : [],
          createdAt: data.createdAt || null,
        };
      });
      callback(list);
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

/**
 * Tạo tài khoản nhân viên mới bằng secondary Firebase App
 * để không làm đăng xuất phiên Admin hiện tại (FR-02.3, R-13)
 */
export async function createStaffAccount({ name, email, password, role, permissions = [] }) {
  if (!isFirebaseConfigured || !db) {
    return {
      success: false,
      mock: true,
      message: 'Firebase chưa được cấu hình (.env).',
    };
  }

  const secondaryAuth = getSecondaryAuth();
  try {
    const cred = await createUserWithEmailAndPassword(secondaryAuth, email.trim(), password);
    const uid = cred.user.uid;
    await setDoc(doc(db, 'users', uid), {
      uid,
      email: email.trim(),
      displayName: name.trim(),
      role: toFirestoreRole(role),
      isActive: true,
      permissions,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { success: true, uid };
  } finally {
    try {
      await signOut(secondaryAuth);
    } catch {
      // Bỏ qua lỗi signOut trên secondary app
    }
  }
}

export async function updateUserRole(uid, role, permissions = null) {
  if (!isFirebaseConfigured || !db) return;
  const payload = {
    role: toFirestoreRole(role),
    updatedAt: serverTimestamp(),
  };
  if (Array.isArray(permissions)) {
    payload.permissions = permissions;
  }
  await updateDoc(doc(db, 'users', uid), payload);
}

export async function updateUserPermissions(uid, permissions) {
  if (!isFirebaseConfigured || !db) return;
  await updateDoc(doc(db, 'users', uid), {
    permissions,
    updatedAt: serverTimestamp(),
  });
}

export async function setUserActive(uid, isActive) {
  if (!isFirebaseConfigured || !db) return;
  await updateDoc(doc(db, 'users', uid), {
    isActive: Boolean(isActive),
    updatedAt: serverTimestamp(),
  });
}

