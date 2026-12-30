import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  ArrowRightLeft,
  Bell,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CreditCard,
  UtensilsCrossed,
  X,
  XCircle,
} from 'lucide-react';
import { useSessionStore } from '../../store/sessionStore';
import { ORDER_STATUS } from '../../services/firestoreService';
import { SERVICE_REQUEST, TABLE_STATUS_V1 } from '../../services/sessionService';

const TABLE_COLOR_MAP = {
  [TABLE_STATUS_V1.AVAILABLE]: {
    label: 'Trống',
    card: 'border-emerald-200 bg-white hover:border-emerald-400',
    badge: 'bg-emerald-100 text-emerald-800',
    dot: 'bg-emerald-500',
  },
  [TABLE_STATUS_V1.OCCUPIED]: {
    label: 'Đang phục vụ',
    card: 'border-sky-300 bg-sky-50/40 hover:border-sky-500',
    badge: 'bg-sky-100 text-sky-800',
    dot: 'bg-sky-500',
  },
  [TABLE_STATUS_V1.ASSISTANCE]: {
    label: 'Gọi hỗ trợ',
    card: 'border-amber-400 bg-amber-50/70 ring-2 ring-amber-300/60',
    badge: 'bg-amber-200 text-amber-900',
    dot: 'bg-amber-500',
  },
  [TABLE_STATUS_V1.PAYMENT_REQUESTED]: {
    label: 'Chờ thanh toán',
    card: 'border-rose-400 bg-rose-50/70 ring-2 ring-rose-300/60',
    badge: 'bg-rose-200 text-rose-900',
    dot: 'bg-rose-500',
  },
};

export default function TableMapPOSPage() {
  const {
    tables,
    sessions,
    orders,
    subscribeFirestoreRealtime,
    approveFirstOrder,
    rejectPendingOrders,
    resolveTableRequest,
    markItemServed,
    transferOrMergeTable,
  } = useSessionStore();

  const [selectedTableId, setSelectedTableId] = useState(null);
  const [collapsedAreas, setCollapsedAreas] = useState({});
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [targetTableId, setTargetTableId] = useState('');

  // Lắng nghe Firestore real-time (tables + sessions + orders)
  useEffect(() => {
    return subscribeFirestoreRealtime();
  }, [subscribeFirestoreRealtime]);

  const areas = useMemo(() => {
    const unique = Array.from(new Set(tables.map((t) => t.area || 'Khu vực chung')));
    return unique;
  }, [tables]);

  const enrichedTables = useMemo(() => {
    return tables.map((table) => {
      const session = table.activeSessionId
        ? sessions.find((s) => s.id === table.activeSessionId)
        : null;
      const tableOrders = session
        ? orders.filter((o) => o.sessionId === session.id)
        : [];
      const activeItems = tableOrders.flatMap((o) =>
        (o.items || [])
          .filter((i) => i.status !== ORDER_STATUS.CANCELLED)
          .map((i) => ({ ...i, orderId: o.id, batchNumber: o.batchNumber }))
      );
      const pendingItems = activeItems.filter((i) => i.status === ORDER_STATUS.PENDING);
      const readyItems = activeItems.filter((i) => i.status === ORDER_STATUS.READY);
      const billTotal = activeItems.reduce(
        (sum, i) => sum + Number(i.unitPrice ?? i.price ?? 0) * Number(i.qty ?? i.quantity ?? 1),
        0
      );
      const pendingRequests = Array.isArray(table.pendingRequests) ? table.pendingRequests : [];
      const normalizedStatus = TABLE_COLOR_MAP[table.status]
        ? table.status
        : table.activeSessionId
        ? TABLE_STATUS_V1.OCCUPIED
        : TABLE_STATUS_V1.AVAILABLE;

      return {
        ...table,
        normalizedStatus,
        session,
        activeItems,
        pendingItems,
        readyItems,
        billTotal,
        pendingRequests,
      };
    });
  }, [tables, sessions, orders]);

  const selectedTable = useMemo(
    () => enrichedTables.find((t) => String(t.id) === String(selectedTableId)) || null,
    [enrichedTables, selectedTableId]
  );

  const counts = useMemo(() => {
    const map = {
      ALL: enrichedTables.length,
      [TABLE_STATUS_V1.AVAILABLE]: 0,
      [TABLE_STATUS_V1.OCCUPIED]: 0,
      [TABLE_STATUS_V1.ASSISTANCE]: 0,
      [TABLE_STATUS_V1.PAYMENT_REQUESTED]: 0,
    };
    for (const t of enrichedTables) {
      map[t.normalizedStatus] = (map[t.normalizedStatus] || 0) + 1;
    }
    return map;
  }, [enrichedTables]);

  const openTable = (table) => {
    setSelectedTableId(table.id);
    setTargetTableId('');
  };

  const handleApproveFirstOrder = async () => {
    if (!selectedTable?.session) return;
    await approveFirstOrder(selectedTable.session.id);
    toast.success(`Đã duyệt đơn đầu phiên cho ${selectedTable.name} — Đã chuyển xuống bếp!`);
  };

  const handleRejectPending = async () => {
    if (!selectedTable?.session) return;
    await rejectPendingOrders(selectedTable.session.id, selectedTable.id);
    toast.success(`Đã từ chối đơn PENDING của ${selectedTable.name}`);
  };

  const handleMarkServed = async (orderId, itemKey, itemName) => {
    await markItemServed(orderId, itemKey);
    toast.success(`Đã phục vụ: ${itemName}`);
  };

  const handleResolveCallStaff = async () => {
    if (!selectedTable) return;
    await resolveTableRequest(selectedTable.id, SERVICE_REQUEST.CALL_STAFF);
    toast.success(`Đã xử lý yêu cầu gọi nhân viên tại ${selectedTable.name}`);
  };

  const handleMoveOrMerge = async (mode) => {
    if (!selectedTable || !targetTableId) return;
    try {
      await transferOrMergeTable(selectedTable.id, targetTableId, mode);
      const target = tables.find((t) => String(t.id) === String(targetTableId));
      toast.success(
        `Đã ${mode === 'move' ? 'chuyển' : 'gộp'} ${selectedTable.name} sang ${
          target?.name || `Bàn ${targetTableId}`
        }`
      );
      setSelectedTableId(null);
    } catch (err) {
      toast.error(err?.message || 'Không thể chuyển/gộp bàn.');
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      {/* Header & Thanh lọc 4 màu trạng thái */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-extrabold text-[#1B4332]">Sơ đồ bàn Phục vụ (Table Map)</h1>
          <p className="text-xs text-slate-500">
            Duyệt đơn đầu phiên, xử lý gọi hỗ trợ, xác nhận đã phục vụ (SERVED) và chuyển/gộp bàn real-time
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { key: 'ALL', label: `Tất cả (${counts.ALL})` },
            {
              key: TABLE_STATUS_V1.AVAILABLE,
              label: `Trống (${counts[TABLE_STATUS_V1.AVAILABLE]})`,
              dot: 'bg-emerald-500',
            },
            {
              key: TABLE_STATUS_V1.OCCUPIED,
              label: `Đang phục vụ (${counts[TABLE_STATUS_V1.OCCUPIED]})`,
              dot: 'bg-sky-500',
            },
            {
              key: TABLE_STATUS_V1.ASSISTANCE,
              label: `Gọi hỗ trợ (${counts[TABLE_STATUS_V1.ASSISTANCE]})`,
              dot: 'bg-amber-500',
            },
            {
              key: TABLE_STATUS_V1.PAYMENT_REQUESTED,
              label: `Chờ thanh toán (${counts[TABLE_STATUS_V1.PAYMENT_REQUESTED]})`,
              dot: 'bg-rose-500',
            },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition ${
                statusFilter === tab.key
                  ? 'border-[#1B4332] bg-[#1B4332] text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {tab.dot && <span className={`h-2 w-2 rounded-full ${tab.dot}`} />}
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Sơ đồ bàn theo khu vực */}
      <div className="space-y-8">
        {areas.map((areaName) => {
          const tablesInArea = enrichedTables.filter(
            (t) =>
              (t.area || 'Khu vực chung') === areaName &&
              (statusFilter === 'ALL' || t.normalizedStatus === statusFilter)
          );
          if (tablesInArea.length === 0) return null;
          const isCollapsed = Boolean(collapsedAreas[areaName]);

          return (
            <section key={areaName}>
              <div className="mb-3 flex items-center justify-between border-b-2 border-[#1B4332] pb-1.5">
                <h2 className="text-base font-extrabold uppercase tracking-wide text-[#1B4332] sm:text-lg">
                  {areaName}
                </h2>
                <button
                  type="button"
                  onClick={() =>
                    setCollapsedAreas((prev) => ({ ...prev, [areaName]: !prev[areaName] }))
                  }
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  <span>{tablesInArea.length} bàn</span>
                  {isCollapsed ? (
                    <ChevronRight className="h-4 w-4 text-[#1B4332]" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-[#1B4332]" />
                  )}
                </button>
              </div>

              {!isCollapsed && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                  {tablesInArea.map((t) => {
                    const style = TABLE_COLOR_MAP[t.normalizedStatus];
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => openTable(t)}
                        className={`flex flex-col justify-between rounded-2xl border p-4 text-left shadow-2xs transition ${style.card}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="text-base font-extrabold text-slate-900">{t.name}</h3>
                            <p className="text-xs text-slate-500">{t.capacity} chỗ</p>
                          </div>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${style.badge}`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
                            {style.label}
                          </span>
                        </div>

                        <div className="mt-3 space-y-1.5">
                          {t.pendingItems.length > 0 && (
                            <div className="rounded-lg bg-amber-100 px-2 py-1 text-[11px] font-bold text-amber-900">
                              Chờ duyệt: {t.pendingItems.length} món PENDING
                            </div>
                          )}
                          {t.readyItems.length > 0 && (
                            <div className="rounded-lg bg-emerald-100 px-2 py-1 text-[11px] font-bold text-emerald-900">
                              Bếp xong: {t.readyItems.length} món chờ bưng
                            </div>
                          )}
                          {t.pendingRequests.includes(SERVICE_REQUEST.CALL_STAFF) && (
                            <div className="flex items-center gap-1 text-xs font-bold text-amber-800">
                              <Bell className="h-3.5 w-3.5" />
                              Khách gọi nhân viên
                            </div>
                          )}
                          {t.pendingRequests.includes(SERVICE_REQUEST.REQUEST_PAYMENT) && (
                            <div className="flex items-center gap-1 text-xs font-bold text-rose-700">
                              <CreditCard className="h-3.5 w-3.5" />
                              Khách yêu cầu tính tiền
                            </div>
                          )}
                        </div>

                        <div className="mt-3 flex items-center justify-between border-t border-slate-200/70 pt-2 text-xs">
                          <span className="text-slate-500">
                            {t.activeItems.length > 0 ? `${t.activeItems.length} món` : 'Chưa gọi món'}
                          </span>
                          <span className="font-extrabold text-[#1B4332]">
                            {t.billTotal.toLocaleString('vi-VN')}đ
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* Modal chi tiết bàn: Duyệt đơn, Gọi hỗ trợ, Đã phục vụ, Chuyển/Gộp bàn & POS */}
      {selectedTable && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
            <div className="flex items-center justify-between border-b border-slate-100 bg-[#1B4332] px-5 py-4 text-white">
              <div>
                <h3 className="text-lg font-extrabold">{selectedTable.name}</h3>
                <p className="text-xs text-emerald-100">
                  {selectedTable.area} • {TABLE_COLOR_MAP[selectedTable.normalizedStatus].label}
                  {selectedTable.session ? ` • Phiên ${selectedTable.session.id}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTableId(null)}
                aria-label="Đóng"
                className="flex h-11 w-11 items-center justify-center rounded-full text-white/80 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-5">
              {/* 1. Xử lý yêu cầu gọi nhân viên */}
              {selectedTable.pendingRequests.includes(SERVICE_REQUEST.CALL_STAFF) && (
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-3.5">
                  <div className="flex items-center gap-2 text-sm font-bold text-amber-900">
                    <Bell className="h-4 w-4" />
                    Khách đang gọi nhân viên hỗ trợ
                  </div>
                  <button
                    type="button"
                    onClick={handleResolveCallStaff}
                    className="min-h-[40px] rounded-xl bg-amber-500 px-3.5 text-xs font-extrabold text-white hover:bg-amber-600"
                  >
                    Đã xử lý
                  </button>
                </div>
              )}

              {/* 2. Duyệt đơn đầu phiên / Từ chối đơn ảo (BR-01) */}
              {selectedTable.pendingItems.length > 0 && (
                <div className="rounded-2xl border border-[#E9B44C] bg-[#E9B44C]/15 p-4">
                  <p className="text-sm font-extrabold text-slate-900">
                    Có {selectedTable.pendingItems.length} món PENDING chờ xác thực tại bàn
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Kiểm tra có khách ngồi thật tại bàn trước khi duyệt chuyển xuống bếp (KDS).
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleApproveFirstOrder}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#1B4332] px-4 text-xs font-bold text-white hover:bg-[#143326]"
                    >
                      <CheckCircle2 className="h-4 w-4 text-[#E9B44C]" />
                      Duyệt đơn xuống bếp
                    </button>
                    <button
                      type="button"
                      onClick={handleRejectPending}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-red-300 bg-white px-4 text-xs font-bold text-red-600 hover:bg-red-50"
                    >
                      <XCircle className="h-4 w-4" />
                      Từ chối đơn ảo
                    </button>
                  </div>
                </div>
              )}

              {/* 3. Danh sách món trong phiên & nút Đã phục vụ (READY -> SERVED) */}
              <div>
                <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">
                  Danh sách món trong phiên ({selectedTable.activeItems.length})
                </h4>
                {selectedTable.activeItems.length === 0 ? (
                  <p className="rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500">
                    Bàn chưa có món nào.
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-100">
                    {selectedTable.activeItems.map((item) => {
                      const qty = Number(item.qty ?? item.quantity ?? 1);
                      const unit = Number(item.unitPrice ?? item.price ?? 0);
                      return (
                        <li
                          key={`${item.orderId}-${item.itemKey}`}
                          className="flex items-center justify-between gap-2 p-3 text-sm"
                        >
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900">
                              {qty}× {item.name}
                              {item.size ? ` (${item.size})` : ''}{' '}
                              <span className="ml-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                                {item.status}
                              </span>
                            </p>
                            {item.note && (
                              <p className="text-xs italic text-amber-700">Ghi chú: {item.note}</p>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-[#1B4332]">
                              {(unit * qty).toLocaleString('vi-VN')}đ
                            </span>
                            {item.status === ORDER_STATUS.READY && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleMarkServed(item.orderId, item.itemKey, item.name)
                                }
                                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-emerald-600 px-2.5 text-xs font-bold text-white hover:bg-emerald-700"
                              >
                                <UtensilsCrossed className="h-3.5 w-3.5" />
                                Đã phục vụ
                              </button>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              {/* 4. Chuyển bàn & Gộp bàn */}
              {selectedTable.session && (
                <div className="rounded-2xl border border-slate-200 p-4">
                  <div className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-600">
                    <ArrowRightLeft className="h-4 w-4 text-[#1B4332]" />
                    Chuyển bàn / Gộp bàn
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={targetTableId}
                      onChange={(e) => setTargetTableId(e.target.value)}
                      className="min-h-[44px] flex-1 rounded-xl border border-slate-200 px-3 text-sm"
                    >
                      <option value="">-- Chọn bàn đích --</option>
                      {enrichedTables
                        .filter((t) => String(t.id) !== String(selectedTable.id))
                        .map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name} ({TABLE_COLOR_MAP[t.normalizedStatus].label})
                          </option>
                        ))}
                    </select>
                    <button
                      type="button"
                      disabled={!targetTableId}
                      onClick={() => handleMoveOrMerge('move')}
                      className="min-h-[44px] rounded-xl border border-[#1B4332] px-3.5 text-xs font-bold text-[#1B4332] disabled:opacity-40"
                    >
                      Chuyển bàn
                    </button>
                    <button
                      type="button"
                      disabled={!targetTableId}
                      onClick={() => handleMoveOrMerge('merge')}
                      className="min-h-[44px] rounded-xl bg-sky-600 px-3.5 text-xs font-bold text-white disabled:opacity-40"
                    >
                      Gộp bàn
                    </button>
                  </div>
                </div>
              )}

              {/* 5. Tóm tắt tạm tính (Tách bạch với Thu ngân /cashier — Mục 13) */}
              {selectedTable.session && (
                <div className="rounded-2xl border border-[#1B4332]/20 bg-[#F9F6EE] p-4 space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-slate-600">Tạm tính phiên bàn</span>
                    <span className="text-base font-extrabold text-[#1B4332]">
                      {selectedTable.billTotal.toLocaleString('vi-VN')}đ
                    </span>
                  </div>
                  {selectedTable.pendingRequests.includes(SERVICE_REQUEST.REQUEST_PAYMENT) && (
                    <div className="flex items-center gap-2 rounded-xl bg-rose-100 px-3 py-2 text-xs font-bold text-rose-800">
                      <CreditCard className="h-4 w-4 shrink-0" />
                      <span>
                        Khách đang yêu cầu thanh toán — Thu ngân xử lý thu tiền & đóng phiên tại
                        màn hình Thu ngân (/cashier).
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
