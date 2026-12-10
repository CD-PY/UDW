import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Coffee } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { ROLES } from '../../data/mockData';
import { Button } from '../../components';

export default function LoginPage() {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('123');
  const login = useAuthStore((s) => s.login);
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    const res = login(username, password);
    if (!res.success) {
      toast.error(res.message);
      return;
    }

    toast.success(`Xin chào, ${res.user.name}!`);
    if (res.user.role === ROLES.KITCHEN) navigate('/kitchen');
    else if (res.user.role === ROLES.STAFF) navigate('/staff');
    else navigate('/admin');
  };

  return (
    <div className="flex min-h-[calc(100vh-3.5rem)] items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-amber-600 text-white">
            <Coffee className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">Đăng nhập hệ thống</h1>
          <p className="mt-1 text-sm text-slate-500">
            Dành cho Quản trị, Thu ngân và Bếp/Pha chế
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Tài khoản
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
              placeholder="admin / staff / kitchen"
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
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
              placeholder="123"
              required
            />
          </div>
          <Button type="submit" className="w-full">
            Đăng nhập
          </Button>
        </form>

        <div className="mt-5 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
          <p className="font-semibold text-slate-700">Tài khoản mẫu (mật khẩu: 123):</p>
          <p>• admin — Quản trị viên</p>
          <p>• staff — Thu ngân / Phục vụ</p>
          <p>• kitchen — Bếp trưởng / Barista</p>
        </div>
      </div>
    </div>
  );
}

