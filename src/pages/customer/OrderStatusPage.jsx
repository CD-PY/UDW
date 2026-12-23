import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, Bell, CreditCard, Lock, XCircle } from 'lucide-react';
import { useSessionStore } from '../../store/sessionStore';
import { SERVICE_REQUEST, SESSION_STATUS } from '../../services/sessionService';
import { ORDER_STATUS } from '../../services/firestoreService';

const COOLDOWN_SECONDS = 60;

const ITEM_STATUS_UI = {
  [ORDER_STATUS.PENDING]: {
    label: 'Chờ xác nhận',
    cls: 'bg-amber-100 text-amber-800',
  },
  [ORDER_STATUS.CONFIRMED]: {
    label: 'Bếp đã nhận',
    cls: 'bg-sky-100 text-sky-800',
  },
  [ORDER_STATUS.PREPARING]: {
    label: 'Đang chế biến',
    cls: 'bg-indigo-100 text-indigo-800',
  },
  [ORDER_STATUS.READY]: {
    label: 'Đã xong — Chờ bưng',
    cls: 'bg-emerald-100 text-emerald-800',
  },
  [ORDER_STATUS.SERVED]: {
    label: 'Đã phục vụ',
    cls: 'bg-teal-100 text-teal-800',
  },
  [ORDER_STATUS.PAID]: {
    label: 'Đã thanh toán',
    cls: 'bg-slate-200 text-slate-700',
  },
  [ORDER_STATUS.CANCELLED]: {
    label: 'Đã hủy',
    cls: 'bg-red-100 text-red-700 line-through',
  },
};

function getRemainingFromTimestamp(tsValue, cooldownSeconds = COOLDOWN_SECONDS) {
  if (!tsValue) return 0;
  let ms = 0;
  if (typeof tsValue?.toMillis === 'function') {
    ms = tsValue.toMillis();
  } else if (typeof tsValue === 'string' || typeof tsValue === 'number') {
    ms = new Date(tsValue).getTime();
  }
  if (!ms || Number.isNaN(ms)) return 0;
  const left = Math.ceil((ms + cooldownSeconds * 1000 - Date.now()) / 1000);
  return left > 0 ? left : 0;
}

function getRemainingCooldown(key, serverTsValue = null) {
  let localLeft = 0;
  try {
    const until = Number(localStorage.getItem(key) || 0);
    const left = Math.ceil((until - Date.now()) / 1000);
    localLeft = left > 0 ? left : 0;
  } catch {
    localLeft = 0;
  }
  const serverLeft = getRemainingFromTimestamp(serverTsValue, COOLDOWN_SECONDS);
  return Math.max(localLeft, serverLeft);
}

export default function OrderStatusPage() {
  const { tableId = '1' } = useParams();
  const [searchParams] = useSearchParams();
  const tokenParam = searchParams.get('token') || '';

  const {
    tables,
    sessions,
    orders,
    currentUid,
    cancelOwnItem,
    sendServiceRequest,
    subscribeCustomerRealtime,
  } = useSessionStore();

  const staffCooldownKey = `udw_cd_staff_${tableId}`;
  const payCooldownKey = `udw_cd_pay_${tableId}`;

  const currentTable = useMemo(
    () => tables.find((t) => String(t.id) === String(tableId)),
    [tables, tableId]
  );

  const currentSession = useMemo(() => {
    if (currentTable?.activeSessionId) {
      return sessions.find((s) => s.id === currentTable.activeSessionId);
    }
    return sessions.find((s) => String(s.tableId) === String(tableId));
  }, [currentTable, sessions, tableId]);

  const [staffCooldown, setStaffCooldown] = useState(() =>
    getRemainingCooldown(staffCooldownKey, currentTable?.lastCallStaffAt)
  );
  const [payCooldown, setPayCooldown] = useState(() =>
    getRemainingCooldown(payCooldownKey, currentTable?.lastPaymentRequestAt)
  );

  // Lắng nghe Firestore real-time cho bàn, phiên và đơn hàng của phiên
  useEffect(() => {
    return subscribeCustomerRealtime(tableId, currentSession?.id);
  }, [tableId, currentSession?.id, subscribeCustomerRealtime]);

  useEffect(() => {
    const interval = setInterval(() => {
      setStaffCooldown(getRemainingCooldown(staffCooldownKey, currentTable?.lastCallStaffAt));
      setPayCooldown(getRemainingCooldown(payCooldownKey, currentTable?.lastPaymentRequestAt));
    }, 1000);
    return () => clearInterval(interval);
  }, [
    staffCooldownKey,
    payCooldownKey,
    currentTable?.lastCallStaffAt,
    currentTable?.lastPaymentRequestAt,
  ]);

  const tableOrders = useMemo(() => {
    const list = currentSession
      ? orders.filter((o) => o.sessionId === currentSession.id)
      : orders.filter((o) => String(o.tableId) === String(tableId));
    return [...list].sort((a, b) => Number(b.batchNumber || 0) - Number(a.batchNumber || 0));
  }, [orders, currentSession, tableId]);

  const allNonCancelledItems = useMemo(
    () =>
      tableOrders.flatMap((o) =>
        (o.items || []).filter((i) => i.status !== ORDER_STATUS.CANCELLED)
      ),
    [tableOrders]
  );

  const totalBill = useMemo(
    () =>
      allNonCancelledItems.reduce(
        (sum, i) => sum + Number(i.unitPrice ?? i.price ?? 0) * Number(i.qty ?? i.quantity ?? 1),
        0
      ),
    [allNonCancelledItems]
  );

  const isClosed = currentSession?.status === SESSION_STATUS.CLOSED;

  const handleServiceAction = async (type, label, storageKey, setSeconds) => {
    if (getRemainingCooldown(storageKey) > 0) return;
    const res = await sendServiceRequest(tableId, type, COOLDOWN_SECONDS);
    if (!res.ok) {
      if (res.remainingSeconds) {
        try {
          localStorage.setItem(storageKey, String(Date.now() + res.remainingSeconds * 1000));
        } catch {
          // ignore storage errors
        }
        setSeconds(res.remainingSeconds);
      }
      toast.error(res.message || 'Không thể gửi yêu cầu lúc này.');
      return;
    }

    try {
      localStorage.setItem(storageKey, String(Date.now() + COOLDOWN_SECONDS * 1000));
    } catch {
      // ignore storage errors
    }
    setSeconds(COOLDOWN_SECONDS);
    toast.success(`Đã gửi "${label}" tới nhân viên phục vụ!`);
  };

  const handleCancelItem = async (orderId, item) => {
    try {
      await cancelOwnItem(orderId, item.itemKey, 'Khách tự hủy');
      toast.success(`Đã hủy món "${item.name}"`);
    } catch (err) {
      toast.error(err?.message || 'Không thể hủy món này.');
    }
  };

  const menuUrl = `/order/${tableId}${tokenParam ? `?token=${encodeURIComponent(tokenParam)}` : ''}`;

  return (
    <div className="mx-auto min-h-screen max-w-md bg-[#F9F6EE] px-4 py-5 pb-20 sm:max-w-2xl">
      <div className="mb-4 flex items-center justify-between">
        <Link
          to={menuUrl}
          className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-bold text-[#1B4332] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại thực đơn
        </Link>
        <span className="rounded-full bg-[#1B4332] px-3 py-1 text-xs font-bold text-white">
          {currentTable?.name || `Bàn ${tableId}`}
        </span>
      </div>

      {/* Nút Gọi nhân viên & Yêu cầu thanh toán (Cooldown 60s độc lập) */}
      {!isClosed && (
        <div className="mb-5 grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={staffCooldown > 0}
            onClick={() =>
              handleServiceAction(
                SERVICE_REQUEST.CALL_STAFF,
                'Gọi nhân viên',
                staffCooldownKey,
                setStaffCooldown
              )
            }
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-[#1B4332]/25 bg-white px-3 text-xs font-bold text-[#1B4332] shadow-2xs hover:bg-slate-50 disabled:opacity-50"
          >
            <Bell className="h-4 w-4" />
            {staffCooldown > 0 ? `Gọi lại (${staffCooldown}s)` : 'Gọi nhân viên'}
          </button>

          <button
            type="button"
            disabled={payCooldown > 0}
            onClick={() =>
              handleServiceAction(
                SERVICE_REQUEST.REQUEST_PAYMENT,
                'Yêu cầu thanh toán',
                payCooldownKey,
                setPayCooldown
              )
            }
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-[#1B4332] px-3 text-xs font-bold text-white shadow-2xs hover:bg-[#143326] disabled:opacity-50"
          >
            <CreditCard className="h-4 w-4 text-[#E9B44C]" />
            {payCooldown > 0 ? `Chờ (${payCooldown}s)` : 'Yêu cầu thanh toán'}
          </button>
        </div>
      )}

      {/* Thông báo phiên đã thanh toán */}
      {isClosed && (
        <div className="mb-5 rounded-2xl bg-emerald-900 p-4 text-white">
          <p className="text-sm font-bold">Phiên bàn đã thanh toán xong</p>
          <p className="text-xs text-emerald-100">Cảm ơn quý khách đã dùng bữa tại quán.</p>
        </div>
      )}

      <div className="mb-3 flex items-center justify-between">
        <h1 className="text-lg font-extrabold text-[#1B4332]">Theo dõi đơn theo đợt</h1>
        <span className="text-xs font-semibold text-slate-500">
          {tableOrders.length} đợt gọi món
        </span>
      </div>

      {tableOrders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#1B4332]/25 bg-white p-8 text-center">
          <p className="text-sm text-slate-500">Chưa có món nào được gọi trong phiên bàn này.</p>
          <Link
            to={menuUrl}
            className="mt-4 inline-flex min-h-[44px] items-center rounded-xl bg-[#1B4332] px-5 text-xs font-bold text-white"
          >
            Chọn món ngay
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {tableOrders.map((order, idx) => {
            const batchLabel = order.batchNumber || tableOrders.length - idx;
            const batchTotal = (order.items || []).reduce((sum, i) => {
              if (i.status === ORDER_STATUS.CANCELLED) return sum;
              return sum + Number(i.unitPrice ?? i.price ?? 0) * Number(i.qty ?? i.quantity ?? 1);
            }, 0);

            return (
              <section
                key={order.id}
                className="rounded-2xl border border-[#1B4332]/15 bg-white p-4 shadow-2xs"
              >
                <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2">
                  <div>
                    <span className="text-sm font-extrabold text-[#1B4332]">
                      Đợt {batchLabel} • {order.id}
                    </span>
                    <span className="ml-2 text-xs text-slate-400">
                      {order.createdAt
                        ? new Date(order.createdAt).toLocaleTimeString('vi-VN', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : ''}
                    </span>
                  </div>
                  <span className="text-xs font-bold text-slate-700">
                    {batchTotal.toLocaleString('vi-VN')}đ
                  </span>
                </div>

                <ul className="divide-y divide-slate-100">
                  {(order.items || []).map((item, i) => {
                    const statusKey = String(item.status || order.status || 'PENDING').toUpperCase();
                    const badge = ITEM_STATUS_UI[statusKey] || {
                      label: statusKey,
                      cls: 'bg-slate-100 text-slate-700',
                    };
                    const qty = Number(item.qty ?? item.quantity ?? 1);
                    const unit = Number(item.unitPrice ?? item.price ?? 0);
                    const canSelfCancel =
                      statusKey === ORDER_STATUS.PENDING &&
                      !isClosed &&
                      (!order.createdByUid || !currentUid || order.createdByUid === currentUid);

                    return (
                      <li key={item.itemKey || i} className="py-3 first:pt-0 last:pb-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`text-sm font-bold ${
                                  statusKey === ORDER_STATUS.CANCELLED
                                    ? 'text-slate-400 line-through'
                                    : 'text-slate-900'
                                }`}
                              >
                                {qty}× {item.name}
                                {item.size ? ` (${item.size})` : ''}
                              </span>
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${badge.cls}`}
                              >
                                {badge.label}
                              </span>
                            </div>

                            {(item.sugar || item.ice || item.toppings?.length > 0) && (
                              <p className="mt-0.5 text-xs text-slate-500">
                                {[
                                  item.sugar ? `Đường ${item.sugar}` : null,
                                  item.ice || null,
                                  item.toppings?.length
                                    ? `Topping: ${item.toppings.map((t) => t.name).join(', ')}`
                                    : null,
                                ]
                                  .filter(Boolean)
                                  .join(' • ')}
                              </p>
                            )}

                            {item.note && (
                              <p className="mt-0.5 text-xs italic text-amber-700">
                                Ghi chú: {item.note}
                              </p>
                            )}
                          </div>

                          <div className="flex flex-col items-end gap-1.5">
                            <span className="text-sm font-bold text-slate-900">
                              {(unit * qty).toLocaleString('vi-VN')}đ
                            </span>

                            {canSelfCancel ? (
                              <button
                                type="button"
                                onClick={() => handleCancelItem(order.id, item)}
                                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-red-200 px-2.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                Hủy món
                              </button>
                            ) : statusKey !== ORDER_STATUS.CANCELLED &&
                              statusKey !== ORDER_STATUS.PAID ? (
                              <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                                <Lock className="h-3 w-3" />
                                Khóa hủy
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}

          <div className="rounded-2xl bg-[#1B4332] p-4 text-white shadow-sm">
            <div className="flex items-center justify-between text-sm">
              <span>Tổng tạm tính cả phiên bàn</span>
              <span className="text-lg font-extrabold text-[#E9B44C]">
                {totalBill.toLocaleString('vi-VN')}đ
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
