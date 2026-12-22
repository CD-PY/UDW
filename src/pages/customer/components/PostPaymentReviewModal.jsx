import { useState } from 'react';
import toast from 'react-hot-toast';
import { CheckCircle2, Star, X } from 'lucide-react';
import { useSessionStore } from '../../../store/sessionStore';
import { useMenuStore } from '../../../store/menuStore';

/**
 * Đánh giá món ăn sau khi phiên bàn đã thanh toán (1–5 sao + nhận xét ngắn — GĐ 3).
 */
export default function PostPaymentReviewModal({ sessionId, orderedItems = [], onClose }) {
  const { submitSessionReviews } = useSessionStore();
  const { applyDishRatings } = useMenuStore();

  const distinctDishes = [];
  const seen = new Set();
  for (const item of orderedItems) {
    const id = String(item.menuItemId || item.id);
    if (!seen.has(id)) {
      seen.add(id);
      distinctDishes.push({ menuItemId: id, name: item.name });
    }
  }

  const [ratings, setRatings] = useState(() =>
    Object.fromEntries(distinctDishes.map((d) => [d.menuItemId, 5]))
  );
  const [comments, setComments] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (distinctDishes.length === 0) return;
    setSubmitting(true);
    try {
      const payload = distinctDishes.map((d) => ({
        menuItemId: d.menuItemId,
        rating: ratings[d.menuItemId] || 5,
        comment: comments[d.menuItemId] || '',
      }));
      await submitSessionReviews({ sessionId, reviews: payload });
      applyDishRatings(payload);
      setSubmitted(true);
      toast.success('Cảm ơn bạn đã đánh giá món ăn!');
    } catch (err) {
      toast.error(err?.message || 'Không thể gửi đánh giá lúc này.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Đánh giá món ăn sau thanh toán"
    >
      <div className="flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h3 className="text-base font-bold text-[#1B4332]">Đánh giá trải nghiệm món ăn</h3>
            <p className="text-xs text-slate-500">Chấm điểm 1–5 sao cho các món bạn đã dùng</p>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              className="flex h-11 w-11 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {submitted ? (
          <div className="flex flex-col items-center px-6 py-10 text-center">
            <CheckCircle2 className="h-12 w-12 text-emerald-600" />
            <h4 className="mt-3 text-base font-bold text-slate-900">Đã ghi nhận đánh giá</h4>
            <p className="mt-1 text-xs text-slate-500">
              Điểm trung bình của các món đã được cập nhật lên thực đơn. Hẹn gặp lại bạn!
            </p>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="mt-5 min-h-[44px] rounded-xl bg-[#1B4332] px-6 text-sm font-bold text-white"
              >
                Đóng
              </button>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
              {distinctDishes.map((dish) => {
                const currentStars = ratings[dish.menuItemId] || 5;
                return (
                  <div
                    key={dish.menuItemId}
                    className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5"
                  >
                    <p className="text-sm font-bold text-slate-900">{dish.name}</p>
                    <div className="mt-2 flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() =>
                            setRatings((prev) => ({ ...prev, [dish.menuItemId]: star }))
                          }
                          aria-label={`${star} sao`}
                          className="flex h-11 w-11 items-center justify-center rounded-lg hover:bg-amber-50"
                        >
                          <Star
                            className={`h-6 w-6 ${
                              star <= currentStars
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-slate-300'
                            }`}
                          />
                        </button>
                      ))}
                      <span className="ml-1 text-xs font-semibold text-amber-700">
                        {currentStars}/5
                      </span>
                    </div>
                    <input
                      type="text"
                      maxLength={500}
                      value={comments[dish.menuItemId] || ''}
                      onChange={(e) =>
                        setComments((prev) => ({ ...prev, [dish.menuItemId]: e.target.value }))
                      }
                      placeholder="Nhận xét ngắn về hương vị (tùy chọn)..."
                      className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-[#1B4332] focus:outline-none"
                    />
                  </div>
                );
              })}
            </div>

            <div className="border-t border-slate-100 p-4">
              <button
                type="submit"
                disabled={submitting || distinctDishes.length === 0}
                className="min-h-[48px] w-full rounded-xl bg-[#1B4332] text-sm font-bold text-white hover:bg-[#143326] disabled:opacity-50"
              >
                {submitting ? 'Đang gửi đánh giá...' : 'Gửi đánh giá'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
