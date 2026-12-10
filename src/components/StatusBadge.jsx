const STATUS_MAP = {
  pending: { label: 'Chờ xác nhận', style: 'bg-amber-100 text-amber-800' },
  preparing: { label: 'Đang pha chế', style: 'bg-sky-100 text-sky-800' },
  ready: { label: 'Sẵn sàng phục vụ', style: 'bg-emerald-100 text-emerald-800' },
  served: { label: 'Đã lên món', style: 'bg-indigo-100 text-indigo-800' },
  paid: { label: 'Đã thanh toán', style: 'bg-slate-100 text-slate-700' },
  cancelled: { label: 'Đã hủy', style: 'bg-rose-100 text-rose-800' },
  available: { label: 'Bàn trống', style: 'bg-emerald-100 text-emerald-800' },
  occupied: { label: 'Đang có khách', style: 'bg-amber-100 text-amber-800' },
  reserved: { label: 'Đã đặt trước', style: 'bg-purple-100 text-purple-800' },
};

export default function StatusBadge({ status }) {
  const config = STATUS_MAP[status] || {
    label: status,
    style: 'bg-slate-100 text-slate-700',
  };

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${config.style}`}
    >
      {config.label}
    </span>
  );
}

