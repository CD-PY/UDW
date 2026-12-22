import { useMemo, useState } from 'react';
import { Minus, Plus, Star, X } from 'lucide-react';

const SUGAR_OPTIONS = ['0%', '30%', '50%', '70%', '100%'];
const ICE_OPTIONS = ['Không đá', 'Ít đá', 'Bình thường', 'Đá riêng'];
const DRINK_CATEGORIES = new Set(['coffee', 'milk-tea', 'fruit-tea', 'blended', 'tea']);

export default function DishCustomizeModal({ item, onClose, onConfirmOrder }) {
  const sizes = useMemo(() => (Array.isArray(item?.sizes) ? item.sizes : []), [item]);
  const toppings = useMemo(() => (Array.isArray(item?.toppings) ? item.toppings : []), [item]);
  const isDrink = DRINK_CATEGORIES.has(item?.category || item?.categoryId || '');

  const [selectedSize, setSelectedSize] = useState(sizes[0] || null);
  const [sugar, setSugar] = useState(isDrink ? '70%' : null);
  const [ice, setIce] = useState(isDrink ? 'Bình thường' : null);
  const [selectedToppings, setSelectedToppings] = useState([]);
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState('');

  if (!item) return null;

  const basePrice = Number(item.price || 0);
  const sizeExtra = Number(selectedSize?.extraPrice || 0);
  const toppingsTotal = selectedToppings.reduce((sum, t) => sum + Number(t.price || 0), 0);
  const unitPrice = basePrice + sizeExtra + toppingsTotal;
  const lineTotal = unitPrice * qty;

  const toggleTopping = (topping) => {
    setSelectedToppings((prev) => {
      const exists = prev.some((t) => t.name === topping.name);
      if (exists) return prev.filter((t) => t.name !== topping.name);
      return [...prev, { name: topping.name, price: Number(topping.price || 0) }];
    });
  };

  const handleConfirm = () => {
    onConfirmOrder({
      menuItemId: item.id,
      name: item.name,
      category: item.category || item.categoryId || '',
      image: item.image,
      unitPrice,
      size: selectedSize ? selectedSize.name : null,
      sugar,
      ice,
      toppings: selectedToppings,
      note: note.trim().slice(0, 200),
      qty,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Tùy chỉnh món ${item.name}`}
    >
      <div className="flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
        {/* Header món */}
        <div className="relative flex items-start gap-3 border-b border-slate-100 p-4">
          <img
            src={item.image}
            alt={item.name}
            className="h-16 w-16 shrink-0 rounded-2xl object-cover"
          />
          <div className="min-w-0 flex-1 pr-8">
            <h3 className="text-base font-bold text-slate-900">{item.name}</h3>
            <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">{item.description}</p>
            <div className="mt-1 flex items-center gap-2">
              <span className="text-sm font-bold text-[#1B4332]">
                {basePrice.toLocaleString('vi-VN')}đ
              </span>
              {Number(item.ratingAvg) > 0 && (
                <span className="inline-flex items-center gap-0.5 text-xs font-medium text-amber-600">
                  <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                  {Number(item.ratingAvg).toFixed(1)}
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Nội dung tùy chọn */}
        <div className="flex-1 space-y-5 overflow-y-auto px-4 py-4">
          {/* Size */}
          {sizes.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">
                Chọn kích cỡ (Size)
              </p>
              <div className="grid grid-cols-3 gap-2">
                {sizes.map((s) => {
                  const active = selectedSize?.name === s.name;
                  return (
                    <button
                      key={s.name}
                      type="button"
                      onClick={() => setSelectedSize(s)}
                      className={`min-h-[44px] rounded-xl border px-3 py-2 text-center text-xs font-semibold transition ${
                        active
                          ? 'border-[#1B4332] bg-[#1B4332] text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-[#1B4332]/40'
                      }`}
                    >
                      <div>Size {s.name}</div>
                      <div className={`text-[11px] ${active ? 'text-[#E9B44C]' : 'text-slate-400'}`}>
                        {s.extraPrice > 0 ? `+${s.extraPrice.toLocaleString('vi-VN')}đ` : 'Mặc định'}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Mức đường */}
          {isDrink && (
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">
                Mức đường
              </p>
              <div className="flex flex-wrap gap-2">
                {SUGAR_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setSugar(opt)}
                    className={`min-h-[44px] min-w-[56px] rounded-xl border px-3 text-xs font-semibold transition ${
                      sugar === opt
                        ? 'border-[#1B4332] bg-[#1B4332]/10 text-[#1B4332]'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Mức đá */}
          {isDrink && (
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">
                Mức đá
              </p>
              <div className="grid grid-cols-2 gap-2">
                {ICE_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setIce(opt)}
                    className={`min-h-[44px] rounded-xl border px-3 text-xs font-semibold transition ${
                      ice === opt
                        ? 'border-[#1B4332] bg-[#1B4332]/10 text-[#1B4332]'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Topping */}
          {toppings.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">
                Thêm Topping (chọn nhiều)
              </p>
              <div className="space-y-2">
                {toppings.map((t) => {
                  const checked = selectedToppings.some((s) => s.name === t.name);
                  return (
                    <label
                      key={t.name}
                      className={`flex min-h-[44px] cursor-pointer items-center justify-between rounded-xl border px-3 py-2 text-sm transition ${
                        checked
                          ? 'border-[#1B4332] bg-[#1B4332]/5'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleTopping(t)}
                          className="h-4 w-4 accent-[#1B4332]"
                        />
                        <span className="font-medium text-slate-800">{t.name}</span>
                      </span>
                      <span className="text-xs font-semibold text-[#1B4332]">
                        +{Number(t.price || 0).toLocaleString('vi-VN')}đ
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {/* Ghi chú cho bếp */}
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-500">
              Ghi chú cho bếp (tùy chọn)
            </label>
            <textarea
              rows={2}
              maxLength={200}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ví dụ: Ít sữa đặc, không hành, giao sau..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-[#1B4332] focus:outline-none"
            />
          </div>
        </div>

        {/* Footer: Số lượng + Nút Gọi món trực tiếp */}
        <div className="flex items-center gap-3 border-t border-slate-100 bg-slate-50/70 p-4">
          <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1">
            <button
              type="button"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              aria-label="Giảm số lượng"
              className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="w-7 text-center text-sm font-bold text-slate-900">{qty}</span>
            <button
              type="button"
              onClick={() => setQty((q) => Math.min(50, q + 1))}
              aria-label="Tăng số lượng"
              className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#1B4332] text-white hover:bg-[#143326]"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleConfirm}
            className="flex min-h-[48px] flex-1 items-center justify-between rounded-xl bg-[#1B4332] px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#143326] active:scale-[0.99]"
          >
            <span>Gọi món</span>
            <span className="text-[#E9B44C]">{lineTotal.toLocaleString('vi-VN')}đ</span>
          </button>
        </div>
      </div>
    </div>
  );
}
