import {
  doc,
  getDoc,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  updateDoc,
  arrayUnion,
  collection,
  query,
  where,
  orderBy,
} from 'firebase/firestore';
import { signInAnonymously } from 'firebase/auth';
import { auth, db, isFirebaseConfigured } from '../config/firebase';
import { COLLECTIONS } from './firestoreService';

export const SESSION_STATUS = {
  OPEN: 'OPEN',
  CLOSED: 'CLOSED',
};

export const TABLE_STATUS_V1 = {
  AVAILABLE: 'AVAILABLE',
  OCCUPIED: 'OCCUPIED',
  ASSISTANCE: 'ASSISTANCE',
  PAYMENT_REQUESTED: 'PAYMENT_REQUESTED',
};

export const SERVICE_REQUEST = {
  CALL_STAFF: 'CALL_STAFF',
  REQUEST_PAYMENT: 'REQUEST_PAYMENT',
};

const LOCAL_UID_KEY = 'udw_guest_uid';

export function getLocalGuestUid() {
  try {
    let uid = sessionStorage.getItem(LOCAL_UID_KEY);
    if (!uid) {
      uid = `guest-${Math.random().toString(36).slice(2, 10)}`;
      sessionStorage.setItem(LOCAL_UID_KEY, uid);
    }
    return uid;
  } catch {
    return `guest-${Date.now()}`;
  }
}

export async function ensureAnonymousAuth() {
  if (!isFirebaseConfigured || !auth) {
    return getLocalGuestUid();
  }
  if (auth.currentUser?.uid) {
    return auth.currentUser.uid;
  }
  const cred = await signInAnonymously(auth);
  return cred.user.uid;
}

export function generateTableToken(tableId) {
  const rand = Math.random().toString(36).slice(2, 10).toUpperCase();
  return `TKN-${String(tableId).toUpperCase()}-${rand}`;
}

export function computeTableStatus(activeSessionId, pendingRequests = []) {
  if (!activeSessionId) return TABLE_STATUS_V1.AVAILABLE;
  if (pendingRequests.includes(SERVICE_REQUEST.REQUEST_PAYMENT)) {
    return TABLE_STATUS_V1.PAYMENT_REQUESTED;
  }
  if (pendingRequests.includes(SERVICE_REQUEST.CALL_STAFF)) {
    return TABLE_STATUS_V1.ASSISTANCE;
  }
  return TABLE_STATUS_V1.OCCUPIED;
}

/**
 * Mở phiên bàn mới hoặc tham gia phiên đang mở trên Firestore (runTransaction).
 * Hỗ trợ tự động điều hướng khi bàn đã gộp (mergedIntoTableId).
 */
export async function openOrJoinFirestoreSession(tableId, token) {
  if (!isFirebaseConfigured || !db) {
    return { mode: 'mock' };
  }

  const uid = await ensureAnonymousAuth();
  const tableRef = doc(db, COLLECTIONS.TABLES, String(tableId));

  const result = await runTransaction(db, async (tx) => {
    const tableSnap = await tx.get(tableRef);
    if (!tableSnap.exists()) {
      return { ok: false, errorCode: 'TABLE_NOT_FOUND', message: 'Không tìm thấy bàn này trong hệ thống.' };
    }

    const tableData = { id: tableSnap.id, ...tableSnap.data() };

    if (tableData.mergedIntoTableId) {
      const targetRef = doc(db, COLLECTIONS.TABLES, String(tableData.mergedIntoTableId));
      const targetSnap = await tx.get(targetRef);
      if (targetSnap.exists()) {
        const targetData = { id: targetSnap.id, ...targetSnap.data() };
        return {
          ok: true,
          redirected: true,
          targetTableId: targetData.id,
          targetToken: targetData.currentToken || '',
        };
      }
    }

    if (tableData.currentToken && token && token !== tableData.currentToken) {
      return {
        ok: false,
        errorCode: 'INVALID_TOKEN',
        message: 'Mã QR không hợp lệ hoặc phiên cũ đã kết thúc. Vui lòng quét lại mã QR mới tại bàn hoặc gọi nhân viên.',
      };
    }

    if (tableData.activeSessionId) {
      const sessionRef = doc(db, COLLECTIONS.SESSIONS, tableData.activeSessionId);
      const sessionSnap = await tx.get(sessionRef);
      if (sessionSnap.exists()) {
        const sessionData = { id: sessionSnap.id, ...sessionSnap.data() };
        if (sessionData.status === SESSION_STATUS.CLOSED) {
          return {
            ok: false,
            errorCode: 'SESSION_CLOSED',
            session: sessionData,
            table: tableData,
            message: 'Phiên bàn này đã thanh toán và đóng.',
          };
        }
        const guestUids = Array.isArray(sessionData.guestUids) ? sessionData.guestUids : [];
        if (!guestUids.includes(uid)) {
          tx.update(sessionRef, {
            guestUids: arrayUnion(uid),
            lastActivityAt: serverTimestamp(),
          });
        }
        return {
          ok: true,
          uid,
          table: tableData,
          session: { ...sessionData, guestUids: guestUids.includes(uid) ? guestUids : [...guestUids, uid] },
        };
      }
    }

    const newSessionRef = doc(collection(db, COLLECTIONS.SESSIONS));
    const newSession = {
      id: newSessionRef.id,
      tableId: String(tableId),
      tableName: tableData.name || `Bàn ${tableId}`,
      token: tableData.currentToken || token || '',
      status: SESSION_STATUS.OPEN,
      guestUids: [uid],
      isFirstOrderConfirmed: false,
      batchCounter: 0,
      subtotal: 0,
      discountAmount: 0,
      totalAmount: 0,
      voucherCode: null,
      paymentMethod: null,
      payments: [],
      closedByUid: null,
      openedAt: serverTimestamp(),
      closedAt: null,
      lastActivityAt: serverTimestamp(),
    };

    tx.set(newSessionRef, newSession);
    tx.update(tableRef, {
      status: TABLE_STATUS_V1.OCCUPIED,
      activeSessionId: newSessionRef.id,
      pendingRequests: [],
      updatedAt: serverTimestamp(),
    });

    return {
      ok: true,
      uid,
      table: { ...tableData, status: TABLE_STATUS_V1.OCCUPIED, activeSessionId: newSessionRef.id },
      session: newSession,
    };
  });

  return { mode: 'firestore', ...result };
}

export async function sendFirestoreServiceRequest(tableId, requestType, cooldownSeconds = 60) {
  if (!isFirebaseConfigured || !db) return { ok: true, mode: 'mock' };

  const tableRef = doc(db, COLLECTIONS.TABLES, String(tableId));
  const snap = await getDoc(tableRef);
  if (!snap.exists()) {
    return { ok: false, message: 'Không tìm thấy bàn.' };
  }

  const data = snap.data();
  const tsField =
    requestType === SERVICE_REQUEST.CALL_STAFF ? 'lastCallStaffAt' : 'lastPaymentRequestAt';
  const prevTs = data[tsField];
  if (prevTs?.toMillis) {
    const elapsedSec = Math.floor((Date.now() - prevTs.toMillis()) / 1000);
    if (elapsedSec < cooldownSeconds) {
      return {
        ok: false,
        remainingSeconds: cooldownSeconds - elapsedSec,
        message: `Vui lòng chờ ${cooldownSeconds - elapsedSec} giây trước khi gửi lại.`,
      };
    }
  }

  const pending = Array.isArray(data.pendingRequests) ? data.pendingRequests : [];
  const nextPending = pending.includes(requestType) ? pending : [...pending, requestType];
  const nextStatus = computeTableStatus(data.activeSessionId, nextPending);

  await updateDoc(tableRef, {
    pendingRequests: nextPending,
    status: nextStatus,
    [tsField]: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return { ok: true, mode: 'firestore' };
}

export function subscribeTableDoc(tableId, callback) {
  if (!isFirebaseConfigured || !db || !tableId) return () => {};
  return onSnapshot(doc(db, COLLECTIONS.TABLES, String(tableId)), (snap) => {
    if (snap.exists()) callback({ id: snap.id, ...snap.data() });
  });
}

export function subscribeSessionDoc(sessionId, callback) {
  if (!isFirebaseConfigured || !db || !sessionId) return () => {};
  return onSnapshot(doc(db, COLLECTIONS.SESSIONS, String(sessionId)), (snap) => {
    if (snap.exists()) callback({ id: snap.id, ...snap.data() });
  });
}

export function subscribeSessionOrders(sessionId, callback) {
  if (!isFirebaseConfigured || !db || !sessionId) return () => {};
  const q = query(
    collection(db, COLLECTIONS.ORDERS),
    where('sessionId', '==', String(sessionId)),
    orderBy('batchNumber', 'asc')
  );
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  });
}
