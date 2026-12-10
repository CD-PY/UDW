import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useSessionStore } from '../../store/sessionStore';
import { StatusBadge } from '../../components';

export default function OrderStatusPage() {
  const { tableId = '1' } = useParams();
  const orders = useSessionStore((s) => s.orders);

  const tableOrders = orders.filter((o) => o.tableId === String(tableId));

  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Trạng thái đơn hàng</h1>
          <p className="text-sm text-slate-500">Bàn {tableId}</p>
        </div>
        <Link
          to={`/order/${tableId}`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại thực đơn
        </Link>
      </div>

      {tableOrders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">
          Chưa có đơn hàng nào cho bàn này.
        </div>
      ) : (
        <div className="space-y-4">
          {tableOrders.map((order) => (
            <div
              key={order.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <span className="font-bold text-slate-900">{order.id}</span>
                  <span className="ml-2 text-xs text-slate-400">
                    {new Date(order.createdAt).toLocaleTimeString('vi-VN')}
                  </span>
                </div>
                <StatusBadge status={order.status} />
              </div>
              <ul className="mt-3 space-y-2 text-sm">
                {order.items.map((item, idx) => (
                  <li key={idx} className="flex justify-between text-slate-700">
                    <span>
                      {item.quantity}x {item.name}
                      {item.note && (
                        <span className="ml-1 text-xs text-slate-400">({item.note})</span>
                      )}
                    </span>
                    <span className="font-medium">
                      {(item.price * item.quantity).toLocaleString('vi-VN')}đ
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

