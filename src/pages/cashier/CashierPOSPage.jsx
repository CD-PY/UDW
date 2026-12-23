import { CreditCard } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function CashierPOSPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="rounded-2xl border border-[#1B4332]/15 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#1B4332]/10 text-[#1B4332]">
          <CreditCard className="h-7 w-7" />
        </div>
        <h1 className="text-2xl font-bold text-[#1B4332]">Khu vực Thu ngân (POS)</h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
          Trang placeholder chuẩn bị cho Giai đoạn 2 (Issue Mục 13): hóa đơn tổng theo phiên,
          tách bill, áp dụng voucher, thanh toán VietQR động và đóng phiên bàn.
        </p>
        <Link
          to="/staff"
          className="mt-6 inline-flex items-center rounded-xl bg-[#1B4332] px-4 py-2 text-sm font-semibold text-white hover:bg-[#143326]"
        >
          Tạm xem Sơ đồ bàn & Thanh toán
        </Link>
      </div>
    </div>
  );
}

