import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ShoppingBag, Plus, Minus, Star, Clock, X, ReceiptText, Trash2 } from 'lucide-react';
import { useMenuStore } from '../../store/menuStore';
import { useSessionStore } from '../../store/sessionStore';
import { Button } from '../../components';

export default function OrderMenuPage() {
  const { tableId } = useParams();
  const isPreOrder = !tableId;
  const navigate = useNavigate();

  const { categories = [], items = [] } = useMenuStore();
  const { setTableId, placeOrder } = useSessionStore();
  const [cart, setCart] = useState([]);

  const addToCart = (item) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.id === item.id);
      if (existing) {
        return prev.map((c) => (c.id === item.id ? { ...c, quantity: c.quantity + 1 } : c));
      }
      return [...prev, { ...item, quantity: 1 }];
    });
  };

  const updateQuantity = (id, _note, delta) => {
    setCart((prev) =>
      prev
        .map((c) => (c.id === id ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0)
    );
  };
  const [preOrderModal, setPreOrderModal] = useState(false);
  const [historyModal, setHistoryModal] = useState(false);
  const [lookupQuery, setLookupQuery] = useState('');
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [guestNote, setGuestNote] = useState('');
  const [reviewModal, setReviewModal] = useState(false);
  const [addingForCode, setAddingForCode] = useState(null);
  const [addingCatId, setAddingCatId] = useState(null);
  const [itemNotes, setItemNotes] = useState({});
  const [editingNoteId, setEditingNoteId] = useState(null);
  const [preOrders, setPreOrders] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('udw-preorders') || '[]');
    } catch {
      return [];
    }
  });

  useEffect(() => {
    if (tableId) {
      setTableId(tableId);
    }
  }, [tableId, setTableId]);

  useEffect(() => {
    const onOpenLookup = () => {
      setLookupQuery('');
      setHistoryModal(true);
    };
    window.addEventListener('udw-open-preorder-lookup', onOpenLookup);
    return () => window.removeEventListener('udw-open-preorder-lookup', onOpenLookup);
  }, []);

  const totalAmount = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const handleCheckout = () => {
    if (isPreOrder) {
      setPreOrderModal(true);
      return;
    }
    const order = placeOrder(itemNotes);
    if (order) {
      toast.success(`Đã gửi đơn ${order.id} xuống bếp!`);
      navigate(`/order/${tableId}/status`);
    }
  };

  const phoneError =
    guestPhone && !/^0\d{9,10}$/.test(guestPhone)
      ? 'Số điện thoại phải bắt đầu bằng 0 và có 10–11 chữ số'
      : '';
  const emailError =
    guestEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guestEmail)
      ? 'Email không đúng định dạng (VD: ten@gmail.com)'
      : '';

  const handleConfirmPreOrder = (e) => {
    e.preventDefault();
    if (!guestName.trim() || !guestPhone.trim() || !guestEmail.trim() || phoneError || emailError) return;
    const code = `DT-${String(Date.now()).slice(-4)}`;
    const newPreOrder = {
      code,
      name: guestName.trim(),
      phone: guestPhone.trim(),
      email: guestEmail.trim(),
      note: guestNote.trim(),
      items: cart.map((c) => ({ id: c.id, name: c.name, price: c.price, quantity: c.quantity })),
      total: totalAmount,
      createdAt: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
      status: 'Chờ Check-in tại quán',
    };
    const next = [newPreOrder, ...preOrders];
    setPreOrders(next);
    localStorage.setItem('udw-preorders', JSON.stringify(next));
    setPreOrderModal(false);
    setCart([]);
    setGuestName('');
    setGuestPhone('');
    setGuestEmail('');
    setGuestNote('');
    setLookupQuery(code);
    setHistoryModal(true);
    toast.success(`Đã ghi nhận đơn đặt trước ${code}!`);
  };

  const handleCancelPreOrder = (code) => {
    const next = preOrders.filter((p) => p.code !== code);
    setPreOrders(next);
    localStorage.setItem('udw-preorders', JSON.stringify(next));
    toast.success(`Đã hủy đơn đặt trước ${code}`);
  };

  const handleUpdatePreOrderItemQty = (code, itemId, delta) => {
    const next = preOrders
      .map((po) => {
        if (po.code !== code) return po;
        const updatedItems = po.items
          .map((it) => (it.id === itemId ? { ...it, quantity: it.quantity + delta } : it))
          .filter((it) => it.quantity > 0);
        const total = updatedItems.reduce((s, it) => s + it.price * it.quantity, 0);
        return { ...po, items: updatedItems, total };
      })
      .filter((po) => po.items.length > 0);
    setPreOrders(next);
    localStorage.setItem('udw-preorders', JSON.stringify(next));
  };

  const handleAddPreOrderItem = (code, itemId) => {
    const menuItem = items.find((m) => m.id === itemId);
    if (!menuItem) return;
    const next = preOrders.map((po) => {
      if (po.code !== code) return po;
      const existing = po.items.find((it) => it.id === itemId);
      const updatedItems = existing
        ? po.items.map((it) => (it.id === itemId ? { ...it, quantity: it.quantity + 1 } : it))
        : [...po.items, { id: menuItem.id, name: menuItem.name, price: menuItem.price, quantity: 1 }];
      const total = updatedItems.reduce((s, it) => s + it.price * it.quantity, 0);
      return { ...po, items: updatedItems, total };
    });
    setPreOrders(next);
    localStorage.setItem('udw-preorders', JSON.stringify(next));
    toast.success(`Đã thêm ${menuItem.name} vào đơn ${code}`);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 pb-28">
      {/* Danh sách món phân khu theo từng đề mục lớn */}
      <div className="space-y-8">
        {categories.filter((cat) => cat.id !== 'all').map((cat) => {
          const itemsInCat = items.filter((item) => item.category === cat.id && item.available !== false);
          if (itemsInCat.length === 0) return null;
          return (
            <section key={cat.id}>
              <h2 className="mb-2 border-b-2 border-[#1B4332] pb-1.5 text-lg font-extrabold uppercase tracking-wide text-[#1B4332] sm:text-xl">
                {cat.name}
              </h2>
              <div className="flex flex-col divide-y divide-[#1B4332]/15">
                {itemsInCat.map((item) => {
                  const inCart = cart.find((c) => c.id === item.id && c.note === '');
                  return (
                    <div
                      key={item.id}
                      className="grid grid-cols-[64px_1fr_auto] items-center gap-3 py-3 sm:grid-cols-[80px_1fr_auto] sm:gap-4"
                    >
                      {/* Cột trái: Hình món */}
                      <img
                        src={item.image}
                        alt={item.name}
                        className="h-16 w-16 rounded-xl object-cover sm:h-20 sm:w-20"
                      />

                      {/* Cột giữa: Tên món & mô tả */}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3 className="text-sm font-semibold text-slate-900 sm:text-base">{item.name}</h3>
                          {item.bestSeller && (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-[#E9B44C] px-2 py-0.5 text-[10px] font-bold text-[#1A2E22]">
                              <Star className="h-2.5 w-2.5 fill-current" />
                              Best Seller
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">{item.description}</p>
                      </div>

                      {/* Cột phải: Giá & nút thêm */}
                      <div className="flex flex-col items-end gap-1.5">
                        <span className="text-sm font-bold text-[#1B4332] sm:text-base">
                          {item.price.toLocaleString('vi-VN')}đ
                        </span>
                        {inCart ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.id, '', -1)}
                              className="rounded-lg border border-slate-200 p-1 hover:bg-slate-50"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="w-4 text-center text-xs font-semibold">
                              {inCart.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.id, '', 1)}
                              className="rounded-lg bg-[#1B4332] p-1 text-white hover:bg-[#143326]"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <Button size="sm" onClick={() => addToCart(item)}>
                            <Plus className="h-3.5 w-3.5" />
                            Thêm
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      {/* Thanh giỏ hàng nổi */}
      {cart.length > 0 && (
        <div className="fixed inset-x-0 bottom-4 z-30 mx-auto max-w-xl px-4">
          <div className="flex items-center justify-between rounded-2xl bg-slate-900 px-5 py-3.5 text-white shadow-xl">
            <div className="flex items-center gap-3">
              <ShoppingBag className="h-5 w-5 text-amber-400" />
              <div>
                <p className="text-xs text-slate-300">
                  {cart.reduce((s, i) => s + i.quantity, 0)} món trong giỏ
                </p>
                <p className="font-bold">{totalAmount.toLocaleString('vi-VN')}đ</p>
              </div>
            </div>
            <Button onClick={() => (isPreOrder ? handleCheckout() : setReviewModal(true))}>
              {isPreOrder ? 'Đặt trước (Chờ tới quán)' : 'Xem lại & Xác nhận'}
            </Button>
          </div>
        </div>
      )}

      {/* Modal Xem lại bill & Ghi chú từng món (Khách tại bàn) */}
      {reviewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="flex max-h-[85vh] w-full max-w-md flex-col rounded-2xl bg-white p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-base font-bold text-[#1B4332]">
                Xem lại đơn — Bàn {tableId}
              </h3>
              <button
                type="button"
                onClick={() => setReviewModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-2.5 overflow-y-auto pr-1">
              {cart.map((item) => {
                const noteVal = itemNotes[item.id] || '';
                const isEditing = editingNoteId === item.id;
                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/60 p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold text-slate-900">
                          {item.name} <span className="text-slate-500">x{item.quantity}</span>
                        </p>
                        <p className="text-slate-500">
                          {(item.price * item.quantity).toLocaleString('vi-VN')}đ
                        </p>
                      </div>
                      {!isEditing && (
                        <button
                          type="button"
                          onClick={() => setEditingNoteId(item.id)}
                          className="shrink-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-[#1B4332] hover:bg-slate-100"
                        >
                          {noteVal ? 'Sửa ghi chú' : 'Ghi chú'}
                        </button>
                      )}
                    </div>
                    {noteVal && !isEditing && (
                      <p className="mt-1.5 text-[11px] italic text-amber-700">
                        Ghi chú: {noteVal}
                      </p>
                    )}
                    {isEditing && (
                      <div className="mt-2 flex gap-1.5">
                        <input
                          type="text"
                          value={noteVal}
                          onChange={(e) =>
                            setItemNotes((prev) => ({ ...prev, [item.id]: e.target.value }))
                          }
                          placeholder="VD: Ít đá, ít đường..."
                          className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs outline-none focus:border-[#1B4332]"
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={() => setEditingNoteId(null)}
                          className="rounded-lg bg-[#1B4332] px-2.5 py-1 text-[11px] font-semibold text-white"
                        >
                          Xong
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-4 border-t border-slate-100 pt-3">
              <div className="mb-3 flex items-center justify-between text-sm font-bold text-[#1B4332]">
                <span>Tổng cộng</span>
                <span>{totalAmount.toLocaleString('vi-VN')}đ</span>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReviewModal(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  Đóng
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setReviewModal(false);
                    handleCheckout();
                  }}
                  className="rounded-xl bg-[#1B4332] px-4 py-2 text-xs font-semibold text-white hover:bg-[#143326]"
                >
                  Xác nhận gửi đơn
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Xác nhận Đặt trước (khi chưa có số bàn) */}
      {preOrderModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#1B4332]">Xác nhận Đặt trước</h3>
              <button
                type="button"
                onClick={() => setPreOrderModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mb-2 text-xs text-slate-500">
              Vui lòng tới trước giờ quán đóng cửa.
            </p>
            <div className="mb-3 flex items-center justify-between gap-2 text-[11px]">
              <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-medium text-slate-700">
                🕒 06:30 – 22:30
              </span>
              <a
                href="https://maps.app.goo.gl/wg5sTnyWhykxz8ca9"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg bg-[#1B4332]/10 px-2.5 py-1 font-semibold text-[#1B4332] hover:bg-[#1B4332]/20"
              >
                📍 Google Maps
              </a>
            </div>
            <form onSubmit={handleConfirmPreOrder} className="space-y-3 text-sm">
              <div>
                <label className="mb-1 block font-medium text-slate-700">Tên của bạn</label>
                <input
                  type="text"
                  required
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#1B4332]"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-slate-700">Số điện thoại</label>
                <input
                  type="tel"
                  inputMode="numeric"
                  required
                  value={guestPhone}
                  onChange={(e) => setGuestPhone(e.target.value.replace(/\D/g, '').slice(0, 11))}
                  placeholder="VD: 0901234567"
                  className={`w-full rounded-xl border px-3 py-2 outline-none ${
                    phoneError ? 'border-red-400 focus:border-red-500' : 'border-slate-200 focus:border-[#1B4332]'
                  }`}
                />
                {phoneError && <p className="mt-1 text-[11px] text-red-600">{phoneError}</p>}
              </div>
              <div>
                <label className="mb-1 block font-medium text-slate-700">Email</label>
                <input
                  type="email"
                  required
                  value={guestEmail}
                  onChange={(e) => setGuestEmail(e.target.value.replace(/[^a-zA-Z0-9@._+-]/g, ''))}
                  placeholder="example@gmail.com"
                  className={`w-full rounded-xl border px-3 py-2 outline-none ${
                    emailError ? 'border-red-400 focus:border-red-500' : 'border-slate-200 focus:border-[#1B4332]'
                  }`}
                />
                {emailError && <p className="mt-1 text-[11px] text-red-600">{emailError}</p>}
              </div>
              <div>
                <label className="mb-1 block font-medium text-slate-700">Ghi chú (tùy chọn)</label>
                <input
                  type="text"
                  value={guestNote}
                  onChange={(e) => setGuestNote(e.target.value)}
                  placeholder="VD: Ít đá, ít đường, ngồi gần cửa sổ..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#1B4332]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPreOrderModal(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 font-medium text-slate-600 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#1B4332] px-4 py-2 font-semibold text-white hover:bg-[#143326]"
                >
                  Xác nhận đặt trước
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Tra cứu đơn đặt trước theo SĐT hoặc Mã đơn */}
      {historyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="flex max-h-[85vh] w-full max-w-md flex-col rounded-2xl bg-white p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#1B4332]">Đơn hàng của bạn</h3>
              <button
                type="button"
                onClick={() => setHistoryModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <input
              type="text"
              value={lookupQuery}
              onChange={(e) => setLookupQuery(e.target.value)}
              placeholder="Nhập SĐT, Email hoặc Mã đơn (VD: DT-1234)..."
              className="mb-3 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#1B4332]"
            />
            {(() => {
              const q = lookupQuery.trim().toLowerCase();
              if (!q) {
                return (
                  <p className="py-8 text-center text-sm text-slate-500">
                    Vui lòng nhập Số điện thoại, Email hoặc Mã đơn để xem đơn đã đặt.
                  </p>
                );
              }
              const matched = preOrders.filter(
                (po) =>
                  po.code.toLowerCase().includes(q) ||
                  po.phone.toLowerCase().includes(q) ||
                  (po.email || '').toLowerCase().includes(q)
              );
              if (matched.length === 0) {
                return (
                  <p className="py-8 text-center text-sm text-slate-500">
                    Không tìm thấy đơn đặt trước phù hợp.
                  </p>
                );
              }
              return (
                <div className="flex-1 space-y-3 overflow-y-auto pr-1">
                  {matched.map((po) => (
                  <div
                    key={po.code}
                    className="rounded-xl border border-[#1B4332]/15 bg-[#F9F6EE]/60 p-3.5 text-sm"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-[#1B4332]">{po.code}</span>
                      <span className="rounded-full bg-[#E9B44C]/30 px-2 py-0.5 text-[11px] font-semibold text-[#1A2E22]">
                        {po.status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      {po.name} • {po.phone} • Lúc {po.createdAt}
                    </p>
                    {po.note && (
                      <p className="mt-1 text-xs italic text-[#1B4332]">Ghi chú: {po.note}</p>
                    )}
                    <div className="mt-2 space-y-1.5 border-t border-slate-200 pt-2 text-xs">
                      {po.items.map((it) => (
                        <div key={it.id} className="flex items-center justify-between gap-2">
                          <span className="flex-1 truncate font-medium text-slate-800">
                            {it.name}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleUpdatePreOrderItemQty(po.code, it.id, -1)}
                              className="rounded border border-slate-300 bg-white px-1.5 py-0.5 text-[11px] hover:bg-slate-100"
                            >
                              -
                            </button>
                            <span className="w-5 text-center font-semibold">{it.quantity}</span>
                            <button
                              type="button"
                              onClick={() => handleUpdatePreOrderItemQty(po.code, it.id, 1)}
                              className="rounded border border-slate-300 bg-white px-1.5 py-0.5 text-[11px] hover:bg-slate-100"
                            >
                              +
                            </button>
                            <button
                              type="button"
                              onClick={() => handleUpdatePreOrderItemQty(po.code, it.id, -it.quantity)}
                              title="Xóa món"
                              className="ml-1 rounded p-0.5 text-red-500 hover:bg-red-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <span className="w-16 text-right font-medium">
                            {(it.price * it.quantity).toLocaleString('vi-VN')}đ
                          </span>
                        </div>
                      ))}
                      <div className="pt-1.5">
                        {addingForCode !== po.code ? (
                          <button
                            type="button"
                            onClick={() => {
                              setAddingForCode(po.code);
                              setAddingCatId(null);
                            }}
                            className="w-full rounded-lg border border-dashed border-[#1B4332]/40 bg-white px-2 py-1.5 text-[11px] font-semibold text-[#1B4332] hover:bg-[#1B4332]/5"
                          >
                            + Thêm món vào đơn
                          </button>
                        ) : (
                          <div className="space-y-1.5 rounded-lg border border-slate-200 bg-white p-2">
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-semibold text-slate-600">
                                {addingCatId ? 'Chọn món:' : 'Chọn danh mục:'}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  if (addingCatId) setAddingCatId(null);
                                  else setAddingForCode(null);
                                }}
                                className="text-[11px] font-medium text-slate-500 hover:text-slate-800"
                              >
                                {addingCatId ? '← Danh mục' : 'Đóng'}
                              </button>
                            </div>
                            {!addingCatId ? (
                              <div className="flex flex-wrap gap-1">
                                {categories
                                  .filter((c) => c.id !== 'all')
                                  .map((c) => (
                                    <button
                                      key={c.id}
                                      type="button"
                                      onClick={() => setAddingCatId(c.id)}
                                      className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 hover:border-[#1B4332] hover:text-[#1B4332]"
                                    >
                                      {c.name}
                                    </button>
                                  ))}
                              </div>
                            ) : (
                              <div className="max-h-32 space-y-1 overflow-y-auto">
                                {items
                                  .filter((m) => m.category === addingCatId && m.available !== false)
                                  .map((m) => (
                                    <button
                                      key={m.id}
                                      type="button"
                                      onClick={() => handleAddPreOrderItem(po.code, m.id)}
                                      className="flex w-full items-center justify-between rounded-md px-2 py-1 text-left text-[11px] hover:bg-slate-100"
                                    >
                                      <span className="font-medium text-slate-800">{m.name}</span>
                                      <span className="text-[#1B4332] font-semibold">
                                        +{m.price.toLocaleString('vi-VN')}đ
                                      </span>
                                    </button>
                                  ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="mt-2 flex items-center justify-between border-t border-slate-200 pt-2">
                      <span className="font-bold text-[#1B4332]">
                        Tổng: {po.total.toLocaleString('vi-VN')}đ
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCancelPreOrder(po.code)}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-3 w-3" />
                        Hủy đơn
                      </button>
                    </div>
                  </div>
                ))}
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}

