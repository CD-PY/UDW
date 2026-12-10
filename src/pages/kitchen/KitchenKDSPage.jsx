import toast from 'react-hot-toast';
import { ORDER_STATUS } from '../../data/mockData';
import { useSessionStore } from '../../store/sessionStore';
import { Button, StatusBadge } from '../../components';

export default function KitchenKDSPage() {
  const { orders, updateOrderStatus } = useSessionStore();

  const activeOrders = orders.filter((o) =>
    [ORDER_STATUS.PENDING, ORDER_STATUS.PREPARING, ORDER_STATUS.READY].includes(o.status)
  );

  const handleStatusChange = (orderId, nextStatus, label) => {
    updateOrderStatus(orderId, nextStatus);
    toast.success(`Đơn ${orderId}: ${label}`);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Màn hình Bếp / Pha chế (KDS)</h1>
          <p className="text-sm text-slate-500">
            Theo dõi và cập nhật tiến độ chế biến theo thời gian thực
          </p>
        </div>
      </div>

      {activeOrders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-slate-500">
          Hiện chưa có đơn nào cần chế biến.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {activeOrders.map((order) => (
            <div
              key={order.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="font-bold text-slate-900">{order.tableName}</h3>
                    <p className="text-xs text-slate-400">
                      {order.id} • {new Date(order.createdAt).toLocaleTimeString('vi-VN')}
                    </p>
                  </div>
                  <StatusBadge status={order.status} />
                </div>

                <ul className="my-4 space-y-2 text-sm">
                  {order.items.map((item, idx) => (
                    <li key={idx} className="flex items-start justify-between">
                      <span className="font-medium text-slate-800">
                        {item.quantity}x {item.name}
                      </span>
                      {item.note && (
                        <span className="rounded bg-amber-50 px-2 py-0.5 text-xs text-amber-700">
                          {item.note}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex gap-2 pt-2">
                {order.status === ORDER_STATUS.PENDING && (
                  <Button
                    className="w-full"
                    onClick={() =>
                      handleStatusChange(order.id, ORDER_STATUS.PREPARING, 'Đang pha chế')
                    }
                  >
                    Nhận làm món
                  </Button>
                )}
                {order.status === ORDER_STATUS.PREPARING && (
                  <Button
                    className="w-full bg-emerald-600 hover:bg-emerald-700"
                    onClick={() =>
                      handleStatusChange(order.id, ORDER_STATUS.READY, 'Sẵn sàng phục vụ')
                    }
                  >
                    Hoàn thành món
                  </Button>
                )}
                {order.status === ORDER_STATUS.READY && (
                  <Button
                    variant="secondary"
                    className="w-full"
                    onClick={() =>
                      handleStatusChange(order.id, ORDER_STATUS.SERVED, 'Đã lên món')
                    }
                  >
                    Xác nhận đã bưng ra
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

