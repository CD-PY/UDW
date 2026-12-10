import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { LayoutGrid, QrCode, UtensilsCrossed } from 'lucide-react';

const WEEKLY_REVENUE = [
  { day: 'T2', revenue: 1850000 },
  { day: 'T3', revenue: 2100000 },
  { day: 'T4', revenue: 1950000 },
  { day: 'T5', revenue: 2450000 },
  { day: 'T6', revenue: 3200000 },
  { day: 'T7', revenue: 4100000 },
  { day: 'CN', revenue: 3900000 },
];

export default function AdminDashboardPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Bảng điều khiển Quản trị</h1>
          <p className="text-sm text-slate-500">Tổng quan doanh thu và lối tắt quản lý</p>
        </div>
        <div className="flex gap-2">
          <Link
            to="/admin/menu"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <UtensilsCrossed className="h-4 w-4 text-amber-600" />
            Quản lý Thực đơn
          </Link>
          <Link
            to="/admin/tables"
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-2 text-sm font-medium text-white hover:bg-amber-700"
          >
            <QrCode className="h-4 w-4" />
            Quản lý Bàn & QR
          </Link>
        </div>
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Doanh thu tuần</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">19.550.000đ</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Tổng đơn hàng</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">342 đơn</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Bàn đang hoạt động</p>
          <p className="mt-1 flex items-center gap-2 text-2xl font-bold text-slate-900">
            <LayoutGrid className="h-5 w-5 text-amber-600" />6 bàn
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="mb-4 text-lg font-semibold text-slate-900">Biểu đồ doanh thu 7 ngày</h2>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={WEEKLY_REVENUE}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="day" />
              <YAxis />
              <Tooltip
                formatter={(val) => [`${Number(val).toLocaleString('vi-VN')}đ`, 'Doanh thu']}
              />
              <Bar dataKey="revenue" fill="#d97706" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

