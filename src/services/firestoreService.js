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

/** Chế độ thao tác KDS (SRS V1.1.1) */
export const KDS_TOUCH_MODE = {
  ONE_TAP: 'ONE_TAP',
  TWO_TAP: 'TWO_TAP',
};

/** Luồng chuyển trạng thái hợp lệ mặc định (TWO_TAP) */
export const ORDER_STATUS_FLOW = {
  [ORDER_STATUS.PENDING]: [ORDER_STATUS.CONFIRMED, ORDER_STATUS.CANCELLED],
  [ORDER_STATUS.CONFIRMED]: [ORDER_STATUS.PREPARING, ORDER_STATUS.CANCELLED],
  [ORDER_STATUS.PREPARING]: [ORDER_STATUS.READY, ORDER_STATUS.CANCELLED],
  [ORDER_STATUS.READY]: [ORDER_STATUS.SERVED, ORDER_STATUS.CANCELLED],
  [ORDER_STATUS.SERVED]: [ORDER_STATUS.PAID],
  [ORDER_STATUS.PAID]: [],
  [ORDER_STATUS.CANCELLED]: [],
};

/**
 * Kiểm tra chuyển trạng thái món hợp lệ theo BR-03 (SRS V1.1.1):
 * - Hỗ trợ chế độ KDS 1 chạm (ONE_TAP: CONFIRMED -> READY)
 * - Hỗ trợ ngoại lệ hoàn tác mục Vừa xong (READY -> PREPARING hoặc CONFIRMED khi ONE_TAP, trước khi SERVED)
 */
export function canTransitionOrderStatus(
  currentStatus,
  nextStatus,
  { touchMode = KDS_TOUCH_MODE.TWO_TAP, allowUndo = false } = {}
) {
  const allowed = ORDER_STATUS_FLOW[currentStatus] || [];
  if (allowed.includes(nextStatus)) return true;

  // Chế độ KDS 1 chạm: đi thẳng CONFIRMED -> READY
  if (
    touchMode === KDS_TOUCH_MODE.ONE_TAP &&
    currentStatus === ORDER_STATUS.CONFIRMED &&
    nextStatus === ORDER_STATUS.READY
  ) {
    return true;
  }

  // Ngoại lệ hoàn tác duy nhất (BR-03): mục Vừa xong kéo READY ngược về trước khi SERVED
  if (allowUndo && currentStatus === ORDER_STATUS.READY) {
    if (touchMode === KDS_TOUCH_MODE.ONE_TAP && nextStatus === ORDER_STATUS.CONFIRMED) {
      return true;
    }
    if (nextStatus === ORDER_STATUS.PREPARING) {
      return true;
    }
  }

  return false;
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
