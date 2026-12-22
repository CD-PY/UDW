import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { LayoutGrid, TrendingUp, ShoppingBag, Star, Calendar } from 'lucide-react';
import AdminLayout from '../../components/AdminLayout';

const REVENUE_BY_RANGE = {
  day: {
    label: 'Doanh thu hôm nay',
    chartTitle: 'Biểu đồ doanh thu theo giờ (Hôm nay)',
    revenue: '3.850.000đ',
    orders: '68 đơn',
    data: [
      { day: '08h', revenue: 420000 },
      { day: '10h', revenue: 650000 },
      { day: '12h', revenue: 890000 },
      { day: '14h', revenue: 510000 },
      { day: '16h', revenue: 480000 },
      { day: '18h', revenue: 520000 },
      { day: '20h', revenue: 380000 },
    ],
  },
  week: {
    label: 'Doanh thu 7 ngày',
    chartTitle: 'Biểu đồ doanh thu 7 ngày',
    revenue: '19.550.000đ',
    orders: '342 đơn',
    data: [
      { day: 'T2', revenue: 1850000 },
      { day: 'T3', revenue: 2100000 },
      { day: 'T4', revenue: 1950000 },
      { day: 'T5', revenue: 2450000 },
      { day: 'T6', revenue: 3200000 },
      { day: 'T7', revenue: 4100000 },
      { day: 'CN', revenue: 3900000 },
    ],
  },
  month: {
    label: 'Doanh thu tháng này',
    chartTitle: 'Biểu đồ doanh thu theo tuần (Tháng này)',
    revenue: '78.400.000đ',
    orders: '1.380 đơn',
    data: [
      { day: 'Tuần 1', revenue: 18200000 },
      { day: 'Tuần 2', revenue: 19550000 },
      { day: 'Tuần 3', revenue: 20450000 },
      { day: 'Tuần 4', revenue: 20200000 },
    ],
  },
  year: {
    label: 'Doanh thu năm nay',
    chartTitle: 'Biểu đồ doanh thu theo quý (Năm nay)',
    revenue: '890.000.000đ',
    orders: '15.420 đơn',
    data: [
      { day: 'Quý 1', revenue: 195000000 },
      { day: 'Quý 2', revenue: 215000000 },
      { day: 'Quý 3', revenue: 230000000 },
      { day: 'Quý 4', revenue: 250000000 },
    ],
  },
};

export default function AdminDashboardPage() {
  const [range, setRange] = useState('day');
  const current = REVENUE_BY_RANGE[range];

  return (
    <AdminLayout>
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-[#1B4332]/15 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">{current.label}</p>
            <TrendingUp className="h-4 w-4 text-[#1B4332]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#1B4332]">{current.revenue}</p>
        </div>
        <div className="rounded-2xl border border-[#1B4332]/15 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">Tổng đơn hàng</p>
            <ShoppingBag className="h-4 w-4 text-[#1B4332]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#1B4332]">{current.orders}</p>
        </div>
        <div className="rounded-2xl border border-[#1B4332]/15 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">Bàn đang hoạt động</p>
            <LayoutGrid className="h-4 w-4 text-[#1B4332]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#1B4332]">6 bàn</p>
        </div>
        <div className="rounded-2xl border border-[#1B4332]/15 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">Món bán chạy nhất</p>
            <Star className="h-4 w-4 fill-[#E9B44C] text-[#E9B44C]" />
          </div>
          <p className="mt-2 text-lg font-bold text-[#1B4332]">Trà sữa lá dứa</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-[#1B4332]/15 bg-white p-6 shadow-xs lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-[#1B4332]">Doanh thu theo</h2>
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-[#1B4332]/20 bg-[#F9F6EE] px-2.5 py-1">
              <Calendar className="h-3.5 w-3.5 text-[#1B4332]" />
              <select
                value={range}
                onChange={(e) => setRange(e.target.value)}
                className="bg-transparent text-xs font-semibold text-[#1B4332] outline-none"
              >
                <option value="day">Hôm nay (Theo ngày)</option>
                <option value="week">7 ngày qua (Tuần)</option>
                <option value="month">Tháng này</option>
                <option value="year">Năm nay</option>
              </select>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={current.data}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="day" />
                <YAxis />
                <Tooltip
                  formatter={(val) => [`${Number(val).toLocaleString('vi-VN')}đ`, 'Doanh thu']}
                />
                <Bar dataKey="revenue" fill="#1B4332" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-[#1B4332]/15 bg-white p-6 shadow-xs">
          <h2 className="mb-4 text-lg font-semibold text-[#1B4332]">Phương thức thanh toán</h2>
          <div className="space-y-4">
            <div>
              <div className="mb-1 flex justify-between text-sm">
                <span className="font-medium text-slate-700">VietQR (KienlongBank)</span>
                <span className="font-bold text-[#1B4332]">68%</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F9F6EE]">
                <div className="h-full w-[68%] rounded-full bg-[#1B4332]" />
              </div>
            </div>
            <div>
              <div className="mb-1 flex justify-between text-sm">
                <span className="font-medium text-slate-700">Tiền mặt tại quầy</span>
                <span className="font-bold text-[#3A403D]">32%</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F9F6EE]">
                <div className="h-full w-[32%] rounded-full bg-[#E9B44C]" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
