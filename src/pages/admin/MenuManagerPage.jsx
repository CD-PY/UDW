import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Plus, Trash2, FolderPlus, X, Star, GripVertical, ChevronDown, ChevronRight } from 'lucide-react';
import AdminLayout from '../../components/AdminLayout';
import { useMenuStore } from '../../store/menuStore';
import { KITCHEN_STATION } from '../../data/mockData';
import { isFirebaseConfigured } from '../../config/firebase';
import {
  inferStationFromCategory,
  saveCategoriesToFirestore,
  saveMenuItemToFirestore,
  subscribeMenuItems,
  toggleMenuItemAvailability,
} from '../../services/menuService';

const PRESET_IMAGES = [
  { label: 'Bạc Xỉu / Cà phê', url: '/images/Bac_Xiu.jpg' },
  { label: 'Trà sữa lá dứa', url: '/images/La_Dua.jpg' },
  { label: 'Trà mãng cầu', url: '/images/Man_Cau.jpg' },
  { label: 'Đá xay', url: '/images/Da_Xay.jpg' },
  { label: 'Dimsum / Combo', url: '/images/DimSum.jpg' },
];

export default function MenuManagerPage() {
  const {
    categories,
    items,
    addCategory,
    updateCategory,
    reorderCategory,
    deleteCategory,
    addItem,
    updateItem,
    deleteItem,
    toggleAvailability,
    setItems,
  } = useMenuStore();

  useEffect(() => {
    if (!isFirebaseConfigured) return undefined;
    const unsubscribe = subscribeMenuItems((remoteItems) => {
      if (remoteItems.length > 0) setItems(remoteItems);
    });
    return unsubscribe;
  }, [setItems]);

  const editableCategories = categories.filter((c) => c.id !== 'all');

  // State quản lý Modal Thêm / Sửa nhóm món
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState(null);
  const [newCatName, setNewCatName] = useState('');
  const [catOrder, setCatOrder] = useState(1);
  const [draggedCatId, setDraggedCatId] = useState(null);
  const [collapsedCats, setCollapsedCats] = useState({});

  const toggleCollapseCat = (catId) => {
    setCollapsedCats((prev) => ({ ...prev, [catId]: !prev[catId] }));
  };

  // State cảnh báo xóa nhóm món (đếm ngược 5s)
  const [deleteCatTarget, setDeleteCatTarget] = useState(null);
  const [deleteCountdown, setDeleteCountdown] = useState(5);

  useEffect(() => {
    if (!deleteCatTarget) return;
    const timer = setInterval(() => {
      setDeleteCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [deleteCatTarget]);

  // State quản lý Modal Món ăn
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState({
    name: '',
    category: editableCategories[0]?.id || 'coffee',
    station: KITCHEN_STATION.DRINK,
    price: '',
    image: '/images/Bac_Xiu.jpg',
    description: '',
    bestSeller: false,
    available: true,
  });

  const handleCatDragStart = (catId) => {
    setDraggedCatId(catId);
    const onMove = (ev) => {
      const el = document.elementFromPoint(ev.clientX, ev.clientY);
      const section = el?.closest('[data-cat-id]');
      const overId = section?.getAttribute('data-cat-id');
      if (overId && overId !== catId) {
        reorderCategory(catId, overId);
      }
    };
    const onUp = async () => {
      setDraggedCatId(null);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      if (isFirebaseConfigured) {
        try {
          await saveCategoriesToFirestore(useMenuStore.getState().categories);
        } catch {
          toast.error('Không thể đồng bộ thứ tự nhóm lên Firestore');
        }
      }
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const openAddCategory = () => {
    setEditingCat(null);
    setNewCatName('');
    setCatModalOpen(true);
  };

  const openEditCategory = (cat, index) => {
    setEditingCat(cat);
    setNewCatName(cat.name);
    setCatOrder(index + 1);
    setCatModalOpen(true);
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    if (editingCat) {
      updateCategory(editingCat.id, newCatName, catOrder);
      toast.success(`Đã cập nhật nhóm "${newCatName}"`);
    } else {
      addCategory(newCatName);
      toast.success('Đã thêm nhóm món mới');
    }
    if (isFirebaseConfigured) {
      try {
        await saveCategoriesToFirestore(useMenuStore.getState().categories);
      } catch {
        toast.error('Không thể đồng bộ danh mục lên Firestore');
      }
    }
    setNewCatName('');
    setEditingCat(null);
    setCatModalOpen(false);
  };

  const openAddItem = (defaultCatId) => {
    const catId = defaultCatId || editableCategories[0]?.id || 'coffee';
    setEditingItem(null);
    setForm({
      name: '',
      category: catId,
      station: inferStationFromCategory(catId),
      price: '',
      image: '/images/Bac_Xiu.jpg',
      description: '',
      bestSeller: false,
      available: true,
    });
    setItemModalOpen(true);
  };

  const openEditItem = (item) => {
    setEditingItem(item);
    setForm({
      name: item.name,
      category: item.category,
      station: item.station || inferStationFromCategory(item.category),
      price: String(item.price),
      image: item.image,
      description: item.description || '',
      bestSeller: Boolean(item.bestSeller),
      available: item.available !== false,
    });
    setItemModalOpen(true);
  };

  const handleSaveItem = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.price) {
      toast.error('Vui lòng nhập tên món và giá bán');
      return;
    }
    if (editingItem) {
      updateItem(editingItem.id, form);
      if (isFirebaseConfigured) {
        try {
          await saveMenuItemToFirestore({ ...editingItem, ...form, id: editingItem.id });
        } catch {
          toast.error('Không thể đồng bộ món lên Firestore');
        }
      }
      toast.success(`Đã cập nhật món "${form.name}"`);
    } else {
      const created = addItem(form);
      if (isFirebaseConfigured && created) {
        try {
          await saveMenuItemToFirestore(created);
        } catch {
          toast.error('Không thể lưu món mới lên Firestore');
        }
      }
      toast.success(`Đã thêm món "${form.name}"`);
    }
    setItemModalOpen(false);
  };

  return (
    <AdminLayout>
      {/* Danh sách món phân khu giống hệt trang Đặt món */}
      <div className="space-y-8">
        {editableCategories.map((cat, idx) => {
          const itemsInCat = items.filter((item) => item.category === cat.id);
          return (
            <section
              key={cat.id}
              data-cat-id={cat.id}
              className={`transition-all ${
                draggedCatId
                  ? draggedCatId === cat.id
                    ? 'scale-[1.02] rounded-xl bg-[#F9F6EE] px-2 py-1 opacity-100 shadow-sm'
                    : 'opacity-35'
                  : ''
              }`}
            >
              <div className="mb-2 flex items-center justify-between border-b-2 border-[#1B4332] pb-1.5">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onPointerDown={() => handleCatDragStart(cat.id)}
                    style={{ touchAction: 'none' }}
                    className="cursor-grab p-1 text-slate-400 hover:text-[#1B4332] active:cursor-grabbing"
                    title="Nắm kéo để đổi thứ tự nhóm"
                  >
                    <GripVertical className="h-4 w-4 shrink-0" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditCategory(cat, idx)}
                    className="text-left text-lg font-extrabold uppercase tracking-wide text-[#1B4332] hover:underline sm:text-xl"
                    title="Bấm để sửa hoặc xóa nhóm món"
                  >
                    {cat.name}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => toggleCollapseCat(cat.id)}
                  className="inline-flex items-center gap-1 rounded-lg px-1.5 py-0.5 text-xs font-medium text-slate-500 hover:bg-slate-100"
                  title={collapsedCats[cat.id] ? 'Xổ ra' : 'Thu gọn'}
                >
                  <span>{itemsInCat.length} món</span>
                  {collapsedCats[cat.id] ? (
                    <ChevronRight className="h-4 w-4 text-[#1B4332]" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-[#1B4332]" />
                  )}
                </button>
              </div>

              {!draggedCatId && !collapsedCats[cat.id] && (
                <>
                  {itemsInCat.length === 0 ? (
                    <p className="py-4 text-xs italic text-slate-400">
                      Chưa có món nào trong danh mục này.
                    </p>
                  ) : (
                    <div className="flex flex-col divide-y divide-[#1B4332]/15">
                      {itemsInCat.map((item) => (
                        <div
                          key={item.id}
                          onClick={() => openEditItem(item)}
                          className="grid cursor-pointer grid-cols-[64px_1fr_auto] items-center gap-3 py-3 transition-colors hover:bg-[#F9F6EE]/70 sm:grid-cols-[80px_1fr_auto] sm:gap-4"
                        >
                          <img
                            src={item.image}
                            alt={item.name}
                            className="h-16 w-16 rounded-xl object-cover sm:h-20 sm:w-20"
                          />

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <h3 className="text-sm font-semibold text-slate-900 sm:text-base">
                                {item.name}
                              </h3>
                              {item.bestSeller && (
                                <span className="inline-flex items-center gap-0.5 rounded-full bg-[#E9B44C] px-2 py-0.5 text-[10px] font-bold text-[#1A2E22]">
                                  <Star className="h-2.5 w-2.5 fill-current" />
                                  Best Seller
                                </span>
                              )}
                              <span className="inline-block rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                                {(item.station || inferStationFromCategory(item.category)) === KITCHEN_STATION.KITCHEN
                                  ? 'Bếp nóng'
                                  : 'Quầy nước'}
                              </span>
                            </div>
                            <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">
                              {item.description}
                            </p>
                            <button
                              type="button"
                              onClick={async (e) => {
                                e.stopPropagation();
                                const nextAvailable = !(item.available !== false);
                                toggleAvailability(item.id);
                                if (isFirebaseConfigured) {
                                  try {
                                    await toggleMenuItemAvailability(item.id, nextAvailable);
                                  } catch {
                                    toast.error('Không thể đồng bộ trạng thái hết món');
                                  }
                                }
                              }}
                              className={`mt-1.5 inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                item.available !== false
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-red-100 text-red-700'
                              }`}
                            >
                              {item.available !== false ? 'Đang bán' : 'Hết hàng'}
                            </button>
                          </div>

                          <div className="flex flex-col items-end">
                            <span className="text-sm font-bold text-[#1B4332] sm:text-base">
                              {item.price.toLocaleString('vi-VN')}đ
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => openAddItem(cat.id)}
                    className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#1B4332]/30 bg-[#F9F6EE]/70 py-2 text-xs font-semibold text-[#1B4332] hover:bg-[#1B4332]/10"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Thêm món mới vào {cat.name}
                  </button>
                </>
              )}
            </section>
          );
        })}
      </div>

      {/* Nút Thêm nhóm món mới ở dưới cùng */}
      <button
        type="button"
        onClick={openAddCategory}
        className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#E9B44C] bg-[#E9B44C]/15 py-3 text-sm font-bold text-[#1A2E22] hover:bg-[#E9B44C]/25"
      >
        <FolderPlus className="h-4 w-4" />
        Thêm nhóm món mới
      </button>

      {/* Modal Thêm / Sửa nhóm món */}
      {catModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#1B4332]">
                {editingCat ? 'Chỉnh sửa nhóm món' : 'Thêm nhóm món mới'}
              </h3>
              <button
                type="button"
                onClick={() => setCatModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveCategory} className="space-y-4 text-sm">
              <div>
                <label className="mb-1 block font-medium text-slate-700">Tên nhóm món</label>
                <input
                  type="text"
                  required
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="VD: Bánh ngọt, Sinh tố..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#1B4332]"
                />
              </div>
              {editingCat && (
                <div>
                  <label className="mb-1 block font-medium text-slate-700">Thứ tự xuất hiện</label>
                  <select
                    value={catOrder}
                    onChange={(e) => setCatOrder(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#1B4332]"
                  >
                    {editableCategories.map((c, idx) => (
                      <option key={c.id} value={idx + 1}>
                        Vị trí {idx + 1}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className="flex items-center justify-between gap-2">
                {editingCat ? (
                  <button
                    type="button"
                    onClick={() => {
                      setCatModalOpen(false);
                      setDeleteCountdown(5);
                      setDeleteCatTarget(editingCat);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 px-3 py-2 font-medium text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                    Xóa nhóm
                  </button>
                ) : (
                  <span />
                )}
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setCatModalOpen(false)}
                    className="rounded-xl border border-slate-200 px-4 py-2 font-medium text-slate-600 hover:bg-slate-50"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="rounded-xl bg-[#1B4332] px-4 py-2 font-semibold text-white hover:bg-[#143326]"
                  >
                    {editingCat ? 'Lưu' : 'Thêm nhóm'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Khung cảnh báo xác nhận xóa nhóm món (mờ nút Xác nhận 5s) */}
      {deleteCatTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl">
            <h3 className="text-lg font-bold text-red-600">Xác nhận xóa nhóm món</h3>
            <p className="mt-2 text-sm text-slate-600">
              Khi xóa thư mục nhóm <span className="font-bold text-slate-900">{deleteCatTarget.name}</span>, toàn bộ{' '}
              <span className="font-bold text-red-600">
                {items.filter((i) => i.category === deleteCatTarget.id).length} món
              </span>{' '}
              có trong nhóm này sẽ bị xóa theo.
            </p>
            <div className="mt-5 flex justify-end gap-2 text-sm">
              <button
                type="button"
                onClick={() => setDeleteCatTarget(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 font-medium text-slate-600 hover:bg-slate-50"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={deleteCountdown > 0}
                onClick={async () => {
                  deleteCategory(deleteCatTarget.id);
                  if (isFirebaseConfigured) {
                    try {
                      await saveCategoriesToFirestore(useMenuStore.getState().categories);
                    } catch {
                      toast.error('Không thể đồng bộ xóa danh mục lên Firestore');
                    }
                  }
                  toast.success(`Đã xóa nhóm "${deleteCatTarget.name}" và các món bên trong`);
                  setDeleteCatTarget(null);
                }}
                className={`rounded-xl px-4 py-2 font-semibold text-white transition-opacity ${
                  deleteCountdown > 0
                    ? 'cursor-not-allowed bg-red-600 opacity-50'
                    : 'bg-red-600 hover:bg-red-700'
                }`}
              >
                {deleteCountdown > 0 ? `Xác nhận (${deleteCountdown}s)` : 'Xác nhận'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Thêm / Sửa / Xóa Món ăn */}
      {itemModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#1B4332]">
                {editingItem ? 'Chỉnh sửa món' : 'Thêm món mới'}
              </h3>
              <button
                type="button"
                onClick={() => setItemModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveItem} className="space-y-3 text-sm">
              <div>
                <label className="mb-1 block font-medium text-slate-700">Tên món</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#1B4332]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-medium text-slate-700">Danh mục</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#1B4332]"
                  >
                    {editableCategories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-700">Giá bán (VNĐ)</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#1B4332]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-medium text-slate-700">Trạm chế biến (KDS)</label>
                <select
                  value={form.station}
                  onChange={(e) => setForm({ ...form, station: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#1B4332]"
                >
                  <option value={KITCHEN_STATION.DRINK}>Quầy nước (DRINK)</option>
                  <option value={KITCHEN_STATION.KITCHEN}>Bếp nóng (KITCHEN)</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block font-medium text-slate-700">Đường dẫn ảnh</label>
                <input
                  type="text"
                  value={form.image}
                  onChange={(e) => setForm({ ...form, image: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#1B4332]"
                />
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {PRESET_IMAGES.map((img) => (
                    <button
                      key={img.url}
                      type="button"
                      onClick={() => setForm({ ...form, image: img.url })}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] hover:bg-slate-100"
                    >
                      {img.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1 block font-medium text-slate-700">Mô tả ngắn</label>
                <input
                  type="text"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#1B4332]"
                />
              </div>

              <label className="flex items-center gap-2 text-slate-700">
                <input
                  type="checkbox"
                  checked={form.bestSeller}
                  onChange={(e) => setForm({ ...form, bestSeller: e.target.checked })}
                />
                Đánh dấu Best Seller
              </label>

              <div className="flex items-center justify-between gap-2 pt-2">
                {editingItem ? (
                  <button
                    type="button"
                    onClick={async () => {
                      if (isFirebaseConfigured) {
                        updateItem(editingItem.id, { available: false, isAvailable: false });
                        try {
                          await toggleMenuItemAvailability(editingItem.id, false);
                          toast.success(`Đã ẩn món "${editingItem.name}" (bảo toàn lịch sử đơn)`);
                        } catch {
                          toast.error('Không thể ẩn món trên Firestore');
                        }
                      } else {
                        deleteItem(editingItem.id);
                        toast.success(`Đã xóa món "${editingItem.name}"`);
                      }
                      setItemModalOpen(false);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 px-3 py-2 font-medium text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                    Xóa món
                  </button>
                ) : (
                  <span />
                )}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setItemModalOpen(false)}
                    className="rounded-xl border border-slate-200 px-4 py-2 font-medium text-slate-600 hover:bg-slate-50"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="rounded-xl bg-[#1B4332] px-4 py-2 font-semibold text-white hover:bg-[#143326]"
                  >
                    {editingItem ? 'Lưu thay đổi' : 'Thêm món'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
