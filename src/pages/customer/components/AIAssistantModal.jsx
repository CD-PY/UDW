import { useState } from 'react';
import { Loader2, Plus, Sparkles, X } from 'lucide-react';
import { getDishRecommendations } from '../../../services/aiService';

const QUICK_TASTES = ['Ít ngọt', 'Thanh mát', 'Đậm cà phê', 'Ăn nhẹ', 'Béo ngậy'];
const QUICK_ALLERGIES = ['Sữa bò', 'Caffeine', 'Đậu phộng', 'Hải sản'];

/**
 * Trợ lý AI gợi ý món & Upsell theo khẩu vị / dị ứng / ngân sách (GĐ 3).
 * Gọi qua Serverless AI Proxy (/api/ai-assistant) kèm Rule-Based Fallback an toàn.
 */
export default function AIAssistantModal({
  tableId,
  sessionId,
  availableMenu = [],
  currentSessionItems = [],
  onSelectDish,
  onClose,
}) {
  const [taste, setTaste] = useState('');
  const [allergies, setAllergies] = useState([]);
  const [customAllergy, setCustomAllergy] = useState('');
  const [maxBudget, setMaxBudget] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const menuById = new Map(availableMenu.map((m) => [m.id, m]));

  const toggleAllergy = (name) => {
    setAllergies((prev) =>
      prev.includes(name) ? prev.filter((a) => a !== name) : [...prev, name]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const mergedAllergies = [
      ...allergies,
      ...customAllergy
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    ];

    try {
      const res = await getDishRecommendations({
        tableId,
        sessionId,
        preferences: {
          taste,
          allergies: mergedAllergies,
          maxBudget: Number(maxBudget) || 0,
        },
        currentSessionItems,
        availableMenu,
      });
      setResult(res);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Trợ lý AI gợi ý món"
    >
      <div className="flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
        <div className="flex items-center justify-between border-b border-slate-100 bg-[#1B4332] px-5 py-4 text-white">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[#E9B44C]" />
            <div>
              <h3 className="text-base font-bold">Trợ lý AI Gợi ý món</h3>
              <p className="text-[11px] text-emerald-100">
                Chọn món theo khẩu vị, tránh dị ứng & gợi ý ăn kèm
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="flex h-11 w-11 items-center justify-center rounded-full text-white/80 hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Khẩu vị */}
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-500">
                Khẩu vị mong muốn
              </label>
              <div className="mb-2 flex flex-wrap gap-1.5">
                {QUICK_TASTES.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() =>
                      setTaste((prev) =>
                        prev.toLowerCase().includes(tag.toLowerCase())
                          ? prev
                          : prev
                          ? `${prev}, ${tag}`
                          : tag
                      )
                    }
                    className="min-h-[36px] rounded-full border border-[#1B4332]/25 bg-[#F9F6EE] px-3 text-xs font-medium text-[#1B4332] hover:bg-[#1B4332]/10"
                  >
                    + {tag}
                  </button>
                ))}
              </div>
              <input
                type="text"
                maxLength={200}
                value={taste}
                onChange={(e) => setTaste(e.target.value)}
                placeholder="VD: Trà trái cây ít ngọt, hoặc đồ ăn nhẹ..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-[#1B4332] focus:outline-none"
              />
            </div>

            {/* Dị ứng */}
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-500">
                Thành phần cần tránh / Dị ứng
              </label>
              <div className="mb-2 flex flex-wrap gap-1.5">
                {QUICK_ALLERGIES.map((a) => {
                  const active = allergies.includes(a);
                  return (
                    <button
                      key={a}
                      type="button"
                      onClick={() => toggleAllergy(a)}
                      className={`min-h-[36px] rounded-full border px-3 text-xs font-semibold ${
                        active
                          ? 'border-red-500 bg-red-50 text-red-700'
                          : 'border-slate-200 text-slate-600'
                      }`}
                    >
                      {a}
                    </button>
                  );
                })}
              </div>
              <input
                type="text"
                value={customAllergy}
                onChange={(e) => setCustomAllergy(e.target.value)}
                placeholder="Khác (cách nhau dấu phẩy)..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-[#1B4332] focus:outline-none"
              />
            </div>

            {/* Ngân sách */}
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-500">
                Ngân sách tối đa / món (VND)
              </label>
              <input
                type="number"
                min={0}
                step={5000}
                value={maxBudget}
                onChange={(e) => setMaxBudget(e.target.value)}
                placeholder="Để trống nếu không giới hạn (VD: 45000)"
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-[#1B4332] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#1B4332] text-sm font-bold text-white hover:bg-[#143326] disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Đang tìm món phù hợp...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4 text-[#E9B44C]" />
                  Gợi ý món ngay
                </>
              )}
            </button>
          </form>

          {/* Kết quả gợi ý */}
          {result && (
            <div className="space-y-4 border-t border-slate-100 pt-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-slate-900">Món phù hợp nhất</h4>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#1B4332]">
                  {result.source === 'ai' ? 'AI đề xuất' : 'Gợi ý thông minh'}
                </span>
              </div>

              {result.recommendations.length === 0 ? (
                <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
                  {result.message ||
                    'Không tìm thấy món phù hợp trong tầm ngân sách/khẩu vị hiện tại.'}
                </p>
              ) : (
                <div className="space-y-2.5">
                  {result.recommendations.map((rec) => {
                    const dish = menuById.get(rec.itemId);
                    if (!dish) return null;
                    return (
                      <div
                        key={rec.itemId}
                        className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-3"
                      >
                        <img
                          src={dish.image}
                          alt={dish.name}
                          className="h-14 w-14 shrink-0 rounded-xl object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold text-slate-900">{dish.name}</p>
                          <p className="text-xs font-semibold text-[#1B4332]">
                            {Number(dish.price || 0).toLocaleString('vi-VN')}đ
                          </p>
                          <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-500">
                            {rec.reason}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onSelectDish(dish)}
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1B4332] text-white hover:bg-[#143326]"
                          aria-label={`Chọn ${dish.name}`}
                        >
                          <Plus className="h-5 w-5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {result.upsell?.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wide text-amber-700">
                    Gợi ý dùng kèm (Upsell)
                  </h4>
                  {result.upsell.map((rec) => {
                    const dish = menuById.get(rec.itemId);
                    if (!dish) return null;
                    return (
                      <div
                        key={rec.itemId}
                        className="flex items-center justify-between gap-2 rounded-xl border border-amber-200/70 bg-amber-50/50 p-2.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-slate-900">
                            {dish.name} — {Number(dish.price || 0).toLocaleString('vi-VN')}đ
                          </p>
                          <p className="line-clamp-1 text-[11px] text-slate-600">{rec.reason}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onSelectDish(dish)}
                          className="min-h-[36px] shrink-0 rounded-lg bg-[#1B4332] px-3 text-xs font-bold text-white"
                        >
                          Chọn
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
