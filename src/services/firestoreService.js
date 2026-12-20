import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../config/firebase';

/** 6 collection chuẩn của dự án */
export const COLLECTIONS = {
  TABLES: 'tables',
  SESSIONS: 'sessions',
  ORDERS: 'orders',
  MENU_ITEMS: 'menu_items',
  USERS: 'users',
  STORE_CONFIG: 'store_config',
};

/** Vòng đời chuẩn của món / đơn hàng */
export const ORDER_STATUS = {
  PENDING: 'PENDING',       // Khách vừa gửi đơn, chờ Thu ngân duyệt
  CONFIRMED: 'CONFIRMED',   // Thu ngân đã duyệt, chuyển xuống Bếp
  PREPARING: 'PREPARING',   // Bếp đang chế biến
  READY: 'READY',           // Bếp đã làm xong, chờ phục vụ
  SERVED: 'SERVED',         // Đã mang ra bàn cho khách
  PAID: 'PAID',             // Đã thanh toán hoàn tất
  CANCELLED: 'CANCELLED',   // Đã hủy
};

/** Luồng chuyển trạng thái hợp lệ */
export const ORDER_STATUS_FLOW = {
  [ORDER_STATUS.PENDING]: [ORDER_STATUS.CONFIRMED, ORDER_STATUS.CANCELLED],
  [ORDER_STATUS.CONFIRMED]: [ORDER_STATUS.PREPARING, ORDER_STATUS.CANCELLED],
  [ORDER_STATUS.PREPARING]: [ORDER_STATUS.READY, ORDER_STATUS.CANCELLED],
  [ORDER_STATUS.READY]: [ORDER_STATUS.SERVED],
  [ORDER_STATUS.SERVED]: [ORDER_STATUS.PAID],
  [ORDER_STATUS.PAID]: [],
  [ORDER_STATUS.CANCELLED]: [],
};

export function canTransitionOrderStatus(currentStatus, nextStatus) {
  const allowed = ORDER_STATUS_FLOW[currentStatus] || [];
  return allowed.includes(nextStatus);
}

export function subscribeCollection(collectionName, callback, sortField = null) {
  if (!isFirebaseConfigured || !db) return () => {};
  const colRef = collection(db, collectionName);
  const q = sortField ? query(colRef, orderBy(sortField, 'asc')) : colRef;
  return onSnapshot(q, (snapshot) => {
    const items = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    callback(items);
  });
}

export async function fetchCollection(collectionName) {
  if (!isFirebaseConfigured || !db) return [];
  const snapshot = await getDocs(collection(db, collectionName));
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function createDocument(collectionName, data) {
  if (!isFirebaseConfigured || !db) return null;
  const docRef = await addDoc(collection(db, collectionName), {
    ...data,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return docRef.id;
}

export async function updateDocument(collectionName, docId, data) {
  if (!isFirebaseConfigured || !db) return;
  await updateDoc(doc(db, collectionName, docId), {
    ...data,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteDocument(collectionName, docId) {
  if (!isFirebaseConfigured || !db) return;
  await deleteDoc(doc(db, collectionName, docId));
}
