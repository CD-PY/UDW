import { useState } from 'react';
import toast from 'react-hot-toast';
import { Plus, Trash2, Tag, X } from 'lucide-react';
import AdminLayout from '../../components/AdminLayout';

const INITIAL_PROMOTIONS = [
  { id: 'p1', code: 'TOTALE10', type: 'percent', value: 10, minOrder: 50000, expiry: '31/12/2026', active: true },
  { id: 'p2', code: 'GIAM15K', type: 'fixed', value: 15000, minOrder: 100000, expiry: '31/12/2026', active: true },
];

export default function PromotionManagerPage() {
  const [promos, setPromos] = useState(INITIAL_PROMOTIONS);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ code: '', type: 'percent', value: '', minOrder: '0', expiry: '31/12/2026' });

  const handleAdd = (e) => {
    e.preventDefault();
    if (!form.code.trim() || !form.value) return;
    setPromos((prev) => [
      ...prev,
      {
        id: `p-${Date.now()}`,
        code: form.code.trim().toUpperCase(),
        type: form.type,
        value: Number(form.value),
        minOrder: Number(form.minOrder) || 0,
        expiry: form.expiry,
        active: true,
      },
    ]);
    setForm({ code: '', type: 'percent', value: '', minOrder: '0', expiry: '31/12/2026' });
    setModalOpen(false);
    toast.success('Đã tạo mã khuyến mãi mới');
  };

  const toggleActive = (id) => {
    setPromos((prev) => prev.map((p) => (p.id === id ? { ...p, active: !p.active } : p)));
  };

  const removePromo = (id) => {
    setPromos((prev) => prev.filter((p) => p.id !== id));
    toast.success('Đã xóa mã khuyến mãi');
  };

  return (
    <AdminLayout
      title="Quản lý Khuyến mãi"
      subtitle="Tạo mã giảm giá (% hoặc VNĐ), đơn tối thiểu và thời hạn áp dụng"
      actions={
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B4332] px-4 py-2 text-sm font-semibold text-white hover:bg-[#143326]"
        >
          <Plus className="h-4 w-4" />
          Tạo khuyến mãi
        </button>
      }
    >
      <div className="space-y-3">
        {promos.map((p) => (
          <div
            key={p.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#1B4332]/15 bg-white p-4 shadow-xs"
          >
            <div>
              <div className="flex items-center gap-2">
                <Tag className="h-4 w-4 text-[#1B4332]" />
                <span className="font-mono text-base font-bold text-[#1B4332]">{p.code}</span>
                <span className="rounded-full bg-[#E9B44C]/30 px-2.5 py-0.5 text-xs font-bold text-[#1A2E22]">
                  {p.type === 'percent' ? `Giảm ${p.value}%` : `Giảm ${p.value.toLocaleString('vi-VN')}đ`}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Đơn tối thiểu: {p.minOrder.toLocaleString('vi-VN')}đ • HSD: {p.expiry}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => toggleActive(p.id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                  p.active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'
                }`}
              >
                {p.active ? 'Đang bật' : 'Đã tắt'}
              </button>
              <button
                type="button"
                onClick={() => removePromo(p.id)}
                className="rounded-xl border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                title="Xóa mã"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#1B4332]">Tạo mã khuyến mãi</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleAdd} className="space-y-3 text-sm">
              <div>
                <label className="mb-1 block font-medium text-slate-700">Mã Voucher</label>
                <input
                  type="text"
                  required
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value })}
                  placeholder="VD: TOTALE20"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 uppercase outline-none focus:border-[#1B4332]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-medium text-slate-700">Loại giảm</label>
                  <select
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#1B4332]"
                  >
                    <option value="percent">Phần trăm (%)</option>
                    <option value="fixed">Số tiền (VNĐ)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-700">Giá trị</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={form.value}
                    onChange={(e) => setForm({ ...form, value: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#1B4332]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-medium text-slate-700">Đơn tối thiểu</label>
                  <input
                    type="number"
                    min="0"
                    value={form.minOrder}
                    onChange={(e) => setForm({ ...form, minOrder: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#1B4332]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-700">Hạn dùng</label>
                  <input
                    type="text"
                    value={form.expiry}
                    onChange={(e) => setForm({ ...form, expiry: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#1B4332]"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 font-medium text-slate-600 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#1B4332] px-4 py-2 font-semibold text-white hover:bg-[#143326]"
                >
                  Tạo mã
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
