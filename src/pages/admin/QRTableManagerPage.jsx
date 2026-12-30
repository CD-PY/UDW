import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { QRCodeSVG } from 'qrcode.react';
import { Plus, Trash2, FolderPlus, X, GripVertical, ChevronDown, ChevronRight, Printer } from 'lucide-react';
import { TABLES, TABLE_STATUS } from '../../data/mockData';
import { StatusBadge } from '../../components';
import AdminLayout from '../../components/AdminLayout';

const INITIAL_AREAS = [
  { id: 'trong-nha', name: 'Trong nhà' },
  { id: 'ngoai-san', name: 'Ngoài sân' },
  { id: 'gan-cua-so', name: 'Gần cửa sổ' },
];

const INITIAL_TABLES = TABLES.map((t, idx) => ({
  ...t,
  areaId: idx < 2 ? 'trong-nha' : idx < 4 ? 'ngoai-san' : 'gan-cua-so',
}));

export default function QRTableManagerPage() {
  const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173';
  const [areas, setAreas] = useState(INITIAL_AREAS);
  const [tables, setTables] = useState(INITIAL_TABLES);

  // Drag & Collapse state cho Khu vực
  const [draggedAreaId, setDraggedAreaId] = useState(null);
  const [collapsedAreas, setCollapsedAreas] = useState({});

  // Modal Thêm / Sửa Khu vực
  const [areaModalOpen, setAreaModalOpen] = useState(false);
  const [editingArea, setEditingArea] = useState(null);
  const [areaName, setAreaName] = useState('');

  // Cảnh báo xóa khu vực (đếm ngược 5s)
  const [deleteAreaTarget, setDeleteAreaTarget] = useState(null);
  const [deleteCountdown, setDeleteCountdown] = useState(5);

  // Modal Thêm bàn mới
  const [tableModalOpen, setTableModalOpen] = useState(false);
  const [newTableName, setNewTableName] = useState('');
  const [newTableAreaId, setNewTableAreaId] = useState(INITIAL_AREAS[0].id);

  // Modal In QR hàng loạt
  const [bulkPrintOpen, setBulkPrintOpen] = useState(false);

  const printSingleQR = () => {
    window.print();
    toast.success(`Đang chuẩn bị in mã QR ${selectedTable?.name}`);
  };
  const [selectedTable, setSelectedTable] = useState(null);
  const [editTableName, setEditTableName] = useState('');
  const [editTableAreaId, setEditTableAreaId] = useState('');

  const openTableDetail = (table) => {
    setSelectedTable(table);
    setEditTableName(table.name);
    setEditTableAreaId(table.areaId);
  };

  const handleUpdateTable = (e) => {
    e.preventDefault();
    if (!selectedTable || !editTableName.trim()) return;
    setTables((prev) =>
      prev.map((t) =>
        t.id === selectedTable.id
          ? { ...t, name: editTableName.trim(), areaId: editTableAreaId }
          : t
      )
    );
    setSelectedTable(null);
    toast.success(`Đã cập nhật "${editTableName.trim()}"`);
  };

  const handleDeleteTable = () => {
    if (!selectedTable) return;
    setTables((prev) => prev.filter((t) => t.id !== selectedTable.id));
    toast.success(`Đã xóa "${selectedTable.name}"`);
    setSelectedTable(null);
  };

  useEffect(() => {
    if (!deleteAreaTarget) return;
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
  }, [deleteAreaTarget]);

  const reorderArea = (fromId, toId) => {
    setAreas((prev) => {
      if (fromId === toId) return prev;
      const fromIdx = prev.findIndex((a) => a.id === fromId);
      const toIdx = prev.findIndex((a) => a.id === toId);
      if (fromIdx === -1 || toIdx === -1) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(fromIdx, 1);
      copy.splice(toIdx, 0, moved);
      return copy;
    });
  };

  const handleAreaDragStart = (areaId) => {
    setDraggedAreaId(areaId);
    const onMove = (ev) => {
      const el = document.elementFromPoint(ev.clientX, ev.clientY);
      const section = el?.closest('[data-area-id]');
      const overId = section?.getAttribute('data-area-id');
      if (overId && overId !== areaId) {
        reorderArea(areaId, overId);
      }
    };
    const onUp = () => {
      setDraggedAreaId(null);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleSaveArea = (e) => {
    e.preventDefault();
    if (!areaName.trim()) return;
    if (editingArea) {
      setAreas((prev) =>
        prev.map((a) => (a.id === editingArea.id ? { ...a, name: areaName.trim() } : a))
      );
      toast.success(`Đã cập nhật khu vực "${areaName.trim()}"`);
    } else {
      const id = `area-${Date.now()}`;
      setAreas((prev) => [...prev, { id, name: areaName.trim() }]);
      toast.success(`Đã thêm khu vực "${areaName.trim()}"`);
    }
    setAreaName('');
    setEditingArea(null);
    setAreaModalOpen(false);
  };

  const handleAddTable = (e) => {
    e.preventDefault();
    if (!newTableName.trim()) return;
    const nextId = String(Date.now()).slice(-4);
    setTables((prev) => [
      ...prev,
      {
        id: nextId,
        name: newTableName.trim(),
        capacity: 4,
        areaId: newTableAreaId,
        status: TABLE_STATUS.AVAILABLE,
      },
    ]);
    setNewTableName('');
    setTableModalOpen(false);
    toast.success('Đã thêm bàn & tạo mã QR mới');
  };

  return (
    <AdminLayout
      actions={
        <button
          type="button"
          onClick={() => setBulkPrintOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B4332] px-4 py-2 text-sm font-semibold text-white hover:bg-[#143326]"
        >
          <Printer className="h-4 w-4" />
          In mã QR hàng loạt
        </button>
      }
    >
      <div className="space-y-8">
        {areas.map((area) => {
          const tablesInArea = tables.filter((t) => t.areaId === area.id);
          const isCollapsed = Boolean(collapsedAreas[area.id]);
          return (
            <section
              key={area.id}
              data-area-id={area.id}
              className={`transition-all ${
                draggedAreaId
                  ? draggedAreaId === area.id
                    ? 'scale-[1.02] rounded-xl bg-[#F9F6EE] px-2 py-1 opacity-100 shadow-sm'
                    : 'opacity-35'
                  : ''
              }`}
            >
              <div className="mb-3 flex items-center justify-between border-b-2 border-[#1B4332] pb-1.5">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onPointerDown={() => handleAreaDragStart(area.id)}
                    style={{ touchAction: 'none' }}
                    className="cursor-grab p-1 text-slate-400 hover:text-[#1B4332] active:cursor-grabbing"
                    title="Nắm kéo để đổi thứ tự khu vực"
                  >
                    <GripVertical className="h-4 w-4 shrink-0" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingArea(area);
                      setAreaName(area.name);
                      setAreaModalOpen(true);
                    }}
                    className="text-left text-lg font-extrabold uppercase tracking-wide text-[#1B4332] hover:underline sm:text-xl"
                  >
                    {area.name}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setCollapsedAreas((prev) => ({ ...prev, [area.id]: !prev[area.id] }))
                  }
                  className="inline-flex items-center gap-1 rounded-lg px-1.5 py-0.5 text-xs font-medium text-slate-500 hover:bg-slate-100"
                >
                  <span>{tablesInArea.length} bàn</span>
                  {isCollapsed ? (
                    <ChevronRight className="h-4 w-4 text-[#1B4332]" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-[#1B4332]" />
                  )}
                </button>
              </div>

              {!draggedAreaId && !isCollapsed && (
                <>
                  {tablesInArea.length === 0 ? (
                    <p className="py-4 text-xs italic text-slate-400">
                      Chưa có bàn nào trong khu vực này.
                    </p>
                  ) : (
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                      {tablesInArea.map((table) => (
                        <button
                          key={table.id}
                          type="button"
                          onClick={() => openTableDetail(table)}
                          className="flex items-center justify-between gap-2 rounded-2xl border border-[#1B4332]/15 bg-white px-4 py-3.5 text-left shadow-xs transition-colors hover:bg-[#F9F6EE]/80"
                        >
                          <span className="font-bold text-slate-900">{table.name}</span>
                          <StatusBadge status={table.status} />
                        </button>
                      ))}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setNewTableAreaId(area.id);
                      setNewTableName('');
                      setTableModalOpen(true);
                    }}
                    className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#1B4332]/30 bg-[#F9F6EE]/70 py-2 text-xs font-semibold text-[#1B4332] hover:bg-[#1B4332]/10"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Thêm bàn mới vào {area.name}
                  </button>
                </>
              )}
            </section>
          );
        })}
      </div>

      {/* Nút Thêm khu vực mới */}
      <button
        type="button"
        onClick={() => {
          setEditingArea(null);
          setAreaName('');
          setAreaModalOpen(true);
        }}
        className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#E9B44C] bg-[#E9B44C]/15 py-3 text-sm font-bold text-[#1A2E22] hover:bg-[#E9B44C]/25"
      >
        <FolderPlus className="h-4 w-4" />
        Thêm khu vực mới
      </button>

      {/* Modal Thêm / Sửa Khu vực */}
      {areaModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#1B4332]">
                {editingArea ? 'Chỉnh sửa khu vực' : 'Thêm khu vực mới'}
              </h3>
              <button
                type="button"
                onClick={() => setAreaModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveArea} className="space-y-4 text-sm">
              <div>
                <label className="mb-1 block font-medium text-slate-700">Tên khu vực</label>
                <input
                  type="text"
                  required
                  value={areaName}
                  onChange={(e) => setAreaName(e.target.value)}
                  placeholder="VD: Trong nhà, Ngoài sân, Gần cửa sổ..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#1B4332]"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                {editingArea ? (
                  <button
                    type="button"
                    onClick={() => {
                      setAreaModalOpen(false);
                      setDeleteCountdown(5);
                      setDeleteAreaTarget(editingArea);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 px-3 py-2 font-medium text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                    Xóa khu vực
                  </button>
                ) : (
                  <span />
                )}
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setAreaModalOpen(false)}
                    className="rounded-xl border border-slate-200 px-4 py-2 font-medium text-slate-600 hover:bg-slate-50"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="rounded-xl bg-[#1B4332] px-4 py-2 font-semibold text-white hover:bg-[#143326]"
                  >
                    {editingArea ? 'Lưu' : 'Thêm'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Khung cảnh báo xóa khu vực (mờ 5s) */}
      {deleteAreaTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl">
            <h3 className="text-lg font-bold text-red-600">Xác nhận xóa khu vực</h3>
            <p className="mt-2 text-sm text-slate-600">
              Khi xóa khu vực <span className="font-bold text-slate-900">{deleteAreaTarget.name}</span>, toàn bộ{' '}
              <span className="font-bold text-red-600">
                {tables.filter((t) => t.areaId === deleteAreaTarget.id).length} bàn
              </span>{' '}
              trong khu vực này cũng sẽ bị xóa.
            </p>
            <div className="mt-5 flex justify-end gap-2 text-sm">
              <button
                type="button"
                onClick={() => setDeleteAreaTarget(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 font-medium text-slate-600 hover:bg-slate-50"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={deleteCountdown > 0}
                onClick={() => {
                  setAreas((prev) => prev.filter((a) => a.id !== deleteAreaTarget.id));
                  setTables((prev) => prev.filter((t) => t.areaId !== deleteAreaTarget.id));
                  toast.success(`Đã xóa khu vực "${deleteAreaTarget.name}"`);
                  setDeleteAreaTarget(null);
                }}
                className={`rounded-xl px-4 py-2 font-semibold text-white ${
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

      {/* Modal Thêm bàn mới */}
      {tableModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#1B4332]">Thêm bàn mới</h3>
              <button
                type="button"
                onClick={() => setTableModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleAddTable} className="space-y-4 text-sm">
              <div>
                <label className="mb-1 block font-medium text-slate-700">Tên bàn</label>
                <input
                  type="text"
                  required
                  value={newTableName}
                  onChange={(e) => setNewTableName(e.target.value)}
                  placeholder="VD: Bàn 07"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#1B4332]"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setTableModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 font-medium text-slate-600 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#1B4332] px-4 py-2 font-semibold text-white hover:bg-[#143326]"
                >
                  Thêm bàn
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Modal Chi tiết bàn: Hiện Mã QR + Sửa + Xóa */}
      {selectedTable && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#1B4332]">{selectedTable.name}</h3>
              <button
                type="button"
                onClick={() => setSelectedTable(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mb-4 flex flex-col items-center rounded-xl border border-slate-100 bg-[#F9F6EE]/60 p-4">
              <QRCodeSVG value={`${origin}/order/${selectedTable.id}`} size={160} />
              <p className="mt-2 break-all text-center text-xs text-slate-500">
                {`${origin}/order/${selectedTable.id}`}
              </p>
              <button
                type="button"
                onClick={printSingleQR}
                className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-[#1B4332]/25 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1B4332] hover:bg-[#1B4332]/10"
              >
                <Printer className="h-3.5 w-3.5" />
                In mã QR bàn này
              </button>
            </div>

            <form onSubmit={handleUpdateTable} className="space-y-3 text-sm">
              <div>
                <label className="mb-1 block font-medium text-slate-700">Tên bàn</label>
                <input
                  type="text"
                  required
                  value={editTableName}
                  onChange={(e) => setEditTableName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#1B4332]"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-slate-700">Khu vực</label>
                <select
                  value={editTableAreaId}
                  onChange={(e) => setEditTableAreaId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#1B4332]"
                >
                  {areas.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-center justify-between gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleDeleteTable}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 px-3 py-2 font-medium text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                  Xóa bàn
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedTable(null)}
                    className="rounded-xl border border-slate-200 px-4 py-2 font-medium text-slate-600 hover:bg-slate-50"
                  >
                    Đóng
                  </button>
                  <button
                    type="submit"
                    className="rounded-xl bg-[#1B4332] px-4 py-2 font-semibold text-white hover:bg-[#143326]"
                  >
                    Lưu sửa
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Modal In mã QR hàng loạt */}
      {bulkPrintOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-2xl bg-white p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#1B4332]">In mã QR hàng loạt ({tables.length} bàn)</h3>
              <button
                type="button"
                onClick={() => setBulkPrintOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid flex-1 grid-cols-2 gap-4 overflow-y-auto p-1 sm:grid-cols-3">
              {tables.map((t) => (
                <div
                  key={t.id}
                  className="flex flex-col items-center rounded-xl border border-slate-200 p-3 text-center"
                >
                  <p className="mb-2 text-sm font-bold text-[#1B4332]">{t.name}</p>
                  <QRCodeSVG value={`${origin}/order/${t.id}`} size={110} />
                </div>
              ))}
            </div>
            <div className="mt-4 flex justify-end gap-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => setBulkPrintOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Đóng
              </button>
              <button
                type="button"
                onClick={() => {
                  window.print();
                  toast.success('Đang mở hộp thoại in hàng loạt');
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B4332] px-4 py-2 text-sm font-semibold text-white hover:bg-[#143326]"
              >
                <Printer className="h-4 w-4" />
                In tất cả
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
