import { useState } from 'react';
import toast from 'react-hot-toast';
import { ORDER_STATUS } from '../../data/mockData';
import { useSessionStore } from '../../store/sessionStore';
import { Button, Modal, StatusBadge } from '../../components';

export default function TableMapPOSPage() {
  const { tables, orders, updateOrderStatus } = useSessionStore();
  const [selectedTable, setSelectedTable] = useState(null);

  const selectedTableOrders = selectedTable
    ? orders.filter(
        (o) => o.tableId === selectedTable.id && o.status !== ORDER_STATUS.PAID
      )
    : [];

  const totalDue = selectedTableOrders.reduce(
    (sum, o) => sum + o.items.reduce((s, i) => s + i.price * i.quantity, 0),
    0
  );

  const handlePayTable = () => {
    selectedTableOrders.forEach((o) => updateOrderStatus(o.id, ORDER_STATUS.PAID));
    toast.success(`Đã thanh toán cho ${selectedTable.name}`);
    setSelectedTable(null);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Sơ đồ bàn & Thu ngân (POS)</h1>
        <p className="text-sm text-slate-500">
          Chọn bàn để xem chi tiết hóa đơn và xác nhận thanh toán
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {tables.map((table) => (
          <button
            key={table.id}
            type="button"
            onClick={() => setSelectedTable(table)}
            className="flex flex-col items-start justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-xs transition hover:border-amber-400"
          >
            <div className="flex w-full items-center justify-between">
              <span className="text-lg font-bold text-slate-900">{table.name}</span>
              <StatusBadge status={table.status} />
            </div>
            <p className="mt-3 text-xs text-slate-500">
              {table.area} • {table.capacity} chỗ ngồi
            </p>
          </button>
        ))}
      </div>

      <Modal
        isOpen={Boolean(selectedTable)}
        onClose={() => setSelectedTable(null)}
        title={selectedTable ? `Chi tiết ${selectedTable.name}` : ''}
      >
        {selectedTableOrders.length === 0 ? (
          <p className="text-sm text-slate-500">Bàn này chưa có hóa đơn chờ thanh toán.</p>
        ) : (
          <div className="space-y-4">
            {selectedTableOrders.map((order) => (
              <div key={order.id} className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="font-semibold">{order.id}</span>
                  <StatusBadge status={order.status} />
                </div>
                {order.items.map((item, idx) => (
                  <div key={idx} className="flex justify-between text-sm text-slate-700">
                    <span>
                      {item.quantity}x {item.name}
                    </span>
                    <span>{(item.price * item.quantity).toLocaleString('vi-VN')}đ</span>
                  </div>
                ))}
              </div>
            ))}
            <div className="flex items-center justify-between border-t border-slate-200 pt-3 font-bold text-slate-900">
              <span>Tổng thanh toán</span>
              <span className="text-lg text-amber-700">
                {totalDue.toLocaleString('vi-VN')}đ
              </span>
            </div>
            <Button className="w-full" onClick={handlePayTable}>
              Xác nhận thanh toán
            </Button>
          </div>
        )}
      </Modal>
    </div>
  );
}

