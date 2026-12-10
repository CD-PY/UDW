import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ShoppingBag, Plus, Minus, Clock } from 'lucide-react';
import { CATEGORIES, MENU_ITEMS } from '../../data/mockData';
import { useSessionStore } from '../../store/sessionStore';
import { Button } from '../../components';

export default function OrderMenuPage() {
  const { tableId = '1' } = useParams();
  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] = useState('all');

  const { setTableId, cart, addToCart, updateQuantity, placeOrder } = useSessionStore();

  useEffect(() => {
    setTableId(tableId);
  }, [tableId, setTableId]);

  const filteredItems =
    selectedCategory === 'all'
      ? MENU_ITEMS
      : MENU_ITEMS.filter((item) => item.category === selectedCategory);

  const totalAmount = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const handleCheckout = () => {
    const order = placeOrder();
    if (order) {
      toast.success(`Đã gửi đơn ${order.id} xuống bếp!`);
      navigate(`/order/${tableId}/status`);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 pb-28">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
            Bàn {tableId}
          </span>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">Thực đơn gọi món</h1>
        </div>
        <Link
          to={`/order/${tableId}/status`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <Clock className="h-4 w-4 text-amber-600" />
          Theo dõi đơn hàng
        </Link>
      </div>

      {/* Bộ lọc danh mục */}
      <div className="mb-6 flex gap-2 overflow-x-auto pb-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setSelectedCategory(cat.id)}
            className={`whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
              selectedCategory === cat.id
                ? 'bg-amber-600 text-white'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Danh sách món */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filteredItems.map((item) => {
          const inCart = cart.find((c) => c.id === item.id && c.note === '');
          return (
            <div
              key={item.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
            >
              <img
                src={item.image}
                alt={item.name}
                className="h-44 w-full object-cover"
              />
              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <h3 className="font-semibold text-slate-900">{item.name}</h3>
                  <p className="mt-1 text-xs text-slate-500">{item.description}</p>
                </div>
                <div className="mt-4 flex items-center justify-between">
                  <span className="font-bold text-amber-700">
                    {item.price.toLocaleString('vi-VN')}đ
                  </span>
                  {inCart ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, '', -1)}
                        className="rounded-lg border border-slate-200 p-1.5 hover:bg-slate-50"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="w-5 text-center text-sm font-semibold">
                        {inCart.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, '', 1)}
                        className="rounded-lg bg-amber-600 p-1.5 text-white hover:bg-amber-700"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <Button size="sm" onClick={() => addToCart(item)}>
                      <Plus className="h-4 w-4" />
                      Thêm
                    </Button>
                  )}
                </div>
              </div>
            </div>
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
            <Button onClick={handleCheckout}>Gửi đơn xuống bếp</Button>
          </div>
        </div>
      )}
    </div>
  );
}

