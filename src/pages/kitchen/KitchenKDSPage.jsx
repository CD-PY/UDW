import { useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import {
  collection,
  doc,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import {
  Ban,
  CheckCircle2,
  Clock,
  Flame,
  Layers,
  RotateCcw,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import { db, isFirebaseConfigured } from '../../config/firebase';
import { KITCHEN_STATION } from '../../data/mockData';
import {
  COLLECTIONS,
  KDS_TOUCH_MODE,
  ORDER_STATUS,
  canTransitionOrderStatus,
} from '../../services/firestoreService';
import {
  extractActiveStatuses,
  updateOrderItemStatus,
} from '../../services/orderService';
import {
  inferStationFromCategory,
  subscribeMenuItems,
  toggleMenuItemAvailability,
} from '../../services/menuService';
import { useMenuStore } from '../../store/menuStore';
import { useSessionStore } from '../../store/sessionStore';
import { useSettingsStore } from '../../store/settingsStore';

const DEFAULT_KITCHEN_CONFIG = {
  touchMode: KDS_TOUCH_MODE.TWO_TAP,
  enableStations: true,
  enableBatching: true,
  warnMinutes: 5,
  criticalMinutes: 7,
};

/** Chuẩn hóa cấu hình KDS từ store_config/public hoặc settingsStore cũ */
function normalizeKitchenConfig(raw) {
  if (!raw) return DEFAULT_KITCHEN_CONFIG;
  const touchMode =
    raw.touchMode === KDS_TOUCH_MODE.ONE_TAP || raw.twoTapMode === false
      ? KDS_TOUCH_MODE.ONE_TAP
      : KDS_TOUCH_MODE.TWO_TAP;
  return {
    touchMode,
    enableStations:
      typeof raw.enableStations === 'boolean'
        ? raw.enableStations
        : raw.showStationFilter !== false,
    enableBatching:
      typeof raw.enableBatching === 'boolean'
        ? raw.enableBatching
        : raw.showBatching !== false,
    warnMinutes: Number(raw.warnMinutes) > 0 ? Number(raw.warnMinutes) : 5,
    criticalMinutes: Number(raw.criticalMinutes) > 0 ? Number(raw.criticalMinutes) : 7,
  };
}

function toMillis(val) {
  if (!val) return Date.now();
  if (typeof val.toMillis === 'function') return val.toMillis();
  const parsed = new Date(val).getTime();
  return Number.isNaN(parsed) ? Date.now() : parsed;
}

function formatTime(val) {
  const d = new Date(toMillis(val));
  return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
}

function normalizeStationValue(val) {
  const up = String(val || '').toUpperCase();
  if (up === 'KITCHEN' || up === 'HOT' || up === 'FOOD') return KITCHEN_STATION.KITCHEN;
  return KITCHEN_STATION.DRINK;
}

/** Phát âm báo ngắn bằng Web Audio API (không cần file mp3 ngoài) */
function playNewOrderChime(audioCtx) {
  if (!audioCtx) return;
  try {
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.setValueAtTime(880, now + 0.12);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.18, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.36);
  } catch {
    // Bỏ qua nếu trình duyệt chặn phát âm
  }
}

export default function KitchenKDSPage() {
  const { items: menuItems, toggleAvailability, setItems: setMenuItems } = useMenuStore();
  const localOrders = useSessionStore((s) => s.orders);
  const { kdsConfig: localKdsConfig } = useSettingsStore();

  const [remoteOrders, setRemoteOrders] = useState([]);
  const [remoteKitchenConfig, setRemoteKitchenConfig] = useState(null);
  const [stationFilter, setStationFilter] = useState('ALL');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [busyKey, setBusyKey] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');

  const audioCtxRef = useRef(null);
  const seenOrderIdsRef = useRef(new Set());
  const didInitialLoadRef = useRef(false);

  const kitchenConfig = useMemo(
    () => normalizeKitchenConfig(remoteKitchenConfig || localKdsConfig),
    [remoteKitchenConfig, localKdsConfig]
  );

  // Cập nhật đồng hồ chờ mỗi 30 giây
  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  // Lắng nghe real-time Firestore (orders, menu_items, store_config/public)
  useEffect(() => {
    if (!isFirebaseConfigured || !db) return undefined;

    const ordersQuery = query(
      collection(db, COLLECTIONS.ORDERS),
      where('activeStatuses', 'array-contains-any', [
        ORDER_STATUS.CONFIRMED,
        ORDER_STATUS.PREPARING,
        ORDER_STATUS.READY,
      ])
    );

    const unsubOrders = onSnapshot(
      ordersQuery,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => toMillis(a.createdAt) - toMillis(b.createdAt));
        setRemoteOrders(list);
      },
      () => toast.error('Không thể đồng bộ phiếu món từ Firestore')
    );

    const unsubConfig = onSnapshot(doc(db, COLLECTIONS.STORE_CONFIG, 'public'), (snap) => {
      if (snap.exists() && snap.data().kitchenConfig) {
        setRemoteKitchenConfig(snap.data().kitchenConfig);
      }
    });

    const unsubMenu = subscribeMenuItems((items) => {
      if (items.length > 0) setMenuItems(items);
    });

    return () => {
      unsubOrders();
      unsubConfig();
      unsubMenu();
    };
  }, [setMenuItems]);

  // Nguồn dữ liệu: Firestore thật hoặc store local khi chạy Demo
  const sourceOrders = useMemo(() => {
    const raw = isFirebaseConfigured ? remoteOrders : localOrders;
    return [...raw].sort((a, b) => toMillis(a.createdAt) - toMillis(b.createdAt));
  }, [remoteOrders, localOrders]);

  // Bảng tra cứu trạm chế biến theo menuItemId / tên món
  const menuStationMap = useMemo(() => {
    const map = {};
    for (const m of menuItems) {
      const station = normalizeStationValue(
        m.station || inferStationFromCategory(m.categoryId || m.category)
      );
      if (m.id) map[m.id] = station;
      if (m.name) map[m.name] = station;
    }
    return map;
  }, [menuItems]);

  const getItemStation = (item) =>
    item.station
      ? normalizeStationValue(item.station)
      : menuStationMap[item.menuItemId || item.id] ||
        menuStationMap[item.name] ||
        KITCHEN_STATION.DRINK;

  // Tách danh sách món đang làm (CONFIRMED / PREPARING) và mục Vừa xong (READY)
  const { activeTickets, readyItems } = useMemo(() => {
    const tickets = [];
    const done = [];

    for (const order of sourceOrders) {
      const items = Array.isArray(order.items) ? order.items : [];
      const orderActive = [];

      items.forEach((it, idx) => {
        const itemKey = it.itemKey || `${order.id}-${idx}`;
        const status = String(it.status || order.status || ORDER_STATUS.PENDING).toUpperCase();
        const station = getItemStation(it);
        const enriched = {
          ...it,
          itemKey,
          status,
          station,
          qty: Number(it.qty ?? it.quantity ?? 1),
          orderId: order.id,
          tableName: order.tableName || `Bàn ${order.tableId || ''}`,
          batchNumber: order.batchNumber || 1,
          createdAt: order.createdAt,
        };

        if (status === ORDER_STATUS.CONFIRMED || status === ORDER_STATUS.PREPARING) {
          if (
            !kitchenConfig.enableStations ||
            stationFilter === 'ALL' ||
            station === stationFilter
          ) {
            orderActive.push(enriched);
          }
        } else if (status === ORDER_STATUS.READY) {
          done.push(enriched);
        }
      });

      if (orderActive.length > 0) {
        tickets.push({
          id: order.id,
          tableName: order.tableName || `Bàn ${order.tableId || ''}`,
          batchNumber: order.batchNumber || 1,
          createdAt: order.createdAt,
          waitMin: Math.max(0, Math.floor((nowMs - toMillis(order.createdAt)) / 60000)),
          items: orderActive,
        });
      }
    }

    return { activeTickets: tickets, readyItems: done };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourceOrders, menuStationMap, kitchenConfig.enableStations, stationFilter, nowMs]);

  // Phát âm báo khi có phiếu mới xuất hiện
  useEffect(() => {
    const currentIds = new Set(activeTickets.map((t) => t.id));
    if (!didInitialLoadRef.current) {
      seenOrderIdsRef.current = currentIds;
      didInitialLoadRef.current = true;
      return;
    }

    let hasNew = false;
    currentIds.forEach((id) => {
      if (!seenOrderIdsRef.current.has(id)) {
        hasNew = true;
      }
    });
    seenOrderIdsRef.current = currentIds;

    if (hasNew && soundEnabled) {
      playNewOrderChime(audioCtxRef.current);
      toast('Có phiếu món mới xuống bếp!', { icon: '🔔' });
    }
  }, [activeTickets, soundEnabled]);

  const handleToggleSound = () => {
    if (!soundEnabled) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx && !audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      playNewOrderChime(audioCtxRef.current);
      setSoundEnabled(true);
      toast.success('Đã bật âm báo đơn mới');
    } else {
      setSoundEnabled(false);
      toast('Đã tắt âm báo');
    }
  };

  // Cập nhật trạng thái 1 món (Firestore Transaction hoặc local Demo fallback)
  const applyLocalItemUpdate = (orderId, itemKey, nextStatus, cancelReasonText = null) => {
    useSessionStore.setState((state) => ({
      orders: state.orders.map((order) => {
        if (order.id !== orderId) return order;
        const nextItems = (order.items || []).map((item, idx) => {
          const key = item.itemKey || `${order.id}-${idx}`;
          if (key !== itemKey) return item;
          return {
            ...item,
            status: nextStatus,
            cancelReason:
              nextStatus === ORDER_STATUS.CANCELLED
                ? cancelReasonText
                : item.cancelReason ?? null,
          };
        });
        return {
          ...order,
          items: nextItems,
          activeStatuses: extractActiveStatuses(nextItems),
        };
      }),
    }));
  };

  const handleTransitionItem = async (item, nextStatus, { allowUndo = false, reason = '' } = {}) => {
    if (
      !canTransitionOrderStatus(item.status, nextStatus, {
        touchMode: kitchenConfig.touchMode,
        allowUndo,
      })
    ) {
      toast.error(`Không thể chuyển ${item.status} → ${nextStatus}`);
      return;
    }

    const opKey = `${item.orderId}:${item.itemKey}`;
    setBusyKey(opKey);
    try {
      if (isFirebaseConfigured) {
        await updateOrderItemStatus(item.orderId, item.itemKey, nextStatus, {
          touchMode: kitchenConfig.touchMode,
          allowUndo,
          cancelReason: reason,
        });
      } else {
        applyLocalItemUpdate(item.orderId, item.itemKey, nextStatus, reason.trim() || null);
      }

      if (allowUndo) {
        toast.success(`Đã hoàn tác "${item.name}" về bếp`);
      } else if (nextStatus === ORDER_STATUS.PREPARING) {
        toast.success(`${item.tableName}: Bắt đầu làm "${item.name}"`);
      } else if (nextStatus === ORDER_STATUS.READY) {
        toast.success(`${item.tableName}: Đã xong "${item.name}"`);
      } else if (nextStatus === ORDER_STATUS.CANCELLED) {
        toast.success(`Đã hủy "${item.name}": ${reason.trim()}`);
      }
    } catch (err) {
      toast.error(err?.message || 'Không thể cập nhật trạng thái món');
    } finally {
      setBusyKey(null);
    }
  };

  const handleConfirmCancel = async (e) => {
    e.preventDefault();
    if (!cancelTarget || !cancelReason.trim()) return;
    await handleTransitionItem(cancelTarget, ORDER_STATUS.CANCELLED, {
      reason: cancelReason.trim(),
    });
    setCancelTarget(null);
    setCancelReason('');
  };

  const handleToggleMenuStock = async (menuItem) => {
    const nextAvailable = !(menuItem.isAvailable !== false && menuItem.available !== false);
    toggleAvailability(menuItem.id);
    if (isFirebaseConfigured) {
      try {
        await toggleMenuItemAvailability(menuItem.id, nextAvailable);
      } catch {
        toggleAvailability(menuItem.id);
        toast.error('Không thể cập nhật trạng thái hết món lên Firestore');
        return;
      }
    }
    toast.success(`${menuItem.name}: ${nextAvailable ? 'Đã mở bán lại' : 'Đã báo Hết hàng'}`);
  };

  // Bảng gom mẻ (theo menuItemId + size theo FR-09.4)
  const batchSummary = useMemo(() => {
    const grouped = {};
    for (const ticket of activeTickets) {
      for (const it of ticket.items) {
        const sizeLabel = it.size ? ` (${it.size})` : '';
        const key = `${it.menuItemId || it.name}__${it.size || 'default'}`;
        if (!grouped[key]) {
          grouped[key] = { label: `${it.name}${sizeLabel}`, qty: 0 };
        }
        grouped[key].qty += it.qty;
      }
    }
    return Object.values(grouped);
  }, [activeTickets]);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#1B4332]">Màn hình Điều phối Bếp (KDS)</h1>
          <p className="text-sm text-slate-600">
            Chế độ:{' '}
            <span className="font-semibold text-[#1B4332]">
              {kitchenConfig.touchMode === KDS_TOUCH_MODE.ONE_TAP ? '1 chạm' : '2 chạm'}
            </span>{' '}
            • Phiếu FIFO • Cảnh báo {kitchenConfig.warnMinutes}p / {kitchenConfig.criticalMinutes}p
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleToggleSound}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
              soundEnabled
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                : 'border-[#1B4332]/20 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            {soundEnabled ? 'Âm báo: BẬT' : 'Bật âm thanh'}
          </button>

          {kitchenConfig.enableStations && (
            <div className="flex gap-1 rounded-xl border border-[#1B4332]/20 bg-white p-1 text-xs font-semibold">
              {[
                { id: 'ALL', label: 'Tất cả' },
                { id: KITCHEN_STATION.DRINK, label: 'Quầy nước' },
                { id: KITCHEN_STATION.KITCHEN, label: 'Bếp nóng' },
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setStationFilter(st.id)}
                  className={`rounded-lg px-3 py-1.5 transition-colors ${
                    stationFilter === st.id
                      ? 'bg-[#1B4332] text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bảng gom mẻ chế biến (FR-09.4) */}
      {kitchenConfig.enableBatching && (
        <div className="rounded-2xl border border-[#1B4332]/15 bg-white p-4 shadow-xs">
          <div className="mb-2 flex items-center gap-2 text-sm font-bold text-[#1B4332]">
            <Layers className="h-4 w-4" />
            Bảng gom mẻ chế biến (theo món & size đang chờ/làm)
          </div>
          {batchSummary.length === 0 ? (
            <p className="text-xs text-slate-400">Hiện không có món nào đang chờ chế biến.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {batchSummary.map((entry) => (
                <span
                  key={entry.label}
                  className="rounded-xl border border-[#E9B44C] bg-[#E9B44C]/15 px-3 py-1 text-xs font-bold text-[#1A2E22]"
                >
                  {entry.label}: <span className="text-[#1B4332]">x{entry.qty}</span>
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Danh sách phiếu món FIFO */}
      {activeTickets.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          Hiện chưa có phiếu món nào ở trạng thái Chờ làm / Đang làm.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {activeTickets.map((ticket) => {
            const isCritical = ticket.waitMin >= kitchenConfig.criticalMinutes;
            const isWarn = !isCritical && ticket.waitMin >= kitchenConfig.warnMinutes;
            const borderClass = isCritical
              ? 'border-red-400 ring-1 ring-red-200'
              : isWarn
              ? 'border-amber-400 ring-1 ring-amber-200'
              : 'border-[#1B4332]/15';

            return (
              <div
                key={ticket.id}
                className={`flex flex-col rounded-2xl border bg-white p-4 shadow-xs ${borderClass}`}
              >
                <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2">
                  <div>
                    <span className="text-base font-bold text-[#1B4332]">{ticket.tableName}</span>
                    <span className="ml-2 text-xs text-slate-400">
                      Đợt #{ticket.batchNumber} • {formatTime(ticket.createdAt)}
                    </span>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      isCritical
                        ? 'bg-red-100 text-red-700'
                        : isWarn
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    <Clock className="h-3 w-3" />
                    {ticket.waitMin}p
                  </span>
                </div>

                <ul className="space-y-2.5 text-sm">
                  {ticket.items.map((it) => {
                    const opKey = `${it.orderId}:${it.itemKey}`;
                    const isBusy = busyKey === opKey;
                    const needsStart =
                      kitchenConfig.touchMode === KDS_TOUCH_MODE.TWO_TAP &&
                      it.status === ORDER_STATUS.CONFIRMED;
                    const nextStatus = needsStart ? ORDER_STATUS.PREPARING : ORDER_STATUS.READY;

                    return (
                      <li key={opKey} className="rounded-xl bg-[#F9F6EE]/80 p-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900">
                              {it.name}
                              {it.size && (
                                <span className="ml-1 text-xs font-bold text-[#1B4332]">
                                  ({it.size})
                                </span>
                              )}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {[
                                it.sugar ? `Đường ${it.sugar}` : '',
                                it.ice || '',
                                Array.isArray(it.toppings) && it.toppings.length > 0
                                  ? `Topping: ${it.toppings.map((t) => t.name || t).join(', ')}`
                                  : '',
                              ]
                                .filter(Boolean)
                                .join(' • ')}
                            </p>
                            {it.note && (
                              <p className="mt-0.5 text-xs font-semibold text-amber-700">
                                Ghi chú: {it.note}
                              </p>
                            )}
                          </div>
                          <div className="flex shrink-0 flex-col items-end gap-1">
                            <span className="text-sm font-bold text-[#1B4332]">x{it.qty}</span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                it.status === ORDER_STATUS.PREPARING
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-slate-200 text-slate-700'
                              }`}
                            >
                              {it.status === ORDER_STATUS.PREPARING ? 'Đang làm' : 'Chờ làm'}
                            </span>
                          </div>
                        </div>

                        <div className="mt-2 flex gap-1.5">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleTransitionItem(it, nextStatus)}
                            className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#1B4332] py-1.5 text-xs font-semibold text-white hover:bg-[#143326] disabled:opacity-50"
                          >
                            {needsStart ? (
                              <>
                                <Flame className="h-3.5 w-3.5" />
                                Bắt đầu làm
                              </>
                            ) : (
                              <>
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Đã xong
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setCancelTarget(it)}
                            className="inline-flex items-center justify-center rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                            title="Hủy món kèm lý do"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      )}

      {/* Mục Vừa xong + Nút Hoàn tác (Undo) luôn bật theo BR-03 */}
      {readyItems.length > 0 && (
        <div className="rounded-2xl border border-[#1B4332]/15 bg-white p-4 shadow-xs">
          <p className="mb-2 text-sm font-bold text-[#1B4332]">
            Vừa xong (chờ Phục vụ mang ra — có thể hoàn tác nếu bấm nhầm)
          </p>
          <div className="flex flex-wrap gap-2">
            {readyItems.map((it) => {
              const undoTarget =
                kitchenConfig.touchMode === KDS_TOUCH_MODE.ONE_TAP
                  ? ORDER_STATUS.CONFIRMED
                  : ORDER_STATUS.PREPARING;
              const opKey = `${it.orderId}:${it.itemKey}`;
              return (
                <div
                  key={opKey}
                  className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs"
                >
                  <span className="font-semibold text-emerald-900">
                    {it.tableName}: {it.name} x{it.qty}
                  </span>
                  <button
                    type="button"
                    disabled={busyKey === opKey}
                    onClick={() => handleTransitionItem(it, undoTarget, { allowUndo: true })}
                    className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-0.5 font-semibold text-[#1B4332] shadow-xs hover:bg-slate-50 disabled:opacity-50"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Hoàn tác
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Báo hết món nhanh (luôn bật) */}
      <div className="rounded-2xl border border-[#1B4332]/15 bg-white p-4 shadow-xs">
        <div className="mb-3 flex items-center gap-2 text-sm font-bold text-[#1B4332]">
          <Ban className="h-4 w-4" />
          Báo hết món nhanh (đồng bộ tức thì lên Menu khách)
        </div>
        <div className="flex flex-wrap gap-2">
          {menuItems.map((m) => {
            const available = m.isAvailable !== false && m.available !== false;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => handleToggleMenuStock(m)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                  available
                    ? 'border border-slate-200 bg-[#F9F6EE] text-[#1B4332] hover:bg-slate-100'
                    : 'bg-red-100 text-red-700 line-through'
                }`}
              >
                {m.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Modal nhập lý do hủy món (BR-04) */}
      {cancelTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl">
            <h3 className="text-lg font-bold text-red-600">
              Hủy món — {cancelTarget.tableName}
            </h3>
            <p className="mt-1 text-xs text-slate-600">
              Món: <span className="font-semibold">{cancelTarget.name} x{cancelTarget.qty}</span>.
              Vui lòng nhập lý do hủy để hiển thị cho Khách & Nhân viên:
            </p>
            <form onSubmit={handleConfirmCancel} className="mt-3 space-y-3 text-sm">
              <input
                type="text"
                required
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="VD: Hết nguyên liệu đột xuất..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-red-500"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setCancelTarget(null);
                    setCancelReason('');
                  }}
                  className="rounded-xl border border-slate-200 px-4 py-2 font-medium text-slate-600"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-red-600 px-4 py-2 font-semibold text-white hover:bg-red-700"
                >
                  Xác nhận hủy
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
