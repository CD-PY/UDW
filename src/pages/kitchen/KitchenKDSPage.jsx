import { useState } from 'react';
import toast from 'react-hot-toast';
import { Flame, CheckCircle2, XCircle, Layers, Ban, RotateCcw, Clock } from 'lucide-react';
import { useMenuStore } from '../../store/menuStore';
import { useSettingsStore } from '../../store/settingsStore';

const INITIAL_TICKETS = [
  {
    id: 'T-101',
    table: 'Bàn 01',
    time: '15:10',
    waitMin: 8,
    station: 'drink',
    status: 'confirmed',
    items: [
      { name: 'Bạc Xỉu', qty: 2, note: 'Ít đá, ít ngọt' },
      { name: 'Combo Ăn Sáng', qty: 1, note: 'Hấp nóng' },
    ],
  },
  {
    id: 'T-102',
    table: 'Bàn 03',
    time: '15:14',
    waitMin: 3,
    station: 'drink',
    status: 'preparing',
    items: [
      { name: 'Bạc Xỉu', qty: 1, note: '' },
      { name: 'Trà sữa hương lài lá dứa', qty: 2, note: '50% đường' },
    ],
  },
  {
    id: 'T-103',
    table: 'Bàn 02',
    time: '15:16',
    waitMin: 6,
    station: 'hot',
    status: 'confirmed',
    items: [{ name: 'Dimsum 3 viên', qty: 2, note: 'Kèm tương ớt' }],
  },
];

export default function KitchenKDSPage() {
  const [tickets, setTickets] = useState(INITIAL_TICKETS);
  const [stationFilter, setStationFilter] = useState('all');
  const { items: menuItems, toggleAvailability } = useMenuStore();
  const { kdsConfig } = useSettingsStore();
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');

  const advanceStatus = (id) => {
    setTickets((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        const next = kdsConfig.twoTapMode
          ? t.status === 'confirmed'
            ? 'preparing'
            : 'ready'
          : 'ready';
        toast.success(`${t.table}: ${next === 'preparing' ? 'Đang làm' : 'Đã xong'}`);
        return { ...t, status: next };
      })
    );
  };

  const undoDone = (id) => {
    setTickets((prev) =>
      prev.map((t) => (t.id === id ? { ...t, status: 'confirmed' } : t))
    );
    toast.success('Đã hoàn tác phiếu về hàng chờ');
  };

  const handleConfirmCancel = (e) => {
    e.preventDefault();
    if (!cancelTarget || !cancelReason.trim()) return;
    setTickets((prev) => prev.filter((t) => t.id !== cancelTarget.id));
    toast.success(`Đã hủy phiếu ${cancelTarget.table}: ${cancelReason.trim()}`);
    setCancelTarget(null);
    setCancelReason('');
  };

  const visibleTickets = tickets.filter(
    (t) =>
      t.status !== 'ready' &&
      (!kdsConfig.showStationFilter || stationFilter === 'all' || t.station === stationFilter)
  );
  const doneTickets = tickets.filter((t) => t.status === 'ready');

  const batchSummary = visibleTickets
    .flatMap((t) => t.items)
    .reduce((acc, it) => {
      acc[it.name] = (acc[it.name] || 0) + it.qty;
      return acc;
    }, {});

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#1B4332]">Màn hình Điều phối Bếp (KDS)</h1>
          <p className="text-sm text-slate-600">
            Phiếu món FIFO, báo hết món & hoàn tác (tùy chỉnh thêm trong Cài đặt Admin)
          </p>
        </div>

        {/* Bộ lọc trạm chế biến (Admin bật/tắt) */}
        {kdsConfig.showStationFilter && (
          <div className="flex gap-1.5 rounded-xl border border-[#1B4332]/20 bg-white p-1 text-xs font-semibold">
            {[
              { id: 'all', label: 'Tất cả' },
              { id: 'drink', label: 'Quầy nước' },
              { id: 'hot', label: 'Bếp nóng' },
            ].map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setStationFilter(st.id)}
                className={`rounded-lg px-3 py-1.5 transition-colors ${
                  stationFilter === st.id
                    ? 'bg-[#1B4332] text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Bảng gom mẻ món trùng (Admin bật/tắt) */}
      {kdsConfig.showBatching && (
        <div className="rounded-2xl border border-[#1B4332]/15 bg-white p-4 shadow-xs">
          <div className="mb-2 flex items-center gap-2 text-sm font-bold text-[#1B4332]">
            <Layers className="h-4 w-4" />
            Bảng gom mẻ chế biến (Tổng món đang chờ/nấu)
          </div>
          {Object.keys(batchSummary).length === 0 ? (
            <p className="text-xs text-slate-400">Hiện không có món nào đang chờ nấu.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {Object.entries(batchSummary).map(([name, qty]) => (
                <span
                  key={name}
                  className="rounded-xl border border-[#E9B44C] bg-[#E9B44C]/15 px-3 py-1 text-xs font-bold text-[#1A2E22]"
                >
                  {name}: <span className="text-[#1B4332]">x{qty}</span>
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Danh sách phiếu món FIFO */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visibleTickets.map((t) => {
          const isLate = kdsConfig.showWaitWarning && t.waitMin >= 5;
          return (
            <div
              key={t.id}
              className={`flex flex-col justify-between rounded-2xl border bg-white p-4 shadow-xs ${
                isLate ? 'border-red-400 ring-1 ring-red-200' : 'border-[#1B4332]/15'
              }`}
            >
              <div>
                <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2">
                  <div>
                    <span className="text-base font-bold text-[#1B4332]">{t.table}</span>
                    <span className="ml-2 text-xs text-slate-400">{t.time}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {kdsConfig.showWaitWarning && (
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          isLate
                            ? 'bg-red-100 text-red-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        <Clock className="h-3 w-3" />
                        {t.waitMin}p
                      </span>
                    )}
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        t.status === 'preparing'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {t.status === 'preparing' ? 'Đang làm' : 'Chờ làm'}
                    </span>
                  </div>
                </div>

                <ul className="space-y-2 text-sm">
                  {t.items.map((it, idx) => (
                    <li key={idx} className="rounded-lg bg-[#F9F6EE]/70 px-2.5 py-1.5">
                      <div className="flex justify-between font-semibold text-slate-900">
                        <span>{it.name}</span>
                        <span className="text-[#1B4332]">x{it.qty}</span>
                      </div>
                      {it.note && (
                        <p className="mt-0.5 text-xs font-medium text-amber-700">
                          Ghi chú: {it.note}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-4 flex gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => advanceStatus(t.id)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#1B4332] py-2 text-xs font-semibold text-white hover:bg-[#143326]"
                >
                  {kdsConfig.twoTapMode && t.status === 'confirmed' ? (
                    <>
                      <Flame className="h-3.5 w-3.5" />
                      Bắt đầu làm
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Đã xong
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setCancelTarget(t)}
                  className="inline-flex items-center justify-center rounded-xl border border-red-200 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50"
                  title="Hủy phiếu"
                >
                  <XCircle className="h-4 w-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Mục Vừa xong + Nút Hoàn tác (Undo) luôn bật */}
      {doneTickets.length > 0 && (
        <div className="rounded-2xl border border-[#1B4332]/15 bg-white p-4 shadow-xs">
          <p className="mb-2 text-sm font-bold text-[#1B4332]">Vừa xong</p>
          <div className="flex flex-wrap gap-2">
            {doneTickets.map((t) => (
              <div
                key={t.id}
                className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs"
              >
                <span className="font-semibold text-emerald-900">{t.table}</span>
                <button
                  type="button"
                  onClick={() => undoDone(t.id)}
                  className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-0.5 font-semibold text-[#1B4332] shadow-xs hover:bg-slate-50"
                >
                  <RotateCcw className="h-3 w-3" />
                  Hoàn tác
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Bật/tắt nhanh Hết món (luôn bật) */}
      <div className="rounded-2xl border border-[#1B4332]/15 bg-white p-4 shadow-xs">
        <div className="mb-3 flex items-center gap-2 text-sm font-bold text-[#1B4332]">
          <Ban className="h-4 w-4" />
          Báo hết món nhanh (đồng bộ tức thì lên Menu khách)
        </div>
        <div className="flex flex-wrap gap-2">
          {menuItems.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                toggleAvailability(m.id);
                toast.success(
                  `${m.name}: ${m.available !== false ? 'Đã báo Hết hàng' : 'Đã mở bán lại'}`
                );
              }}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                m.available !== false
                  ? 'border border-slate-200 bg-[#F9F6EE] text-[#1B4332] hover:bg-slate-100'
                  : 'bg-red-100 text-red-700 line-through'
              }`}
            >
              {m.name}
            </button>
          ))}
        </div>
      </div>

      {/* Modal nhập lý do hủy món */}
      {cancelTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl">
            <h3 className="text-lg font-bold text-red-600">Hủy phiếu {cancelTarget.table}</h3>
            <p className="mt-1 text-xs text-slate-500">Vui lòng nhập lý do hủy để báo lại Phục vụ/Khách:</p>
            <form onSubmit={handleConfirmCancel} className="mt-3 space-y-3 text-sm">
              <input
                type="text"
                required
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="VD: Hết nguyên liệu đột xuất..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-red-500"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCancelTarget(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 font-medium text-slate-600"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-red-600 px-4 py-2 font-semibold text-white hover:bg-red-700"
                >
                  Xác nhận hủy
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
