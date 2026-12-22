import { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import {
  CheckCircle2,
  Bell,
  ArrowRightLeft,
  QrCode,
  Printer,
  Split,
  X,
  CalendarCheck,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import { TABLES, TABLE_STATUS, STORE_INFO } from '../../data/mockData';

const AREAS = [
  { id: 'trong-nha', name: 'Trong nhà' },
  { id: 'ngoai-san', name: 'Ngoài sân' },
  { id: 'gan-cua-so', name: 'Gần cửa sổ' },
];

const INITIAL_STAFF_TABLES = TABLES.map((t, idx) => ({
  ...t,
  areaId: idx < 2 ? 'trong-nha' : idx < 4 ? 'ngoai-san' : 'gan-cua-so',
  needsApproval: idx === 0,
  assistanceRequested: idx === 2,
  billTotal: idx === 0 ? 75000 : idx === 2 ? 70000 : 0,
  items:
    idx === 0
      ? [
          { name: 'Combo Ăn Sáng', qty: 1, price: 49000 },
          { name: 'Bạc Xỉu', qty: 1, price: 26000 },
        ]
      : idx === 2
      ? [{ name: 'Trà sữa hương lài lá dứa', qty: 2, price: 35000 }]
      : [],
}));

export default function TableMapPOSPage() {
  const [tables, setTables] = useState(INITIAL_STAFF_TABLES);
  const [selectedTable, setSelectedTable] = useState(null);
  const [voucherCode, setVoucherCode] = useState('');
  const [discount, setDiscount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('vietqr');
  const [targetTableId, setTargetTableId] = useState('');
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [collapsedAreas, setCollapsedAreas] = useState({});
  const [splitModalOpen, setSplitModalOpen] = useState(false);
  const [splitSelectedIdx, setSplitSelectedIdx] = useState([]);
  const [paymentProof, setPaymentProof] = useState(null);
  const proofInputRef = useRef(null);

  const preOrders = (() => {
    try {
      return JSON.parse(localStorage.getItem('udw-preorders') || '[]');
    } catch {
      return [];
    }
  })();

  const openTable = (t) => {
    setSelectedTable(t);
    setVoucherCode('');
    setDiscount(0);
    setTargetTableId('');
    setPaymentProof(null);
  };

  const updateTable = (id, patch) => {
    setTables((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        const next = { ...t, ...patch };
        if (selectedTable?.id === id) setSelectedTable(next);
        return next;
      })
    );
  };

  const handleApplyVoucher = () => {
    const code = voucherCode.trim().toUpperCase();
    if (!selectedTable) return;
    if (code === 'TOTALE10') {
      setDiscount(Math.round(selectedTable.billTotal * 0.1));
      toast.success('Đã áp dụng mã giảm 10%');
    } else if (code === 'GIAM15K') {
      setDiscount(15000);
      toast.success('Đã áp dụng mã giảm 15.000đ');
    } else {
      toast.error('Mã giảm giá không hợp lệ (Thử: TOTALE10 hoặc GIAM15K)');
    }
  };

  const handleMoveOrMerge = (mode) => {
    if (!selectedTable || !targetTableId) return;
    const target = tables.find((t) => t.id === targetTableId);
    if (!target) return;
    setTables((prev) =>
      prev.map((t) => {
        if (t.id === targetTableId) {
          return {
            ...t,
            status: TABLE_STATUS.OCCUPIED,
            billTotal: t.billTotal + selectedTable.billTotal,
            items: [...t.items, ...selectedTable.items],
          };
        }
        if (t.id === selectedTable.id) {
          return {
            ...t,
            status: TABLE_STATUS.AVAILABLE,
            billTotal: 0,
            items: [],
            needsApproval: false,
            assistanceRequested: false,
          };
        }
        return t;
      })
    );
    setSelectedTable(null);
    toast.success(`Đã ${mode === 'move' ? 'chuyển' : 'ghép'} ${selectedTable.name} sang ${target.name}`);
  };

  const handleCloseSession = () => {
    if (!selectedTable) return;
    if (paymentMethod === 'vietqr' && !paymentProof) {
      toast('Vui lòng chụp / chọn ảnh chuyển khoản của khách');
      proofInputRef.current?.click();
      return;
    }
    updateTable(selectedTable.id, {
      status: TABLE_STATUS.AVAILABLE,
      billTotal: 0,
      items: [],
      needsApproval: false,
      assistanceRequested: false,
    });
    setPaymentProof(null);
    setSelectedTable(null);
    toast.success(`Đã thanh toán & đóng phiên ${selectedTable.name}`);
  };

  const finalAmount = Math.max(0, (selectedTable?.billTotal || 0) - discount);
  const vietQrUrl = `https://img.vietqr.io/image/${STORE_INFO.vietQr.bankId}-${STORE_INFO.vietQr.accountNo}-compact2.png?amount=${finalAmount}&addInfo=${encodeURIComponent(
    `THANH TOAN ${selectedTable?.name || 'BAN'}`
  )}&accountName=${encodeURIComponent(STORE_INFO.vietQr.accountName)}`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <div className="mb-5 flex flex-wrap items-center justify-end gap-3">
        <button
          type="button"
          onClick={() => setCheckInOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B4332] px-4 py-2 text-sm font-semibold text-white hover:bg-[#143326]"
        >
          <CalendarCheck className="h-4 w-4" />
          Check-in Đặt trước ({preOrders.length})
        </button>
      </div>

      {/* Sơ đồ bàn phân khu giống Admin */}
      <div className="space-y-8">
        {AREAS.map((area) => {
          const tablesInArea = tables.filter((t) => t.areaId === area.id);
          const isCollapsed = Boolean(collapsedAreas[area.id]);
          return (
            <section key={area.id}>
              <div className="mb-3 flex items-center justify-between border-b-2 border-[#1B4332] pb-1.5">
                <h2 className="text-lg font-extrabold uppercase tracking-wide text-[#1B4332] sm:text-xl">
                  {area.name}
                </h2>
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

              {!isCollapsed && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                  {tablesInArea.map((t) => {
                    const borderColor = t.assistanceRequested
                      ? 'border-red-400 bg-red-50/40'
                      : t.needsApproval
                      ? 'border-[#E9B44C] bg-[#E9B44C]/10'
                      : t.status === TABLE_STATUS.OCCUPIED
                      ? 'border-amber-300 bg-white'
                      : 'border-[#1B4332]/15 bg-white';

                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => openTable(t)}
                        className={`flex flex-col justify-between gap-2 rounded-2xl border px-3.5 py-3 text-left shadow-xs transition-colors hover:bg-[#F9F6EE]/80 ${borderColor}`}
                      >
                        <div className="flex w-full items-center justify-between gap-1">
                          <span className="font-bold text-slate-900">{t.name}</span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              t.assistanceRequested
                                ? 'bg-red-100 text-red-700'
                                : t.status === TABLE_STATUS.OCCUPIED
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {t.assistanceRequested
                              ? 'Hỗ trợ'
                              : t.status === TABLE_STATUS.OCCUPIED
                              ? 'Có khách'
                              : 'Trống'}
                          </span>
                        </div>
                        <div className="flex w-full items-center justify-between text-[11px]">
                          <span className="font-bold text-[#1B4332]">
                            {t.billTotal > 0 ? `${t.billTotal.toLocaleString('vi-VN')}đ` : '—'}
                          </span>
                          {t.needsApproval && (
                            <span className="rounded bg-[#E9B44C] px-1.5 py-0.5 text-[10px] font-bold text-[#1A2E22]">
                              Duyệt
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* Modal Chi tiết bàn & Thanh toán */}
      {selectedTable && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="flex max-h-[90vh] w-full max-w-lg flex-col rounded-2xl bg-white p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-[#1B4332]">{selectedTable.name}</h3>
                <p className="text-xs text-slate-500">{selectedTable.area}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTable(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto pr-1 text-sm">
              <div className="flex flex-wrap gap-2">
                {selectedTable.needsApproval && (
                  <button
                    type="button"
                    onClick={() => {
                      updateTable(selectedTable.id, {
                        needsApproval: false,
                        status: TABLE_STATUS.OCCUPIED,
                      });
                      toast.success('Đã duyệt đơn đầu phiên & chuyển xuống bếp');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B4332] px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Duyệt đơn đầu phiên
                  </button>
                )}
                {selectedTable.assistanceRequested && (
                  <button
                    type="button"
                    onClick={() => {
                      updateTable(selectedTable.id, { assistanceRequested: false });
                      toast.success('Đã xử lý yêu cầu hỗ trợ');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    <Bell className="h-3.5 w-3.5" />
                    Xong hỗ trợ
                  </button>
                )}
                {selectedTable.billTotal > 0 && (
                  <button
                    type="button"
                    onClick={() => toast.success('Đã đánh dấu Đã phục vụ (SERVED)')}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#1B4332]/25 px-3 py-1.5 text-xs font-semibold text-[#1B4332]"
                  >
                    Đã phục vụ
                  </button>
                )}
              </div>

              {selectedTable.billTotal > 0 && (
                <div className="rounded-xl border border-slate-200 bg-[#F9F6EE]/60 p-3">
                  <p className="mb-2 text-xs font-bold text-[#1B4332]">Chuyển / Ghép bàn</p>
                  <div className="flex flex-wrap gap-2">
                    <select
                      value={targetTableId}
                      onChange={(e) => setTargetTableId(e.target.value)}
                      className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none"
                    >
                      <option value="">Chọn bàn đích...</option>
                      {tables
                        .filter((t) => t.id !== selectedTable.id)
                        .map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name} ({t.area})
                          </option>
                        ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => handleMoveOrMerge('move')}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium hover:bg-slate-50"
                    >
                      <ArrowRightLeft className="h-3 w-3" />
                      Chuyển
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoveOrMerge('merge')}
                      className="rounded-lg bg-[#E9B44C] px-2.5 py-1.5 text-xs font-semibold text-[#1A2E22]"
                    >
                      Ghép bàn
                    </button>
                  </div>
                </div>
              )}

              {selectedTable.items.length > 0 && (
                <div className="rounded-xl border border-slate-200 p-3">
                  <p className="mb-2 text-xs font-bold text-[#1B4332]">Chi tiết hóa đơn</p>
                  <div className="space-y-1 text-xs">
                    {selectedTable.items.map((it, idx) => (
                      <div key={idx} className="flex justify-between">
                        <span>
                          {it.name} x{it.qty}
                        </span>
                        <span className="font-medium">
                          {(it.price * it.qty).toLocaleString('vi-VN')}đ
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 flex gap-2">
                    <input
                      type="text"
                      value={voucherCode}
                      onChange={(e) => setVoucherCode(e.target.value)}
                      placeholder="Mã giảm giá (TOTALE10 / GIAM15K)"
                      className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleApplyVoucher}
                      className="rounded-lg bg-[#1B4332] px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Áp dụng
                    </button>
                  </div>
                  <div className="mt-3 flex justify-between border-t border-slate-100 pt-2 font-bold text-[#1B4332]">
                    <span>Cần thanh toán:</span>
                    <span>{finalAmount.toLocaleString('vi-VN')}đ</span>
                  </div>
                </div>
              )}

              {selectedTable.billTotal > 0 && (
                <div className="rounded-xl border border-slate-200 p-3">
                  <div className="mb-2 flex gap-2">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('vietqr')}
                      className={`flex-1 rounded-lg py-1.5 text-xs font-semibold ${
                        paymentMethod === 'vietqr'
                          ? 'bg-[#1B4332] text-white'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      VietQR (KienlongBank)
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('cash')}
                      className={`flex-1 rounded-lg py-1.5 text-xs font-semibold ${
                        paymentMethod === 'cash'
                          ? 'bg-[#1B4332] text-white'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      Tiền mặt
                    </button>
                  </div>
                  {paymentMethod === 'vietqr' && (
                    <div className="flex flex-col items-center py-2">
                      <img
                        src={vietQrUrl}
                        alt="VietQR"
                        className="h-44 w-44 rounded-xl border border-slate-200 object-contain"
                      />
                      <p className="mt-1 text-[11px] text-slate-500">
                        {STORE_INFO.vietQr.bankId} • {STORE_INFO.vietQr.accountNo} • {STORE_INFO.vietQr.accountName}
                      </p>

                      <div className="mt-3 w-full">
                        <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#1B4332]/40 bg-[#F9F6EE]/70 px-3 py-2.5 text-center text-xs font-semibold text-[#1B4332] hover:bg-[#1B4332]/10">
                          <span>
                            {paymentProof
                              ? 'Đã đính kèm ảnh chuyển khoản (Bấm để đổi)'
                              : 'Chụp / Tải ảnh chuyển khoản (Bắt buộc)'}
                          </span>
                          <input
                            ref={proofInputRef}
                            type="file"
                            accept="image/*"
                            capture="environment"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                setPaymentProof(URL.createObjectURL(file));
                                toast.success('Đã đính kèm ảnh xác nhận chuyển khoản');
                              }
                            }}
                            className="hidden"
                          />
                        </label>
                        {paymentProof && (
                          <img
                            src={paymentProof}
                            alt="Ảnh chuyển khoản"
                            className="mx-auto mt-2 h-24 rounded-lg border border-slate-200 object-cover"
                          />
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {selectedTable.billTotal > 0 && (
              <div className="mt-4 flex flex-wrap justify-between gap-2 border-t border-slate-100 pt-3">
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setSplitSelectedIdx([]);
                      setSplitModalOpen(true);
                    }}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
                  >
                    Tách bill
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
                  >
                    In bill
                  </button>
                </div>
                <button
                  type="button"
                  onClick={handleCloseSession}
                  className="rounded-xl bg-[#1B4332] px-4 py-2 text-xs font-semibold text-white hover:bg-[#143326]"
                >
                  Xác nhận thanh toán
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal Tách bill chọn món thành 2 hóa đơn */}
      {splitModalOpen && selectedTable && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="flex max-h-[85vh] w-full max-w-md flex-col rounded-2xl bg-white p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#1B4332]">Tách hóa đơn — {selectedTable.name}</h3>
              <button
                type="button"
                onClick={() => setSplitModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mb-3 text-xs text-slate-500">
              Chọn các món muốn tách sang <strong>Bill 1</strong> (các món còn lại giữ ở <strong>Bill 2</strong>):
            </p>
            <div className="flex-1 space-y-2 overflow-y-auto pr-1 text-sm">
              {selectedTable.items.map((it, idx) => {
                const checked = splitSelectedIdx.includes(idx);
                return (
                  <label
                    key={idx}
                    className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 px-3 py-2.5 hover:bg-[#F9F6EE]/70"
                  >
                    <div className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setSplitSelectedIdx((prev) =>
                            checked ? prev.filter((i) => i !== idx) : [...prev, idx]
                          )
                        }
                        className="h-4 w-4 accent-[#1B4332]"
                      />
                      <span className="font-medium text-slate-800">
                        {it.name} x{it.qty}
                      </span>
                    </div>
                    <span className="font-bold text-[#1B4332]">
                      {(it.price * it.qty).toLocaleString('vi-VN')}đ
                    </span>
                  </label>
                );
              })}
            </div>

            {(() => {
              const bill1Total = selectedTable.items
                .filter((_, idx) => splitSelectedIdx.includes(idx))
                .reduce((s, i) => s + i.price * i.qty, 0);
              const bill2Total = Math.max(0, selectedTable.billTotal - bill1Total);
              const splitQrUrl = `https://img.vietqr.io/image/${STORE_INFO.vietQr.bankId}-${STORE_INFO.vietQr.accountNo}-compact2.png?amount=${bill1Total}&addInfo=${encodeURIComponent(
                `TACH BILL ${selectedTable.name}`
              )}&accountName=${encodeURIComponent(STORE_INFO.vietQr.accountName)}`;

              return (
                <div className="mt-4 border-t border-slate-100 pt-3 text-xs">
                  <div className="flex justify-between font-bold text-[#1B4332]">
                    <span>Bill 1 (Tách riêng):</span>
                    <span>{bill1Total.toLocaleString('vi-VN')}đ</span>
                  </div>
                  <div className="mt-1 flex justify-between text-slate-500">
                    <span>Bill 2 (Còn lại ở bàn):</span>
                    <span>{bill2Total.toLocaleString('vi-VN')}đ</span>
                  </div>

                  {bill1Total > 0 && (
                    <div className="my-3 flex flex-col items-center">
                      <img
                        src={splitQrUrl}
                        alt="VietQR Bill 1"
                        className="h-32 w-32 rounded-xl border border-slate-200 object-contain"
                      />
                    </div>
                  )}

                  <div className="mt-3 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setSplitModalOpen(false)}
                      className="rounded-xl border border-slate-200 px-4 py-2 font-medium text-slate-600 hover:bg-slate-50"
                    >
                      Hủy
                    </button>
                    <button
                      type="button"
                      disabled={bill1Total === 0}
                      onClick={() => {
                        const remainingItems = selectedTable.items.filter(
                          (_, idx) => !splitSelectedIdx.includes(idx)
                        );
                        updateTable(selectedTable.id, {
                          items: remainingItems,
                          billTotal: bill2Total,
                          status:
                            remainingItems.length === 0
                              ? TABLE_STATUS.AVAILABLE
                              : TABLE_STATUS.OCCUPIED,
                        });
                        setSplitModalOpen(false);
                        if (remainingItems.length === 0) setSelectedTable(null);
                        toast.success(
                          `Đã thu Bill 1 (${bill1Total.toLocaleString('vi-VN')}đ)`
                        );
                      }}
                      className="rounded-xl bg-[#1B4332] px-4 py-2 font-semibold text-white hover:bg-[#143326] disabled:opacity-40"
                    >
                      Xác nhận thu Bill 1
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* Modal Check-in đơn đặt trước */}
      {checkInOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#1B4332]">Check-in Đơn đặt trước</h3>
              <button
                type="button"
                onClick={() => setCheckInOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {preOrders.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">
                Chưa có đơn đặt trước nào.
              </p>
            ) : (
              <div className="max-h-72 space-y-2 overflow-y-auto">
                {preOrders.map((po) => (
                  <div
                    key={po.code}
                    className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-xs"
                  >
                    <div>
                      <p className="font-bold text-[#1B4332]">
                        {po.code} • {po.name}
                      </p>
                      <p className="text-slate-500">
                        {po.phone} • {po.total.toLocaleString('vi-VN')}đ
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const freeTable = tables.find((t) => t.status === TABLE_STATUS.AVAILABLE);
                        if (!freeTable) {
                          toast.error('Hiện không còn bàn trống');
                          return;
                        }
                        updateTable(freeTable.id, {
                          status: TABLE_STATUS.OCCUPIED,
                          billTotal: po.total,
                          items: po.items.map((i) => ({ name: i.name, qty: i.quantity, price: i.price })),
                        });
                        setCheckInOpen(false);
                        toast.success(`Đã gán ${po.code} vào ${freeTable.name} & chuyển bếp`);
                      }}
                      className="rounded-lg bg-[#1B4332] px-3 py-1.5 font-semibold text-white"
                    >
                      Gán bàn trống
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
