import { useEffect, useState } from 'react';
import { RotateCcw, Send } from 'lucide-react';

const UNDO_DURATION_MS = 5000;

/**
 * Thanh đếm ngược Hoàn tác (Undo) 5 giây cho luồng Gọi món trực tiếp (FR-06.1, BR-02).
 * Không ghi bất kỳ dữ liệu nào lên server trong 5 giây; nếu bấm Undo hoặc F5 sẽ hủy.
 */
export default function UndoOrderBanner({ pendingItem, onUndo, onCommit }) {
  const [remainingMs, setRemainingMs] = useState(UNDO_DURATION_MS);

  useEffect(() => {
    if (!pendingItem) return undefined;
    const deadline = Date.now() + UNDO_DURATION_MS;

    const interval = setInterval(() => {
      const left = Math.max(0, deadline - Date.now());
      setRemainingMs(left);
    }, 100);

    const timer = setTimeout(() => {
      clearInterval(interval);
      onCommit(pendingItem);
    }, UNDO_DURATION_MS);

    return () => {
      clearInterval(interval);
      clearTimeout(timer);
    };
  }, [pendingItem, onCommit]);

  if (!pendingItem) return null;

  const secondsLeft = Math.ceil(remainingMs / 1000);
  const progressPct = Math.max(0, Math.min(100, (remainingMs / UNDO_DURATION_MS) * 100));
  const total = Number(pendingItem.unitPrice || 0) * Number(pendingItem.qty || 1);

  return (
    <div className="fixed inset-x-3 bottom-4 z-40 mx-auto max-w-md">
      <div className="overflow-hidden rounded-2xl bg-slate-900 text-white shadow-2xl ring-1 ring-white/10">
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#E9B44C]">
              <Send className="h-3.5 w-3.5" />
              <span>Đang gửi món sau {secondsLeft}s...</span>
            </div>
            <p className="mt-0.5 truncate text-sm font-bold text-white">
              {pendingItem.qty}× {pendingItem.name}
              {pendingItem.size ? ` (${pendingItem.size})` : ''}
            </p>
            <p className="text-xs text-slate-300">{total.toLocaleString('vi-VN')}đ</p>
          </div>

          <button
            type="button"
            onClick={onUndo}
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-300"
          >
            <RotateCcw className="h-4 w-4" />
            Hoàn tác ({secondsLeft}s)
          </button>
        </div>

        <div className="h-1 w-full bg-white/15">
          <div
            className="h-full bg-[#E9B44C] transition-[width] duration-100 ease-linear"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>
    </div>
  );
}
