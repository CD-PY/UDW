import {
  collection,
  doc,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../config/firebase';
import {
  COLLECTIONS,
  KDS_TOUCH_MODE,
  ORDER_STATUS,
  canTransitionOrderStatus,
} from './firestoreService';
import {
  SESSION_STATUS,
  TABLE_STATUS_V1,
  computeTableStatus,
  generateTableToken,
} from './sessionService';

const ACTIVE_STATUS_SET = new Set([
  ORDER_STATUS.PENDING,
  ORDER_STATUS.CONFIRMED,
  ORDER_STATUS.PREPARING,
  ORDER_STATUS.READY,
]);

export function createItemKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `itm-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function extractActiveStatuses(items = []) {
  const set = new Set();
  for (const item of items) {
    if (ACTIVE_STATUS_SET.has(item.status)) {
      set.add(item.status);
    }
  }
  return Array.from(set);
}

export function computeOrderTotal(items = []) {
  return items.reduce((sum, item) => {
    if (item.status === ORDER_STATUS.CANCELLED) return sum;
    const unit = Number(item.unitPrice ?? item.price ?? 0);
    const qty = Number(item.qty ?? item.quantity ?? 1);
    return sum + unit * qty;
  }, 0);
}

/**
 * Ghi đợt gọi món mới vào Firestore bằng runTransaction:
 * - Kiểm tra session.status === 'OPEN'
 * - Kiểm tra lại menu_items.isAvailable === true (chặn nếu vừa hết hàng)
 * - Tăng batchCounter nguyên tử
 * - Gán status PENDING (nếu chưa duyệt đơn đầu phiên) hoặc CONFIRMED
 */
export async function createFirestoreOrderBatch({
  sessionId,
  tableId,
  tableName,
  items,
  createdByUid,
}) {
  if (!isFirebaseConfigured || !db) {
    return { mode: 'mock' };
  }

  const sessionRef = doc(db, COLLECTIONS.SESSIONS, String(sessionId));

  const result = await runTransaction(db, async (tx) => {
    const sessionSnap = await tx.get(sessionRef);
    if (!sessionSnap.exists()) {
      throw new Error('Phiên bàn không tồn tại.');
    }
    const sessionData = sessionSnap.data();
    if (sessionData.status !== SESSION_STATUS.OPEN) {
      throw new Error('Phiên bàn đã đóng, không thể gọi thêm món.');
    }

    // Xác minh tình trạng còn hàng trên menu_items
    for (const item of items) {
      const menuRef = doc(db, COLLECTIONS.MENU_ITEMS, String(item.menuItemId));
      const menuSnap = await tx.get(menuRef);
      if (menuSnap.exists()) {
        const menuData = menuSnap.data();
        const isAvailable = menuData.isAvailable ?? menuData.available ?? true;
        if (!isAvailable) {
          const err = new Error(`Món "${item.name}" vừa hết hàng, không thể đặt.`);
          err.code = 'ITEM_OUT_OF_STOCK';
          err.menuItemId = item.menuItemId;
          throw err;
        }
      }
    }

    const nextBatchNumber = Number(sessionData.batchCounter || 0) + 1;
    const initialStatus = sessionData.isFirstOrderConfirmed
      ? ORDER_STATUS.CONFIRMED
      : ORDER_STATUS.PENDING;

    const normalizedItems = items.map((item) => ({
      itemKey: item.itemKey || createItemKey(),
      menuItemId: String(item.menuItemId),
      name: item.name,
      unitPrice: Number(item.unitPrice),
      size: item.size || null,
      sugar: item.sugar || null,
      ice: item.ice || null,
      toppings: Array.isArray(item.toppings) ? item.toppings : [],
      note: (item.note || '').trim(),
      qty: Number(item.qty || 1),
      status: initialStatus,
      cancelReason: null,
    }));

    const batchTotal = computeOrderTotal(normalizedItems);
    const nextSubtotal = Number(sessionData.subtotal || 0) + batchTotal;
    const discountAmount = Number(sessionData.discountAmount || 0);
    const nextTotalAmount = Math.max(0, nextSubtotal - discountAmount);

    const orderRef = doc(collection(db, COLLECTIONS.ORDERS));
    const orderDoc = {
      id: orderRef.id,
      sessionId: String(sessionId),
      tableId: String(tableId),
      tableName: tableName || sessionData.tableName || `Bàn ${tableId}`,
      batchNumber: nextBatchNumber,
      createdByUid,
      status: initialStatus,
      items: normalizedItems,
      activeStatuses: extractActiveStatuses(normalizedItems),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    tx.set(orderRef, orderDoc);
    tx.update(sessionRef, {
      batchCounter: nextBatchNumber,
      subtotal: nextSubtotal,
      totalAmount: nextTotalAmount,
      lastActivityAt: serverTimestamp(),
    });

    return { order: orderDoc, batchTotal };
  });

  return { mode: 'firestore', ...result };
}

/**
 * Khách tự hủy 1 món do chính mình tạo khi đang PENDING (BR-03 / FR-07).
 */
export async function cancelOwnItem(
  orderId,
  itemKey,
  currentUid = null,
  reason = 'Khách tự hủy'
) {
  if (!isFirebaseConfigured || !db) return { mode: 'mock' };

  const orderRef = doc(db, COLLECTIONS.ORDERS, String(orderId));
  await runTransaction(db, async (tx) => {
    const orderSnap = await tx.get(orderRef);
    if (!orderSnap.exists()) throw new Error('Không tìm thấy đơn hàng.');
    const orderData = orderSnap.data();
    if (currentUid && orderData.createdByUid && orderData.createdByUid !== currentUid) {
      throw new Error('Bạn chỉ có thể tự hủy món do chính thiết bị của mình đặt.');
    }
    const target = (orderData.items || []).find((i) => i.itemKey === itemKey);
    if (!target) throw new Error('Không tìm thấy món cần hủy.');
    if (target.status !== ORDER_STATUS.PENDING) {
      throw new Error('Món đã được xác nhận hoặc đang chế biến, không thể tự hủy.');
    }

    const cancelledAmount = Number(target.unitPrice || 0) * Number(target.qty || 1);
    const nextItems = orderData.items.map((i) =>
      i.itemKey === itemKey ? { ...i, status: ORDER_STATUS.CANCELLED, cancelReason: reason } : i
    );
    const nextActive = extractActiveStatuses(nextItems);
    const allCancelled = nextItems.every((i) => i.status === ORDER_STATUS.CANCELLED);

    tx.update(orderRef, {
      items: nextItems,
      activeStatuses: nextActive,
      status: allCancelled ? ORDER_STATUS.CANCELLED : orderData.status,
      updatedAt: serverTimestamp(),
    });

    if (orderData.sessionId) {
      const sessionRef = doc(db, COLLECTIONS.SESSIONS, String(orderData.sessionId));
      const sessionSnap = await tx.get(sessionRef);
      if (sessionSnap.exists()) {
        const s = sessionSnap.data();
        const nextSubtotal = Math.max(0, Number(s.subtotal || 0) - cancelledAmount);
        const nextTotal = Math.max(0, nextSubtotal - Number(s.discountAmount || 0));
        tx.update(sessionRef, {
          subtotal: nextSubtotal,
          totalAmount: nextTotal,
          lastActivityAt: serverTimestamp(),
        });
      }
    }
  });

  return { mode: 'firestore' };
}

export const cancelFirestorePendingItem = cancelOwnItem;

/**
 * Staff từ chối toàn bộ món PENDING của phiên chưa xác thực (chống đơn ảo) trên Firestore.
 */
export async function rejectFirestorePendingOrders(sessionId, tableId) {
  if (!isFirebaseConfigured || !db) return { mode: 'mock' };

  const ordersSnap = await getDocs(
    query(collection(db, COLLECTIONS.ORDERS), where('sessionId', '==', String(sessionId)))
  );

  const batch = writeBatch(db);
  let hasRemainingActive = false;

  ordersSnap.forEach((docSnap) => {
    const data = docSnap.data();
    const nextItems = (data.items || []).map((i) =>
      i.status === ORDER_STATUS.PENDING
        ? { ...i, status: ORDER_STATUS.CANCELLED, cancelReason: 'Phục vụ từ chối đơn ảo' }
        : i
    );
    if (nextItems.some((i) => i.status !== ORDER_STATUS.CANCELLED)) {
      hasRemainingActive = true;
    }
    const allCancelled = nextItems.every((i) => i.status === ORDER_STATUS.CANCELLED);
    batch.update(docSnap.ref, {
      items: nextItems,
      activeStatuses: extractActiveStatuses(nextItems),
      status: allCancelled ? ORDER_STATUS.CANCELLED : data.status,
      updatedAt: serverTimestamp(),
    });
  });

  if (!hasRemainingActive) {
    batch.update(doc(db, COLLECTIONS.SESSIONS, String(sessionId)), {
      status: SESSION_STATUS.CLOSED,
      closedAt: serverTimestamp(),
      subtotal: 0,
      totalAmount: 0,
      lastActivityAt: serverTimestamp(),
    });
    batch.update(doc(db, COLLECTIONS.TABLES, String(tableId)), {
      status: TABLE_STATUS_V1.AVAILABLE,
      activeSessionId: null,
      pendingRequests: [],
      currentToken: generateTableToken(tableId),
      updatedAt: serverTimestamp(),
    });
  }

  await batch.commit();
  return { mode: 'firestore' };
}

/**
 * Staff đánh dấu đã xử lý yêu cầu gọi hỗ trợ / thanh toán trên Firestore.
 */
export async function resolveFirestoreTableRequest(tableId, requestType) {
  if (!isFirebaseConfigured || !db) return { mode: 'mock' };
  const tableRef = doc(db, COLLECTIONS.TABLES, String(tableId));
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(tableRef);
    if (!snap.exists()) return;
    const data = snap.data();
    const nextPending = (data.pendingRequests || []).filter((r) => r !== requestType);
    tx.update(tableRef, {
      pendingRequests: nextPending,
      status: computeTableStatus(data.activeSessionId, nextPending),
      updatedAt: serverTimestamp(),
    });
  });
  return { mode: 'firestore' };
}

/**
 * Staff duyệt đơn đầu phiên: PENDING -> CONFIRMED & isFirstOrderConfirmed = true.
 */
export async function approveFirestoreFirstOrder(sessionId) {
  if (!isFirebaseConfigured || !db) return { mode: 'mock' };
  const ordersSnap = await getDocs(
    query(collection(db, COLLECTIONS.ORDERS), where('sessionId', '==', String(sessionId)))
  );

  const batch = writeBatch(db);
  batch.update(doc(db, COLLECTIONS.SESSIONS, String(sessionId)), {
    isFirstOrderConfirmed: true,
    lastActivityAt: serverTimestamp(),
  });

  ordersSnap.forEach((docSnap) => {
    const data = docSnap.data();
    const hasPending = (data.items || []).some((i) => i.status === ORDER_STATUS.PENDING);
    if (!hasPending) return;
    const nextItems = data.items.map((i) =>
      i.status === ORDER_STATUS.PENDING ? { ...i, status: ORDER_STATUS.CONFIRMED } : i
    );
    batch.update(docSnap.ref, {
      items: nextItems,
      activeStatuses: extractActiveStatuses(nextItems),
      status: ORDER_STATUS.CONFIRMED,
      updatedAt: serverTimestamp(),
    });
  });

  await batch.commit();
  return { mode: 'firestore' };
}

/**
 * Staff đánh dấu món READY -> SERVED.
 */
export async function markFirestoreItemServed(orderId, itemKey) {
  if (!isFirebaseConfigured || !db) return { mode: 'mock' };
  const orderRef = doc(db, COLLECTIONS.ORDERS, String(orderId));
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(orderRef);
    if (!snap.exists()) return;
    const data = snap.data();
    const nextItems = (data.items || []).map((i) =>
      i.itemKey === itemKey && i.status === ORDER_STATUS.READY
        ? { ...i, status: ORDER_STATUS.SERVED }
        : i
    );
    const allServed = nextItems.every(
      (i) => i.status === ORDER_STATUS.SERVED || i.status === ORDER_STATUS.CANCELLED
    );
    tx.update(orderRef, {
      items: nextItems,
      activeStatuses: extractActiveStatuses(nextItems),
      status: allServed ? ORDER_STATUS.SERVED : data.status,
      updatedAt: serverTimestamp(),
    });
  });
  return { mode: 'firestore' };
}

/**
 * Staff chuyển bàn hoặc gộp bàn nguyên tử trên Firestore.
 */
export async function transferOrMergeFirestoreTable(sourceTableId, targetTableId, mode) {
  if (!isFirebaseConfigured || !db) return { mode: 'mock' };

  const sourceTableRef = doc(db, COLLECTIONS.TABLES, String(sourceTableId));
  const targetTableRef = doc(db, COLLECTIONS.TABLES, String(targetTableId));

  const sourceOrdersSnap = await getDocs(
    query(collection(db, COLLECTIONS.ORDERS), where('tableId', '==', String(sourceTableId)))
  );

  await runTransaction(db, async (tx) => {
    const srcSnap = await tx.get(sourceTableRef);
    const tgtSnap = await tx.get(targetTableRef);
    if (!srcSnap.exists() || !tgtSnap.exists()) {
      throw new Error('Không tìm thấy bàn nguồn hoặc bàn đích.');
    }

    const srcTable = srcSnap.data();
    const tgtTable = tgtSnap.data();
    if (!srcTable.activeSessionId) {
      throw new Error('Bàn nguồn hiện không có phiên đang mở.');
    }

    const srcSessionRef = doc(db, COLLECTIONS.SESSIONS, srcTable.activeSessionId);
    const srcSessionSnap = await tx.get(srcSessionRef);
    if (!srcSessionSnap.exists()) throw new Error('Không tìm thấy phiên bàn nguồn.');
    const srcSession = srcSessionSnap.data();

    const newSrcToken = generateTableToken(sourceTableId);

    if (mode === 'move') {
      if (tgtTable.activeSessionId) {
        throw new Error('Bàn đích đang phục vụ, vui lòng chọn chế độ Gộp bàn.');
      }

      tx.update(srcSessionRef, {
        tableId: String(targetTableId),
        tableName: tgtTable.name || `Bàn ${targetTableId}`,
        token: tgtTable.currentToken || '',
        lastActivityAt: serverTimestamp(),
      });

      tx.update(targetTableRef, {
        status: computeTableStatus(srcTable.activeSessionId, srcTable.pendingRequests || []),
        activeSessionId: srcTable.activeSessionId,
        pendingRequests: srcTable.pendingRequests || [],
        updatedAt: serverTimestamp(),
      });

      tx.update(sourceTableRef, {
        status: TABLE_STATUS_V1.AVAILABLE,
        activeSessionId: null,
        currentToken: newSrcToken,
        pendingRequests: [],
        updatedAt: serverTimestamp(),
      });

      sourceOrdersSnap.forEach((orderDoc) => {
        if (orderDoc.data().sessionId === srcTable.activeSessionId) {
          tx.update(orderDoc.ref, {
            tableId: String(targetTableId),
            tableName: tgtTable.name || `Bàn ${targetTableId}`,
            updatedAt: serverTimestamp(),
          });
        }
      });
      return;
    }

    // Merge mode
    if (!tgtTable.activeSessionId) {
      throw new Error('Bàn đích đang trống, vui lòng chọn chế độ Chuyển bàn.');
    }

    const tgtSessionRef = doc(db, COLLECTIONS.SESSIONS, tgtTable.activeSessionId);
    const tgtSessionSnap = await tx.get(tgtSessionRef);
    if (!tgtSessionSnap.exists()) throw new Error('Không tìm thấy phiên bàn đích.');
    const tgtSession = tgtSessionSnap.data();

    const roundOffset = Number(tgtSession.batchCounter || 0);
    const mergedVerified = Boolean(tgtSession.isFirstOrderConfirmed || srcSession.isFirstOrderConfirmed);
    const mergedGuests = Array.from(
      new Set([...(tgtSession.guestUids || []), ...(srcSession.guestUids || [])])
    );
    const nextSubtotal = Number(tgtSession.subtotal || 0) + Number(srcSession.subtotal || 0);
    const nextTotal = Math.max(0, nextSubtotal - Number(tgtSession.discountAmount || 0));

    tx.update(tgtSessionRef, {
      batchCounter: roundOffset + Number(srcSession.batchCounter || 0),
      isFirstOrderConfirmed: mergedVerified,
      guestUids: mergedGuests,
      subtotal: nextSubtotal,
      totalAmount: nextTotal,
      lastActivityAt: serverTimestamp(),
    });

    tx.update(srcSessionRef, {
      status: SESSION_STATUS.CLOSED,
      closedAt: serverTimestamp(),
      mergedIntoSessionId: tgtTable.activeSessionId,
    });

    tx.update(sourceTableRef, {
      status: TABLE_STATUS_V1.AVAILABLE,
      activeSessionId: null,
      mergedIntoTableId: String(targetTableId),
      currentToken: newSrcToken,
      pendingRequests: [],
      updatedAt: serverTimestamp(),
    });

    sourceOrdersSnap.forEach((orderDoc) => {
      const oData = orderDoc.data();
      if (oData.sessionId !== srcTable.activeSessionId) return;
      const nextItems = (oData.items || []).map((i) =>
        mergedVerified && i.status === ORDER_STATUS.PENDING
          ? { ...i, status: ORDER_STATUS.CONFIRMED }
          : i
      );
      tx.update(orderDoc.ref, {
        sessionId: tgtTable.activeSessionId,
        tableId: String(targetTableId),
        tableName: tgtTable.name || `Bàn ${targetTableId}`,
        batchNumber: Number(oData.batchNumber || 1) + roundOffset,
        items: nextItems,
        activeStatuses: extractActiveStatuses(nextItems),
        updatedAt: serverTimestamp(),
      });
    });
  });

  return { mode: 'firestore' };
}

/**
 * Cập nhật trạng thái một món trong đợt gọi món bằng Firestore Transaction (BR-03, FR-09.2, FR-09.3).
 * Hỗ trợ đầy đủ TWO_TAP, ONE_TAP (CONFIRMED -> READY), Undo mục Vừa xong (READY -> PREPARING/CONFIRMED)
 * và Hủy món kèm lý do bắt buộc (BR-04).
 */
export async function updateOrderItemStatus(
  orderId,
  itemKey,
  nextStatus,
  { touchMode = KDS_TOUCH_MODE.TWO_TAP, allowUndo = false, cancelReason = '' } = {}
) {
  if (!isFirebaseConfigured || !db) {
    return { mode: 'local', orderId, itemKey, status: nextStatus };
  }

  if (nextStatus === ORDER_STATUS.CANCELLED && !String(cancelReason || '').trim()) {
    throw new Error('Vui lòng nhập lý do hủy món (BR-04).');
  }

  const orderRef = doc(db, COLLECTIONS.ORDERS, orderId);

  const result = await runTransaction(db, async (tx) => {
    const orderSnap = await tx.get(orderRef);
    if (!orderSnap.exists()) {
      throw new Error('Không tìm thấy đợt gọi món.');
    }

    const orderData = orderSnap.data();
    const items = Array.isArray(orderData.items) ? orderData.items : [];
    const targetIdx = items.findIndex((i) => i.itemKey === itemKey);
    if (targetIdx === -1) {
      throw new Error('Không tìm thấy món cần cập nhật trong đợt.');
    }

    const targetItem = items[targetIdx];
    const currentStatus = targetItem.status;

    if (!canTransitionOrderStatus(currentStatus, nextStatus, { touchMode, allowUndo })) {
      throw new Error(
        `Không thể chuyển trạng thái món từ ${currentStatus} sang ${nextStatus}.`
      );
    }

    const nextItems = items.map((item, idx) =>
      idx === targetIdx
        ? {
            ...item,
            status: nextStatus,
            cancelReason:
              nextStatus === ORDER_STATUS.CANCELLED
                ? String(cancelReason).trim()
                : item.cancelReason ?? null,
          }
        : item
    );

    const nextActiveStatuses = extractActiveStatuses(nextItems);

    tx.update(orderRef, {
      items: nextItems,
      activeStatuses: nextActiveStatuses,
      updatedAt: serverTimestamp(),
    });

    if (orderData.sessionId) {
      const sessionRef = doc(db, COLLECTIONS.SESSIONS, orderData.sessionId);
      const sessionSnap = await tx.get(sessionRef);
      if (sessionSnap.exists()) {
        const sData = sessionSnap.data();
        const updates = { lastActivityAt: serverTimestamp() };
        if (nextStatus === ORDER_STATUS.CANCELLED && currentStatus !== ORDER_STATUS.CANCELLED) {
          const itemAmount =
            Number(targetItem.unitPrice ?? targetItem.price ?? 0) *
            Number(targetItem.qty ?? targetItem.quantity ?? 1);
          const nextSubtotal = Math.max(0, Number(sData.subtotal || 0) - itemAmount);
          const discountAmount = Math.min(nextSubtotal, Number(sData.discountAmount || 0));
          updates.subtotal = nextSubtotal;
          updates.discountAmount = discountAmount;
          updates.totalAmount = Math.max(0, nextSubtotal - discountAmount);
        }
        tx.update(sessionRef, updates);
      }
    }

    return { items: nextItems, activeStatuses: nextActiveStatuses };
  });

  return { mode: 'firestore', orderId, itemKey, status: nextStatus, ...result };
}
