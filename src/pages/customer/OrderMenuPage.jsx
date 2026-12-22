import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  AlertTriangle,
  ArrowUpDown,
  CheckCircle2,
  ClipboardList,
  Flame,
  Plus,
  Search,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { STORE_INFO } from '../../data/mockData';
import { useMenuStore } from '../../store/menuStore';
import { useSessionStore } from '../../store/sessionStore';
import { SESSION_STATUS } from '../../services/sessionService';
import DishCustomizeModal from './components/DishCustomizeModal';
import UndoOrderBanner from './components/UndoOrderBanner';
import AIAssistantModal from './components/AIAssistantModal';
import PostPaymentReviewModal from './components/PostPaymentReviewModal';

export default function OrderMenuPage() {
  const { tableId = '1' } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const tokenParam = searchParams.get('token') || '';

  const { categories, items } = useMenuStore();
  const {
    tables,
    sessions,
    orders,
    activeSessionId,
    openOrJoinSession,
    createOrderBatch,
  } = useSessionStore();

  const [sessionState, setSessionState] = useState({
    loading: true,
    errorCode: null,
    errorMessage: '',
    sessionId: null,
  });

  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [quickFilter, setQuickFilter] = useState('all'); // all | bestSeller | isNew
  const [priceSort, setPriceSort] = useState('default'); // default | asc | desc

  const [customizingItem, setCustomizingItem] = useState(null);
  const [pendingUndoItem, setPendingUndoItem] = useState(null);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);

  // Mở mới hoặc tham gia phiên bàn qua QR / Anonymous Auth
  useEffect(() => {
    let active = true;
    const init = async () => {
      setSessionState((prev) => ({ ...prev, loading: true, errorCode: null, errorMessage: '' }));
      const res = await openOrJoinSession(tableId, tokenParam);
      if (!active) return;

      if (res.redirected && res.targetTableId) {
        const nextUrl = `/order/${res.targetTableId}${
          res.targetToken ? `?token=${encodeURIComponent(res.targetToken)}` : ''
        }`;
        toast('Bàn đã được gộp — Đang chuyển sang bàn chính');
        navigate(nextUrl, { replace: true });
        return;
      }

      if (!res.ok) {
        setSessionState({
          loading: false,
          errorCode: res.errorCode || 'INVALID_SESSION',
          errorMessage: res.message || 'Không thể mở phiên bàn.',
          sessionId: res.session?.id || null,
        });
        return;
      }

      setSessionState({
        loading: false,
        errorCode: null,
        errorMessage: '',
        sessionId: res.session?.id || null,
      });
    };

    init();
    return () => {
      active = false;
    };
  }, [tableId, tokenParam, openOrJoinSession, navigate]);

  const currentTable = useMemo(
    () => tables.find((t) => String(t.id) === String(tableId)),
    [tables, tableId]
  );

  const resolvedSessionId = sessionState.sessionId || currentTable?.activeSessionId || activeSessionId;

  const currentSession = useMemo(
    () => sessions.find((s) => s.id === resolvedSessionId),
    [sessions, resolvedSessionId]
  );

  const sessionOrders = useMemo(
    () => orders.filter((o) => o.sessionId === resolvedSessionId),
    [orders, resolvedSessionId]
  );

  const sessionOrderedItems = useMemo(
    () =>
      sessionOrders.flatMap((o) =>
        (o.items || []).filter((i) => i.status !== 'CANCELLED')
      ),
    [sessionOrders]
  );

  const isSessionClosed =
    sessionState.errorCode === 'SESSION_CLOSED' ||
    currentSession?.status === SESSION_STATUS.CLOSED;

  // Lọc & sắp xếp thực đơn Mobile-first
  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = items.filter((item) => {
      const cat = item.category || item.categoryId || '';
      if (selectedCategory !== 'all' && cat !== selectedCategory) return false;
      if (quickFilter === 'bestSeller' && !(item.isBestSeller ?? item.bestSeller)) return false;
      if (quickFilter === 'isNew' && !item.isNew) return false;
      if (q) {
        const hay = `${item.name || ''} ${item.description || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (priceSort === 'asc') {
      return [...list].sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
    }
    if (priceSort === 'desc') {
      return [...list].sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
    }
    return list;
  }, [items, selectedCategory, quickFilter, searchQuery, priceSort]);

  const handleConfirmCustomize = (payload) => {
    if (pendingUndoItem) {
      toast('Vui lòng chờ hoặc hoàn tác món đang đếm ngược trước khi gọi tiếp.');
      return;
    }
    setCustomizingItem(null);
    setPendingUndoItem(payload);
  };

  const handleUndo = useCallback(() => {
    setPendingUndoItem(null);
    toast('Đã hoàn tác món, chưa gửi xuống bếp');
  }, []);

  const handleCommitPendingOrder = useCallback(
    async (itemPayload) => {
      setPendingUndoItem(null);
      if (!resolvedSessionId) {
        toast.error('Phiên bàn không hợp lệ.');
        return;
      }
      try {
        const created = await createOrderBatch({
          sessionId: resolvedSessionId,
          tableId,
          items: [itemPayload],
          menuItemsSnapshot: items,
        });
        toast.success(
          `Đã gửi Đợt ${created?.batchNumber || 1}: ${itemPayload.qty}× ${itemPayload.name}`
        );
      } catch (err) {
        toast.error(err?.message || 'Không thể gửi món lúc này.');
      }
    },
    [createOrderBatch, items, resolvedSessionId, tableId]
  );

  // Màn hình lỗi khi bàn không tồn tại hoặc token QR không hợp lệ
  if (!sessionState.loading && sessionState.errorCode && !isSessionClosed) {
    return (
      <div className="mx-auto flex min-h-[75vh] max-w-md flex-col items-center justify-center px-5 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-50 text-red-600">
          <AlertTriangle className="h-8 w-8" />
        </div>
        <h1 className="mt-4 text-lg font-extrabold text-slate-900">
          Mã QR không hợp lệ hoặc đã hết hạn
        </h1>
        <p className="mt-2 text-sm text-slate-600">{sessionState.errorMessage}</p>
        <p className="mt-3 rounded-xl bg-amber-50 px-4 py-3 text-xs text-amber-800">
          Vui lòng quét lại mã QR mới nhất đặt tại bàn hoặc báo nhân viên phục vụ hỗ trợ.
        </p>
      </div>
    );
  }

  // Màn hình cảm ơn & mở đánh giá sau khi phiên bàn đã thanh toán (CLOSED)
  if (isSessionClosed) {
    return (
      <div className="mx-auto flex min-h-[75vh] max-w-md flex-col items-center justify-center px-5 py-8 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
          <CheckCircle2 className="h-9 w-9" />
        </div>
        <h1 className="mt-4 text-xl font-extrabold text-[#1B4332]">
          Cảm ơn quý khách đã dùng bữa!
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Phiên {currentTable?.name || `Bàn ${tableId}`} đã thanh toán hoàn tất. Mọi thao tác gọi món
          đã được khóa.
        </p>
        <div className="mt-6 flex w-full flex-col gap-3">
          {sessionOrderedItems.length > 0 && (
            <button
              type="button"
              onClick={() => setReviewModalOpen(true)}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#1B4332] px-4 text-sm font-bold text-white hover:bg-[#143326]"
            >
              <Star className="h-4 w-4 fill-[#E9B44C] text-[#E9B44C]" />
              Đánh giá món ăn (1–5 sao)
            </button>
          )}
          <Link
            to={`/order/${tableId}/status${tokenParam ? `?token=${encodeURIComponent(tokenParam)}` : ''}`}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-[#1B4332]/25 bg-white px-4 text-sm font-bold text-[#1B4332]"
          >
            Xem lại hóa đơn đã thanh toán
          </Link>
        </div>

        {reviewModalOpen && (
          <PostPaymentReviewModal
            sessionId={resolvedSessionId}
            orderedItems={sessionOrderedItems}
            onClose={() => setReviewModalOpen(false)}
          />
        )}
      </div>
    );
  }

  const statusUrl = `/order/${tableId}/status${
    tokenParam ? `?token=${encodeURIComponent(tokenParam)}` : ''
  }`;
  const totalOrderedCount = sessionOrderedItems.reduce(
    (sum, i) => sum + Number(i.qty ?? i.quantity ?? 1),
    0
  );

  return (
    <div className="mx-auto min-h-screen w-full max-w-md overflow-x-hidden bg-[#F9F6EE] pb-28 sm:max-w-2xl">
      {/* Header gọn Mobile-first */}
      <header className="sticky top-0 z-30 border-b border-[#1B4332]/10 bg-white/95 px-4 py-3 backdrop-blur">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-xs font-bold uppercase tracking-wide text-[#1B4332]">
              {import.meta.env.VITE_STORE_NAME || STORE_INFO.shortName}
            </p>
            <div className="mt-0.5 flex items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-[#1B4332] px-2.5 py-0.5 text-xs font-bold text-white">
                {currentTable?.name || `Bàn ${tableId}`}
              </span>
              {currentSession && (
                <span className="text-[11px] font-medium text-slate-500">
                  {currentSession.batchCounter > 0
                    ? `${currentSession.batchCounter} đợt • ${Number(
                        currentSession.totalAmount || 0
                      ).toLocaleString('vi-VN')}đ`
                    : 'Gọi món trực tiếp'}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setAiModalOpen(true)}
              aria-label="Trợ lý AI gợi ý món"
              className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[#1B4332]/20 bg-[#F9F6EE] px-3 text-xs font-bold text-[#1B4332] hover:bg-[#1B4332]/10"
            >
              <Sparkles className="h-4 w-4 text-amber-600" />
              <span className="hidden xs:inline">AI Gợi ý</span>
            </button>

            <Link
              to={statusUrl}
              className="relative inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#1B4332] px-3 text-xs font-bold text-white hover:bg-[#143326]"
            >
              <ClipboardList className="h-4 w-4 text-[#E9B44C]" />
              <span>Đơn ({totalOrderedCount})</span>
            </Link>
          </div>
        </div>

        {/* Tìm kiếm */}
        <div className="relative mt-3">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm món ăn, đồ uống..."
            className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-9 text-sm text-slate-800 focus:border-[#1B4332] focus:bg-white focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Xóa tìm kiếm"
              className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 hover:bg-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Danh mục cuộn ngang */}
        <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 no-scrollbar">
          {categories.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`min-h-[40px] shrink-0 rounded-full px-3.5 text-xs font-bold transition ${
                  active
                    ? 'bg-[#1B4332] text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat.name}
              </button>
            );
          })}
        </div>

        {/* Bộ lọc nhanh: Bán chạy, Món mới, Sắp xếp giá */}
        <div className="mt-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                setQuickFilter((f) => (f === 'bestSeller' ? 'all' : 'bestSeller'))
              }
              className={`inline-flex min-h-[36px] items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold ${
                quickFilter === 'bestSeller'
                  ? 'border-amber-400 bg-amber-50 text-amber-800'
                  : 'border-slate-200 bg-white text-slate-600'
              }`}
            >
              <Flame className="h-3.5 w-3.5 text-amber-500" />
              Bán chạy
            </button>
            <button
              type="button"
              onClick={() => setQuickFilter((f) => (f === 'isNew' ? 'all' : 'isNew'))}
              className={`inline-flex min-h-[36px] items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold ${
                quickFilter === 'isNew'
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                  : 'border-slate-200 bg-white text-slate-600'
              }`}
            >
              Món mới
            </button>
          </div>

          <button
            type="button"
            onClick={() =>
              setPriceSort((s) => (s === 'default' ? 'asc' : s === 'asc' ? 'desc' : 'default'))
            }
            className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700"
          >
            <ArrowUpDown className="h-3.5 w-3.5" />
            {priceSort === 'asc'
              ? 'Giá tăng'
              : priceSort === 'desc'
              ? 'Giá giảm'
              : 'Giá'}
          </button>
        </div>
      </header>

      {/* Danh sách món */}
      <main className="px-4 py-4">
        {filteredItems.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <p className="text-sm font-medium text-slate-500">
              Không tìm thấy món phù hợp với bộ lọc hiện tại.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all');
                setQuickFilter('all');
                setSearchQuery('');
              }}
              className="mt-3 min-h-[44px] rounded-xl bg-[#1B4332] px-4 text-xs font-bold text-white"
            >
              Xem toàn bộ thực đơn
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredItems.map((item) => {
              const isAvailable = item.isAvailable ?? item.available ?? true;
              const isBestSeller = item.isBestSeller ?? item.bestSeller ?? false;
              const ratingAvg = Number(item.ratingAvg || 0);

              return (
                <article
                  key={item.id}
                  className={`flex items-center gap-3 rounded-2xl border bg-white p-3 shadow-2xs transition ${
                    isAvailable
                      ? 'border-[#1B4332]/10 hover:border-[#1B4332]/30'
                      : 'border-slate-200 opacity-60'
                  }`}
                >
                  <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                    <img
                      src={item.image}
                      alt={item.name}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                    {!isAvailable && (
                      <span className="absolute inset-0 flex items-center justify-center bg-black/60 text-[11px] font-extrabold uppercase text-white">
                        Hết hàng
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1">
                      <h3 className="truncate text-sm font-bold text-slate-900">{item.name}</h3>
                      {isBestSeller && (
                        <span className="rounded-full bg-[#E9B44C] px-2 py-0.5 text-[10px] font-bold text-[#1A2E22]">
                          Bán chạy
                        </span>
                      )}
                      {item.isNew && (
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                          Mới
                        </span>
                      )}
                    </div>

                    <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">
                      {item.description}
                    </p>

                    <div className="mt-2 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-extrabold text-[#1B4332]">
                          {Number(item.price || 0).toLocaleString('vi-VN')}đ
                        </span>
                        {ratingAvg > 0 && (
                          <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-amber-600">
                            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                            {ratingAvg.toFixed(1)}
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        disabled={!isAvailable}
                        onClick={() => setCustomizingItem(item)}
                        aria-label={`Chọn ${item.name}`}
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-xl bg-[#1B4332] px-3 text-xs font-bold text-white hover:bg-[#143326] disabled:cursor-not-allowed disabled:bg-slate-300"
                      >
                        <Plus className="h-4 w-4" />
                        <span>{isAvailable ? 'Chọn' : 'Hết'}</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* Modal Tùy chỉnh món */}
      {customizingItem && (
        <DishCustomizeModal
          item={customizingItem}
          onClose={() => setCustomizingItem(null)}
          onConfirmOrder={handleConfirmCustomize}
        />
      )}

      {/* Thanh đếm ngược Hoàn tác (Undo 5s) */}
      {pendingUndoItem && (
        <UndoOrderBanner
          key={`${pendingUndoItem.menuItemId}-${pendingUndoItem.unitPrice}-${pendingUndoItem.qty}`}
          pendingItem={pendingUndoItem}
          onUndo={handleUndo}
          onCommit={handleCommitPendingOrder}
        />
      )}

      {/* Modal Trợ lý AI Gợi ý món & Upsell */}
      {aiModalOpen && (
        <AIAssistantModal
          tableId={tableId}
          sessionId={resolvedSessionId}
          availableMenu={items}
          currentSessionItems={sessionOrderedItems}
          onSelectDish={(dish) => {
            setAiModalOpen(false);
            setCustomizingItem(dish);
          }}
          onClose={() => setAiModalOpen(false)}
        />
      )}
    </div>
  );
}
