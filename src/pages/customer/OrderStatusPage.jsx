import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, Bell, CreditCard, XCircle } from 'lucide-react';
import { useSessionStore } from '../../store/sessionStore';
import { StatusBadge } from '../../components';
import { ORDER_STATUS } from '../../data/mockData';

export default function OrderStatusPage() {
  const { tableId = '1' } = useParams();
  const { orders } = useSessionStore();
  const [cancelledIds, setCancelledIds] = useState([]);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  const tableOrders = orders.filter(
    (o) => o.tableId === tableId && !cancelledIds.includes(o.id)
  );
  const getOrderTotal = (o) =>
    o.total ??
    o.items?.reduce(
      (sum, i) => sum + Number(i.price || 0) * Number(i.quantity || 1),
      0
    ) ??
    0;

  const totalBill = tableOrders.reduce((s, o) => s + getOrderTotal(o), 0);

  const handleAction = (label) => {
    if (cooldown > 0) return;
    setCooldown(60);
    toast.success(`Đã gửi yêu cầu "${label}" tới nhân viên!`);
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-6">
      <div className="mb-5 flex items-center justify-between">
        <Link
          to={`/order/${tableId}`}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1B4332] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại thực đơn
        </Link>
        <span className="rounded-full bg-[#1B4332] px-3 py-1 text-xs font-semibold text-white">
          Bàn {tableId}
        </span>
      </div>

      {/* Nút Gọi nhân viên & Yêu cầu thanh toán (Cooldown 60s) */}
      <div className="mb-6 grid grid-cols-2 gap-3">
        <button
          type="button"
          disabled={cooldown > 0}
          onClick={() => handleAction('Gọi nhân viên')}
          className="inline-flex items-center justify-center gap-2 rounded-2xl border border-[#1B4332]/25 bg-white py-3 text-xs font-bold text-[#1B4332] shadow-xs hover:bg-[#F9F6EE] disabled:opacity-50"
        >
          <Bell className="h-4 w-4" />
          {cooldown > 0 ? `Chờ ${cooldown}s` : 'Gọi nhân viên'}
        </button>
        <button
          type="button"
          disabled={cooldown > 0}
          onClick={() => handleAction('Yêu cầu thanh toán')}
          className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#1B4332] py-3 text-xs font-bold text-white shadow-xs hover:bg-[#143326] disabled:opacity-50"
        >
          <CreditCard className="h-4 w-4" />
          {cooldown > 0 ? `Chờ ${cooldown}s` : 'Yêu cầu thanh toán'}
        </button>
      </div>

      <h1 className="mb-4 text-xl font-bold text-[#1B4332]">Theo dõi đơn hàng</h1>

      {tableOrders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#1B4332]/25 bg-white p-8 text-center">
          <p className="text-sm text-slate-500">Chưa có đơn hàng nào cho bàn này.</p>
          <Link
            to={`/order/${tableId}`}
            className="mt-3 inline-block rounded-xl bg-[#1B4332] px-4 py-2 text-xs font-semibold text-white"
          >
            Chọn món ngay
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {tableOrders.map((order, idx) => (
            <div
              key={order.id}
              className="rounded-2xl border border-[#1B4332]/15 bg-white p-4 shadow-xs"
            >
              <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2">
                <div>
                  <span className="font-bold text-[#1B4332]">
                    Lần gọi {tableOrders.length - idx} • {order.id}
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
                <StatusBadge status={order.status} />
              </div>

              <ul className="space-y-2 text-sm">
                {order.items.map((item, i) => (
                  <li key={i} className="flex justify-between gap-2">
                    <div>
                      <span className="text-slate-700">
                        {item.name} x{item.quantity}
                      </span>
                      {item.note && (
                        <p className="text-xs italic text-amber-700">
                          Ghi chú: {item.note}
                        </p>
                      )}
                    </div>
                    <span className="font-semibold text-slate-900">
                      {(item.price * item.quantity).toLocaleString('vi-VN')}đ
                    </span>
                  </li>
                ))}
              </ul>

              <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2">
                <span className="font-bold text-[#1B4332]">
                  Tạm tính:{' '}
                  {(
                    order.total ??
                    order.items?.reduce(
                      (sum, i) => sum + Number(i.price || 0) * Number(i.quantity || 1),
                      0
                    ) ??
                    0
                  ).toLocaleString('vi-VN')}
                  đ
                </span>
                {order.status === ORDER_STATUS.PENDING && (
                  <button
                    type="button"
                    onClick={() => {
                      setCancelledIds((prev) => [...prev, order.id]);
                      toast.success(`Đã hủy đơn ${order.id}`);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Hủy đơn
                  </button>
                )}
              </div>
            </div>
          ))}

          <div className="rounded-2xl bg-[#1B4332] p-4 text-white">
            <div className="flex items-center justify-between text-sm">
              <span>Tổng tạm tính cả bàn</span>
              <span className="text-lg font-bold text-[#E9B44C]">
                {totalBill.toLocaleString('vi-VN')}đ
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
