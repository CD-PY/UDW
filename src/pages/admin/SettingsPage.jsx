import { useState } from 'react';
import toast from 'react-hot-toast';
import { Save } from 'lucide-react';
import AdminLayout from '../../components/AdminLayout';
import { STORE_INFO } from '../../data/mockData';
import { useSettingsStore } from '../../store/settingsStore';

export default function SettingsPage() {
  const { kdsConfig, toggleKdsOption } = useSettingsStore();
  const [form, setForm] = useState({
    name: STORE_INFO.name,
    address: STORE_INFO.address,
    phone: STORE_INFO.phone,
    website: STORE_INFO.website,
    bankId: STORE_INFO.vietQr.bankId,
    accountNo: STORE_INFO.vietQr.accountNo,
    accountName: STORE_INFO.vietQr.accountName,
    serviceCooldownSec: 60,
    staleSessionMin: 120,
  });

  const handleSave = (e) => {
    e.preventDefault();
    toast.success('Đã lưu cài đặt quán & cấu hình VietQR');
  };

  return (
    <AdminLayout
      title="Cài đặt Quán"
      subtitle="Thông tin thương hiệu, tài khoản ngân hàng VietQR và ngưỡng vận hành"
    >
      <form onSubmit={handleSave} className="max-w-2xl space-y-6">
        <div className="rounded-2xl border border-[#1B4332]/15 bg-white p-5 shadow-xs space-y-3 text-sm">
          <h2 className="text-base font-bold text-[#1B4332]">Thông tin quán</h2>
          <div>
            <label className="mb-1 block font-medium text-slate-700">Tên quán</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#1B4332]"
            />
          </div>
          <div>
            <label className="mb-1 block font-medium text-slate-700">Địa chỉ</label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#1B4332]"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-medium text-slate-700">Hotline / Zalo</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#1B4332]"
              />
            </div>
            <div>
              <label className="mb-1 block font-medium text-slate-700">Website</label>
              <input
                type="text"
                value={form.website}
                onChange={(e) => setForm({ ...form, website: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#1B4332]"
              />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[#1B4332]/15 bg-white p-5 shadow-xs space-y-3 text-sm">
          <h2 className="text-base font-bold text-[#1B4332]">Tài khoản ngân hàng VietQR</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block font-medium text-slate-700">Mã ngân hàng</label>
              <input
                type="text"
                value={form.bankId}
                onChange={(e) => setForm({ ...form, bankId: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#1B4332]"
              />
            </div>
            <div>
              <label className="mb-1 block font-medium text-slate-700">Số tài khoản</label>
              <input
                type="text"
                value={form.accountNo}
                onChange={(e) => setForm({ ...form, accountNo: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#1B4332]"
              />
            </div>
            <div>
              <label className="mb-1 block font-medium text-slate-700">Tên chủ tài khoản</label>
              <input
                type="text"
                value={form.accountName}
                onChange={(e) => setForm({ ...form, accountName: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#1B4332]"
              />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[#1B4332]/15 bg-white p-5 shadow-xs space-y-3 text-sm">
          <h2 className="text-base font-bold text-[#1B4332]">Ngưỡng vận hành</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-medium text-slate-700">
                Cooldown gọi nhân viên (giây)
              </label>
              <input
                type="number"
                min="10"
                value={form.serviceCooldownSec}
                onChange={(e) => setForm({ ...form, serviceCooldownSec: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#1B4332]"
              />
            </div>
            <div>
              <label className="mb-1 block font-medium text-slate-700">
                Cảnh báo phiên treo (phút)
              </label>
              <input
                type="number"
                min="30"
                value={form.staleSessionMin}
                onChange={(e) => setForm({ ...form, staleSessionMin: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#1B4332]"
              />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[#1B4332]/15 bg-white p-5 shadow-xs space-y-3 text-sm">
          <h2 className="text-base font-bold text-[#1B4332]">Cấu hình Màn hình Bếp (KDS)</h2>
          <p className="text-xs text-slate-500">
            Bật/tắt các tính năng mở rộng tùy theo quy mô quán (FIFO, báo hết món và Hoàn tác luôn bật).
          </p>
          {[
            { key: 'twoTapMode', label: 'Thao tác 2 chạm (Nhận làm → Đã xong) thay vì 1 chạm' },
            { key: 'showStationFilter', label: 'Hiển thị bộ lọc Trạm chế biến (Quầy nước / Bếp nóng)' },
            { key: 'showBatching', label: 'Hiển thị Bảng gom món trùng (Batching)' },
            { key: 'showWaitWarning', label: 'Đổi màu cảnh báo thời gian chờ' },
          ].map((opt) => (
            <label
              key={opt.key}
              className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 px-3 py-2.5 hover:bg-[#F9F6EE]/60"
            >
              <span className="font-medium text-slate-700">{opt.label}</span>
              <input
                type="checkbox"
                checked={Boolean(kdsConfig[opt.key])}
                onChange={() => {
                  toggleKdsOption(opt.key);
                  toast.success('Đã cập nhật cấu hình KDS');
                }}
                className="h-4 w-4 accent-[#1B4332]"
              />
            </label>
          ))}
        </div>

        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-xl bg-[#1B4332] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#143326]"
        >
          <Save className="h-4 w-4" />
          Lưu cài đặt
        </button>
      </form>
    </AdminLayout>
  );
}
