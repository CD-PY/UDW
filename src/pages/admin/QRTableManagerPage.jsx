import { QRCodeSVG } from 'qrcode.react';
import { TABLES } from '../../data/mockData';
import { StatusBadge } from '../../components';

export default function QRTableManagerPage() {
  const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173';

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Quản lý Bàn & Mã QR</h1>
        <p className="text-sm text-slate-500">
          Quét mã QR để mở trực tiếp trang gọi món tương ứng cho từng bàn
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {TABLES.map((table) => {
          const orderUrl = `${origin}/order/${table.id}`;
          return (
            <div
              key={table.id}
              className="flex flex-col items-center rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xs"
            >
              <div className="mb-3 flex w-full items-center justify-between">
                <h3 className="font-bold text-slate-900">{table.name}</h3>
                <StatusBadge status={table.status} />
              </div>
              <div className="my-3 rounded-xl border border-slate-100 bg-white p-3">
                <QRCodeSVG value={orderUrl} size={140} />
              </div>
              <p className="mt-2 break-all text-xs text-slate-400">{orderUrl}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

