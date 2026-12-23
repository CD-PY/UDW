import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { INITIAL_ORDERS, INITIAL_SESSIONS, TABLES } from '../data/mockData';
import { realtimeService } from '../api/client';
import { isFirebaseConfigured } from '../config/firebase';
import { COLLECTIONS, ORDER_STATUS, subscribeCollection } from '../services/firestoreService';
import {
  SESSION_STATUS,
  SERVICE_REQUEST,
  TABLE_STATUS_V1,
  computeTableStatus,
  ensureAnonymousAuth,
  generateTableToken,
  openOrJoinFirestoreSession,
  sendFirestoreServiceRequest,
  subscribeSessionDoc,
  subscribeSessionOrders,
  subscribeTableDoc,
} from '../services/sessionService';
import {
  approveFirestoreFirstOrder,
  cancelOwnItem as cancelFirestoreOwnItem,
  computeOrderTotal,
  createFirestoreOrderBatch,
  createItemKey,
  extractActiveStatuses,
  markFirestoreItemServed,
  rejectFirestorePendingOrders,
  resolveFirestoreTableRequest,
  transferOrMergeFirestoreTable,
} from '../services/orderService';

export const useSessionStore = create(
  persist(
    (set, get) => ({
      tableId: '1',
      activeSessionId: null,
      currentUid: null,
      tables: TABLES,
      sessions: INITIAL_SESSIONS,
      orders: INITIAL_ORDERS,
      reviews: [],

      setTableId: (tableId) => set({ tableId: String(tableId) }),

      syncFromBroadcast: (payload) => {
        if (!payload) return;
        set((state) => ({
          tables: payload.tables ?? state.tables,
          sessions: payload.sessions ?? state.sessions,
          orders: payload.orders ?? state.orders,
          reviews: payload.reviews ?? state.reviews,
        }));
      },

      /**
       * Lắng nghe Firestore real-time cho màn hình Phục vụ (/staff, /staff/tables):
       * tables + sessions + orders.
       */
      subscribeFirestoreRealtime: () => {
        if (!isFirebaseConfigured) return () => {};
        const unsubTables = subscribeCollection(COLLECTIONS.TABLES, (tables) => {
          set({ tables });
        });
        const unsubSessions = subscribeCollection(COLLECTIONS.SESSIONS, (sessions) => {
          set({ sessions });
        });
        const unsubOrders = subscribeCollection(COLLECTIONS.ORDERS, (orders) => {
          set({ orders });
        });
        return () => {
          unsubTables();
          unsubSessions();
          unsubOrders();
        };
      },

      /**
       * Lắng nghe Firestore real-time khoanh vùng cho màn hình Khách hàng (/order/:tableId/status).
       */
      subscribeCustomerRealtime: (tableId, sessionId) => {
        if (!isFirebaseConfigured) return () => {};
        const unsubs = [];
        if (tableId) {
          unsubs.push(
            subscribeTableDoc(tableId, (tableDoc) => {
              set((state) => ({
                tables: state.tables.some((t) => String(t.id) === String(tableDoc.id))
                  ? state.tables.map((t) =>
                      String(t.id) === String(tableDoc.id) ? { ...t, ...tableDoc } : t
                    )
                  : [...state.tables, tableDoc],
              }));
            })
          );
        }
        if (sessionId) {
          unsubs.push(
            subscribeSessionDoc(sessionId, (sessionDoc) => {
              set((state) => ({
                sessions: state.sessions.some((s) => s.id === sessionDoc.id)
                  ? state.sessions.map((s) =>
                      s.id === sessionDoc.id ? { ...s, ...sessionDoc } : s
                    )
                  : [sessionDoc, ...state.sessions],
              }));
            })
          );
          unsubs.push(
            subscribeSessionOrders(sessionId, (sessionOrders) => {
              set((state) => ({
                orders: [
                  ...sessionOrders,
                  ...state.orders.filter((o) => o.sessionId !== sessionId),
                ],
              }));
            })
          );
        }
        return () => unsubs.forEach((u) => u());
      },

      /**
       * Mở phiên mới hoặc tham gia phiên đang mở theo QR (/order/:tableId?token=...)
       */
      openOrJoinSession: async (tableId, token = '') => {
        const normalizedTableId = String(tableId);
        const uid = await ensureAnonymousAuth();
        set({ currentUid: uid, tableId: normalizedTableId });

        if (isFirebaseConfigured) {
          try {
            const fbRes = await openOrJoinFirestoreSession(normalizedTableId, token);
            if (fbRes.mode === 'firestore') {
              if (fbRes.ok && !fbRes.redirected && fbRes.session) {
                set((state) => ({
                  activeSessionId: fbRes.session.id,
                  tables: state.tables.some((t) => t.id === fbRes.table.id)
                    ? state.tables.map((t) => (t.id === fbRes.table.id ? { ...t, ...fbRes.table } : t))
                    : [...state.tables, fbRes.table],
                  sessions: state.sessions.some((s) => s.id === fbRes.session.id)
                    ? state.sessions.map((s) =>
                        s.id === fbRes.session.id ? { ...s, ...fbRes.session } : s
                      )
                    : [fbRes.session, ...state.sessions],
                }));
              }
              return fbRes;
            }
          } catch (err) {
            return {
              ok: false,
              errorCode: 'FIRESTORE_ERROR',
              message: err?.message || 'Không thể kết nối phiên bàn trên máy chủ.',
            };
          }
        }

        // Chế độ cục bộ / mock realtime
        const { tables, sessions } = get();
        const table = tables.find((t) => String(t.id) === normalizedTableId);
        if (!table) {
          return {
            ok: false,
            errorCode: 'TABLE_NOT_FOUND',
            message: `Không tìm thấy Bàn ${normalizedTableId}. Vui lòng quét lại mã QR tại bàn.`,
          };
        }

        if (table.mergedIntoTableId) {
          const targetTable = tables.find((t) => String(t.id) === String(table.mergedIntoTableId));
          if (targetTable) {
            return {
              ok: true,
              redirected: true,
              targetTableId: targetTable.id,
              targetToken: targetTable.currentToken || '',
            };
          }
        }

        if (token && table.currentToken && token !== table.currentToken) {
          return {
            ok: false,
            errorCode: 'INVALID_TOKEN',
            message:
              'Mã QR không hợp lệ hoặc phiên bàn cũ đã kết thúc. Vui lòng quét lại mã QR mới nhất hoặc gọi nhân viên.',
          };
        }

        if (table.activeSessionId) {
          const existing = sessions.find((s) => s.id === table.activeSessionId);
          if (existing) {
            if (existing.status === SESSION_STATUS.CLOSED) {
              set({ activeSessionId: existing.id });
              return {
                ok: false,
                errorCode: 'SESSION_CLOSED',
                session: existing,
                table,
                message: 'Phiên bàn này đã thanh toán và kết thúc.',
              };
            }
            const guestUids = Array.isArray(existing.guestUids) ? existing.guestUids : [];
            const updatedSession = guestUids.includes(uid)
              ? existing
              : {
                  ...existing,
                  guestUids: [...guestUids, uid],
                  lastActivityAt: new Date().toISOString(),
                };
            const nextSessions = sessions.map((s) => (s.id === existing.id ? updatedSession : s));
            set({ sessions: nextSessions, activeSessionId: existing.id });
            realtimeService.emit('SESSION_SYNC', { sessions: nextSessions });
            return { ok: true, uid, table, session: updatedSession };
          }
        }

        const newSessionId = `sess-${normalizedTableId}-${Date.now()}`;
        const newSession = {
          id: newSessionId,
          tableId: normalizedTableId,
          tableName: table.name,
          token: table.currentToken || token || generateTableToken(normalizedTableId),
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
          openedAt: new Date().toISOString(),
          closedAt: null,
          lastActivityAt: new Date().toISOString(),
        };

        const updatedTable = {
          ...table,
          status: TABLE_STATUS_V1.OCCUPIED,
          activeSessionId: newSessionId,
          pendingRequests: [],
        };

        const nextTables = tables.map((t) => (t.id === table.id ? updatedTable : t));
        const nextSessions = [newSession, ...sessions];
        set({
          tables: nextTables,
          sessions: nextSessions,
          activeSessionId: newSessionId,
        });
        realtimeService.emit('SESSION_SYNC', { tables: nextTables, sessions: nextSessions });
        return { ok: true, uid, table: updatedTable, session: newSession };
      },

      /**
       * Ghi đợt gọi món trực tiếp (sau khi hết 5s Undo) kèm kiểm tra isAvailable.
       */
      createOrderBatch: async ({ sessionId, tableId, items, menuItemsSnapshot = [] }) => {
        const uid = get().currentUid || (await ensureAnonymousAuth());
        const { sessions, tables, orders } = get();
        const session = sessions.find((s) => s.id === sessionId);
        const table = tables.find((t) => String(t.id) === String(tableId));

        if (isFirebaseConfigured) {
          const fbRes = await createFirestoreOrderBatch({
            sessionId,
            tableId,
            tableName: table?.name || session?.tableName || `Bàn ${tableId}`,
            items,
            createdByUid: uid,
          });
          if (fbRes.mode === 'firestore') {
            return fbRes.order;
          }
        }

        if (!session || session.status !== SESSION_STATUS.OPEN) {
          throw new Error('Phiên bàn đã đóng hoặc không hợp lệ.');
        }

        for (const item of items) {
          const liveMenu = menuItemsSnapshot.find((m) => String(m.id) === String(item.menuItemId));
          if (liveMenu && !(liveMenu.isAvailable ?? liveMenu.available ?? true)) {
            const err = new Error(`Món "${item.name}" vừa hết hàng, không thể gửi.`);
            err.code = 'ITEM_OUT_OF_STOCK';
            err.menuItemId = item.menuItemId;
            throw err;
          }
        }

        const nextBatchNumber = Number(session.batchCounter || 0) + 1;
        const initialStatus = session.isFirstOrderConfirmed
          ? ORDER_STATUS.CONFIRMED
          : ORDER_STATUS.PENDING;

        const normalizedItems = items.map((item) => ({
          itemKey: item.itemKey || createItemKey(),
          menuItemId: String(item.menuItemId),
          id: String(item.menuItemId),
          name: item.name,
          unitPrice: Number(item.unitPrice),
          price: Number(item.unitPrice),
          size: item.size || null,
          sugar: item.sugar || null,
          ice: item.ice || null,
          toppings: Array.isArray(item.toppings) ? item.toppings : [],
          note: (item.note || '').trim(),
          qty: Number(item.qty || 1),
          quantity: Number(item.qty || 1),
          status: initialStatus,
          cancelReason: null,
        }));

        const batchTotal = computeOrderTotal(normalizedItems);
        const newOrder = {
          id: `ORD-${Math.floor(1000 + Math.random() * 9000)}`,
          sessionId: session.id,
          tableId: String(tableId),
          tableName: table?.name || session.tableName || `Bàn ${tableId}`,
          batchNumber: nextBatchNumber,
          createdByUid: uid,
          status: initialStatus,
          createdAt: new Date().toISOString(),
          items: normalizedItems,
          activeStatuses: extractActiveStatuses(normalizedItems),
        };

        const nextSubtotal = Number(session.subtotal || 0) + batchTotal;
        const nextTotal = Math.max(0, nextSubtotal - Number(session.discountAmount || 0));
        const nextSessions = sessions.map((s) =>
          s.id === session.id
            ? {
                ...s,
                batchCounter: nextBatchNumber,
                subtotal: nextSubtotal,
                totalAmount: nextTotal,
                lastActivityAt: new Date().toISOString(),
              }
            : s
        );
        const nextOrders = [newOrder, ...orders];

        set({ orders: nextOrders, sessions: nextSessions });
        realtimeService.emit('SESSION_SYNC', { orders: nextOrders, sessions: nextSessions });
        return newOrder;
      },

      /**
       * Khách tự hủy 1 món do chính mình tạo khi đang PENDING (BR-03 / FR-07).
       */
      cancelOwnItem: async (orderId, itemKey, reason = 'Khách tự hủy') => {
        const uid = get().currentUid || (await ensureAnonymousAuth());
        if (isFirebaseConfigured) {
          await cancelFirestoreOwnItem(orderId, itemKey, uid, reason);
        }

        const { orders, sessions } = get();
        const order = orders.find((o) => o.id === orderId);
        if (!order) return;
        if (order.createdByUid && uid && order.createdByUid !== uid) {
          throw new Error('Bạn chỉ có thể tự hủy món do chính thiết bị của mình đặt.');
        }
        const target = (order.items || []).find((i) => i.itemKey === itemKey);
        if (!target || target.status !== ORDER_STATUS.PENDING) {
          throw new Error('Món đã được xác nhận hoặc đang chế biến, không thể tự hủy.');
        }

        const cancelledAmount = Number(target.unitPrice ?? target.price ?? 0) * Number(target.qty ?? target.quantity ?? 1);
        const nextItems = order.items.map((i) =>
          i.itemKey === itemKey ? { ...i, status: ORDER_STATUS.CANCELLED, cancelReason: reason } : i
        );
        const allCancelled = nextItems.every((i) => i.status === ORDER_STATUS.CANCELLED);
        const nextOrders = orders.map((o) =>
          o.id === orderId
            ? {
                ...o,
                items: nextItems,
                activeStatuses: extractActiveStatuses(nextItems),
                status: allCancelled ? ORDER_STATUS.CANCELLED : o.status,
              }
            : o
        );

        const nextSessions = sessions.map((s) => {
          if (s.id !== order.sessionId) return s;
          const nextSubtotal = Math.max(0, Number(s.subtotal || 0) - cancelledAmount);
          return {
            ...s,
            subtotal: nextSubtotal,
            totalAmount: Math.max(0, nextSubtotal - Number(s.discountAmount || 0)),
          };
        });

        set({ orders: nextOrders, sessions: nextSessions });
        realtimeService.emit('SESSION_SYNC', { orders: nextOrders, sessions: nextSessions });
      },

      cancelPendingItem: async (orderId, itemKey, reason = 'Khách tự hủy') => {
        return get().cancelOwnItem(orderId, itemKey, reason);
      },

      /**
       * Khách gửi yêu cầu Gọi nhân viên / Yêu cầu thanh toán (Cooldown 60s).
       */
      sendServiceRequest: async (tableId, requestType, cooldownSeconds = 60) => {
        const normalizedTableId = String(tableId);
        if (isFirebaseConfigured) {
          const fbRes = await sendFirestoreServiceRequest(normalizedTableId, requestType, cooldownSeconds);
          if (!fbRes.ok) return fbRes;
        }

        const { tables } = get();
        const table = tables.find((t) => String(t.id) === normalizedTableId);
        if (!table) return { ok: false, message: 'Không tìm thấy bàn.' };

        const tsField =
          requestType === SERVICE_REQUEST.CALL_STAFF ? 'lastCallStaffAt' : 'lastPaymentRequestAt';
        const prevMs = table[tsField] ? new Date(table[tsField]).getTime() : 0;
        if (prevMs) {
          const elapsed = Math.floor((Date.now() - prevMs) / 1000);
          if (elapsed < cooldownSeconds) {
            return {
              ok: false,
              remainingSeconds: cooldownSeconds - elapsed,
              message: `Vui lòng chờ ${cooldownSeconds - elapsed} giây trước khi gửi lại.`,
            };
          }
        }

        const pending = Array.isArray(table.pendingRequests) ? table.pendingRequests : [];
        const nextPending = pending.includes(requestType) ? pending : [...pending, requestType];
        const nextStatus = computeTableStatus(table.activeSessionId || 'active', nextPending);

        const nextTables = tables.map((t) =>
          String(t.id) === normalizedTableId
            ? {
                ...t,
                pendingRequests: nextPending,
                status: nextStatus,
                [tsField]: new Date().toISOString(),
              }
            : t
        );

        set({ tables: nextTables });
        realtimeService.emit('SESSION_SYNC', { tables: nextTables });
        return { ok: true };
      },

      /**
       * Staff duyệt đơn đầu phiên (PENDING -> CONFIRMED, isFirstOrderConfirmed = true).
       */
      approveFirstOrder: async (sessionId) => {
        if (isFirebaseConfigured) {
          await approveFirestoreFirstOrder(sessionId);
        }

        const { sessions, orders } = get();
        const nextSessions = sessions.map((s) =>
          s.id === sessionId ? { ...s, isFirstOrderConfirmed: true } : s
        );
        const nextOrders = orders.map((o) => {
          if (o.sessionId !== sessionId) return o;
          const nextItems = (o.items || []).map((i) =>
            i.status === ORDER_STATUS.PENDING ? { ...i, status: ORDER_STATUS.CONFIRMED } : i
          );
          return {
            ...o,
            status: o.status === ORDER_STATUS.PENDING ? ORDER_STATUS.CONFIRMED : o.status,
            items: nextItems,
            activeStatuses: extractActiveStatuses(nextItems),
          };
        });

        set({ sessions: nextSessions, orders: nextOrders });
        realtimeService.emit('SESSION_SYNC', { sessions: nextSessions, orders: nextOrders });
      },

      /**
       * Staff từ chối toàn bộ đơn PENDING của phiên chưa xác thực (chống đơn ảo).
       */
      rejectPendingOrders: async (sessionId, tableId) => {
        if (isFirebaseConfigured) {
          await rejectFirestorePendingOrders(sessionId, tableId);
        }

        const { sessions, orders, tables } = get();
        const nextOrders = orders.map((o) => {
          if (o.sessionId !== sessionId) return o;
          const nextItems = (o.items || []).map((i) =>
            i.status === ORDER_STATUS.PENDING
              ? { ...i, status: ORDER_STATUS.CANCELLED, cancelReason: 'Phục vụ từ chối đơn ảo' }
              : i
          );
          const allCancelled = nextItems.every((i) => i.status === ORDER_STATUS.CANCELLED);
          return {
            ...o,
            status: allCancelled ? ORDER_STATUS.CANCELLED : o.status,
            items: nextItems,
            activeStatuses: extractActiveStatuses(nextItems),
          };
        });

        const hasActiveItems = nextOrders
          .filter((o) => o.sessionId === sessionId)
          .some((o) => (o.items || []).some((i) => i.status !== ORDER_STATUS.CANCELLED));

        let nextSessions = sessions;
        let nextTables = tables;
        if (!hasActiveItems) {
          nextSessions = sessions.map((s) =>
            s.id === sessionId
              ? { ...s, status: SESSION_STATUS.CLOSED, closedAt: new Date().toISOString(), subtotal: 0, totalAmount: 0 }
              : s
          );
          nextTables = tables.map((t) =>
            String(t.id) === String(tableId)
              ? {
                  ...t,
                  status: TABLE_STATUS_V1.AVAILABLE,
                  activeSessionId: null,
                  pendingRequests: [],
                  currentToken: generateTableToken(tableId),
                }
              : t
          );
        }

        set({ orders: nextOrders, sessions: nextSessions, tables: nextTables });
        realtimeService.emit('SESSION_SYNC', {
          orders: nextOrders,
          sessions: nextSessions,
          tables: nextTables,
        });
      },

      /**
       * Staff xác nhận đã xử lý yêu cầu gọi hỗ trợ / thanh toán.
       */
      resolveTableRequest: async (tableId, requestType) => {
        if (isFirebaseConfigured) {
          await resolveFirestoreTableRequest(tableId, requestType);
        }

        const { tables } = get();
        const nextTables = tables.map((t) => {
          if (String(t.id) !== String(tableId)) return t;
          const nextPending = (t.pendingRequests || []).filter((r) => r !== requestType);
          return {
            ...t,
            pendingRequests: nextPending,
            status: computeTableStatus(t.activeSessionId, nextPending),
          };
        });
        set({ tables: nextTables });
        realtimeService.emit('SESSION_SYNC', { tables: nextTables });
      },

      /**
       * Staff đánh dấu món READY -> SERVED.
       */
      markItemServed: async (orderId, itemKey) => {
        if (isFirebaseConfigured) {
          await markFirestoreItemServed(orderId, itemKey);
        }

        const { orders } = get();
        const nextOrders = orders.map((o) => {
          if (o.id !== orderId) return o;
          const nextItems = (o.items || []).map((i) =>
            i.itemKey === itemKey && i.status === ORDER_STATUS.READY
              ? { ...i, status: ORDER_STATUS.SERVED }
              : i
          );
          const allServed = nextItems.every(
            (i) => i.status === ORDER_STATUS.SERVED || i.status === ORDER_STATUS.CANCELLED
          );
          return {
            ...o,
            status: allServed ? ORDER_STATUS.SERVED : o.status,
            items: nextItems,
            activeStatuses: extractActiveStatuses(nextItems),
          };
        });

        set({ orders: nextOrders });
        realtimeService.emit('SESSION_SYNC', { orders: nextOrders });
      },

      /**
       * Staff chuyển bàn hoặc gộp bàn.
       */
      transferOrMergeTable: async (sourceTableId, targetTableId, mode) => {
        if (isFirebaseConfigured) {
          await transferOrMergeFirestoreTable(sourceTableId, targetTableId, mode);
        }

        const { tables, sessions, orders } = get();
        const srcTable = tables.find((t) => String(t.id) === String(sourceTableId));
        const tgtTable = tables.find((t) => String(t.id) === String(targetTableId));
        if (!srcTable || !tgtTable || !srcTable.activeSessionId) {
          throw new Error('Không thể chuyển/gộp bàn: dữ liệu bàn không hợp lệ.');
        }

        const srcSession = sessions.find((s) => s.id === srcTable.activeSessionId);
        if (!srcSession) throw new Error('Không tìm thấy phiên bàn nguồn.');

        const newSrcToken = generateTableToken(sourceTableId);

        if (mode === 'move') {
          if (tgtTable.activeSessionId) {
            throw new Error('Bàn đích đang có khách, vui lòng chọn Gộp bàn.');
          }
          const nextSessions = sessions.map((s) =>
            s.id === srcSession.id
              ? { ...s, tableId: String(targetTableId), tableName: tgtTable.name, token: tgtTable.currentToken }
              : s
          );
          const nextOrders = orders.map((o) =>
            o.sessionId === srcSession.id
              ? { ...o, tableId: String(targetTableId), tableName: tgtTable.name }
              : o
          );
          const nextTables = tables.map((t) => {
            if (String(t.id) === String(targetTableId)) {
              return {
                ...t,
                activeSessionId: srcSession.id,
                pendingRequests: srcTable.pendingRequests || [],
                status: computeTableStatus(srcSession.id, srcTable.pendingRequests || []),
              };
            }
            if (String(t.id) === String(sourceTableId)) {
              return {
                ...t,
                activeSessionId: null,
                pendingRequests: [],
                status: TABLE_STATUS_V1.AVAILABLE,
                currentToken: newSrcToken,
              };
            }
            return t;
          });
          set({ tables: nextTables, sessions: nextSessions, orders: nextOrders });
          realtimeService.emit('SESSION_SYNC', { tables: nextTables, sessions: nextSessions, orders: nextOrders });
          return;
        }

        // Merge
        if (!tgtTable.activeSessionId) {
          throw new Error('Bàn đích đang trống, vui lòng chọn Chuyển bàn.');
        }
        const tgtSession = sessions.find((s) => s.id === tgtTable.activeSessionId);
        if (!tgtSession) throw new Error('Không tìm thấy phiên bàn đích.');

        const roundOffset = Number(tgtSession.batchCounter || 0);
        const mergedVerified = Boolean(tgtSession.isFirstOrderConfirmed || srcSession.isFirstOrderConfirmed);
        const mergedGuests = Array.from(
          new Set([...(tgtSession.guestUids || []), ...(srcSession.guestUids || [])])
        );
        const nextSubtotal = Number(tgtSession.subtotal || 0) + Number(srcSession.subtotal || 0);
        const nextTotal = Math.max(0, nextSubtotal - Number(tgtSession.discountAmount || 0));

        const nextSessions = sessions.map((s) => {
          if (s.id === tgtSession.id) {
            return {
              ...s,
              batchCounter: roundOffset + Number(srcSession.batchCounter || 0),
              isFirstOrderConfirmed: mergedVerified,
              guestUids: mergedGuests,
              subtotal: nextSubtotal,
              totalAmount: nextTotal,
            };
          }
          if (s.id === srcSession.id) {
            return {
              ...s,
              status: SESSION_STATUS.CLOSED,
              closedAt: new Date().toISOString(),
              mergedIntoSessionId: tgtSession.id,
            };
          }
          return s;
        });

        const nextOrders = orders.map((o) => {
          if (o.sessionId !== srcSession.id) return o;
          const nextItems = (o.items || []).map((i) =>
            mergedVerified && i.status === ORDER_STATUS.PENDING
              ? { ...i, status: ORDER_STATUS.CONFIRMED }
              : i
          );
          return {
            ...o,
            sessionId: tgtSession.id,
            tableId: String(targetTableId),
            tableName: tgtTable.name,
            batchNumber: Number(o.batchNumber || 1) + roundOffset,
            items: nextItems,
            activeStatuses: extractActiveStatuses(nextItems),
          };
        });

        const nextTables = tables.map((t) =>
          String(t.id) === String(sourceTableId)
            ? {
                ...t,
                status: TABLE_STATUS_V1.AVAILABLE,
                activeSessionId: null,
                mergedIntoTableId: String(targetTableId),
                pendingRequests: [],
                currentToken: newSrcToken,
              }
            : t
        );

        set({ tables: nextTables, sessions: nextSessions, orders: nextOrders });
        realtimeService.emit('SESSION_SYNC', { tables: nextTables, sessions: nextSessions, orders: nextOrders });
      },

      /**
       * Đóng phiên thanh toán & xoay vòng token bàn.
       */
      closeTableSession: (tableId, { paymentMethod = 'VIETQR', discountAmount = 0, voucherCode = null } = {}) => {
        const { tables, sessions, orders } = get();
        const table = tables.find((t) => String(t.id) === String(tableId));
        if (!table || !table.activeSessionId) return;
        const sessionId = table.activeSessionId;

        const nextOrders = orders.map((o) => {
          if (o.sessionId !== sessionId) return o;
          const nextItems = (o.items || []).map((i) =>
            i.status === ORDER_STATUS.CANCELLED ? i : { ...i, status: ORDER_STATUS.PAID }
          );
          return { ...o, status: ORDER_STATUS.PAID, items: nextItems, activeStatuses: [] };
        });

        const nextSessions = sessions.map((s) => {
          if (s.id !== sessionId) return s;
          const total = Math.max(0, Number(s.subtotal || 0) - Number(discountAmount || 0));
          return {
            ...s,
            status: SESSION_STATUS.CLOSED,
            closedAt: new Date().toISOString(),
            paymentMethod,
            discountAmount,
            voucherCode,
            totalAmount: total,
          };
        });

        const nextTables = tables.map((t) =>
          String(t.id) === String(tableId)
            ? {
                ...t,
                status: TABLE_STATUS_V1.AVAILABLE,
                activeSessionId: null,
                mergedIntoTableId: null,
                pendingRequests: [],
                currentToken: generateTableToken(tableId),
              }
            : t
        );

        set({ tables: nextTables, sessions: nextSessions, orders: nextOrders });
        realtimeService.emit('SESSION_SYNC', { tables: nextTables, sessions: nextSessions, orders: nextOrders });
      },

      /** Tương thích ngược cho KitchenKDSPage */
      updateOrderStatus: (orderId, status) => {
        const normalized = String(status).toUpperCase();
        const nextOrders = get().orders.map((o) => {
          if (o.id !== orderId) return o;
          const nextItems = (o.items || []).map((i) =>
            i.status === ORDER_STATUS.CANCELLED ? i : { ...i, status: normalized }
          );
          return {
            ...o,
            status: normalized,
            items: nextItems,
            activeStatuses: extractActiveStatuses(nextItems),
          };
        });
        set({ orders: nextOrders });
        realtimeService.emit('SESSION_SYNC', { orders: nextOrders });
      },
    }),
    {
      name: 'udw-session-storage-v2',
    }
  )
);

// Lắng nghe đồng bộ đa tab qua BroadcastChannel
realtimeService.subscribe((event) => {
  if (event?.type === 'SESSION_SYNC' && event.payload) {
    useSessionStore.getState().syncFromBroadcast(event.payload);
  }
});
