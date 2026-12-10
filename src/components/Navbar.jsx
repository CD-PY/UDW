import { Link, useNavigate } from 'react-router-dom';
import { Coffee, LogOut, User } from 'lucide-react';
import { useAuthStore } from '../store/authStore';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-2 font-bold text-slate-900">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-600 text-white">
            <Coffee className="h-4 w-4" />
          </span>
          <span>QR Order</span>
        </Link>

        <nav className="hidden items-center gap-4 text-sm font-medium text-slate-600 md:flex">
          <Link to="/order/1" className="hover:text-amber-600">
            Khách gọi món
          </Link>
          <Link to="/kitchen" className="hover:text-amber-600">
            Bếp (KDS)
          </Link>
          <Link to="/staff" className="hover:text-amber-600">
            Thu ngân (POS)
          </Link>
          <Link to="/admin" className="hover:text-amber-600">
            Quản trị
          </Link>
        </nav>

        <div className="flex items-center gap-3">
          {isAuthenticated && user ? (
            <>
              <span className="flex items-center gap-1.5 text-sm text-slate-700">
                <User className="h-4 w-4 text-slate-400" />
                <span className="hidden sm:inline">{user.name}</span>
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                <LogOut className="h-3.5 w-3.5" />
                Đăng xuất
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-700"
            >
              Đăng nhập nội bộ
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

