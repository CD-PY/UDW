import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuthStore, getHomeRouteByRole } from '../../store/authStore';
import { STORE_INFO } from '../../data/mockData';
import { isFirebaseConfigured } from '../../config/firebase';
import { Button } from '../../components';

export default function LoginPage() {
  const [identifier, setIdentifier] = useState(isFirebaseConfigured ? '' : 'admin');
  const [password, setPassword] = useState(isFirebaseConfigured ? '' : '123');
  const [submitting, setSubmitting] = useState(false);
  const login = useAuthStore((s) => s.login);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await login(identifier, password);
      if (!res.success) {
        toast.error(res.message);
        return;
      }
      toast.success(`Xin chào, ${res.user.name}!`);
      navigate(getHomeRouteByRole(res.user.role));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-3.5rem)] items-center justify-center bg-[#F9F6EE] px-4">
      <div className="w-full max-w-md rounded-2xl border border-[#1B4332]/15 bg-white p-6 shadow-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <img
            src={STORE_INFO.logo}
            alt={STORE_INFO.name}
            className="mb-3 h-14 w-14 rounded-2xl border border-[#3A403D]/20 object-cover"
          />
          <h1 className="text-xl font-bold text-[#1B4332]">{STORE_INFO.shortName}</h1>
          <p className="mt-1 text-sm text-slate-500">
            Đăng nhập nội bộ (Quản trị, Thu ngân, Phục vụ, Bếp)
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              {isFirebaseConfigured ? 'Email nhân viên' : 'Email / Tài khoản'}
            </label>
            <input
              type={isFirebaseConfigured ? 'email' : 'text'}
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1B4332] focus:outline-none"
              placeholder={
                isFirebaseConfigured
                  ? 'nhanvien@totalecoffee.vn'
                  : 'admin / staff / cashier / kitchen'
              }
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Mật khẩu
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1B4332] focus:outline-none"
              placeholder="Nhập mật khẩu"
              required
            />
          </div>
          <Button type="submit" disabled={submitting} className="w-full">
            {submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </Button>
        </form>

        {!isFirebaseConfigured && (
          <div className="mt-5 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
            <p className="font-semibold text-slate-700">
              Chế độ Demo (chưa cấu hình .env Firebase — mật khẩu: 123):
            </p>
            <p>• admin — Quản trị viên</p>
            <p>• staff — Nhân viên Phục vụ</p>
            <p>• cashier — Thu ngân</p>
            <p>• kitchen — Bếp trưởng / Barista</p>
          </div>
        )}
      </div>
    </div>
  );
}
