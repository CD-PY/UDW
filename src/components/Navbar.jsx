import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogOut, User } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { ROLES, STORE_INFO } from '../data/mockData';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuthStore();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const isAdminPage = pathname.startsWith('/admin');
  const isCustomerPage = pathname.startsWith('/order') || pathname.startsWith('/pre-order');
  const tableMatch = pathname.match(/^\/order\/([^/]+)/);
  const qrTableId = tableMatch?.[1];
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4">
        {isAdminPage ? (
          <div className="h-9 w-9" />
        ) : (
          <Link to="/" className="flex items-center gap-2 font-bold text-[#1B4332]">
            <img
              src={STORE_INFO.logo}
              alt={STORE_INFO.name}
              className="h-9 w-9 rounded-lg border border-[#3A403D]/20 object-cover"
            />
          </Link>
        )}

        {qrTableId ? (
          <div className="flex items-center justify-center">
            <span className="rounded-full bg-[#1B4332]/10 px-4 py-1 text-sm font-bold text-[#1B4332]">
              Bàn {qrTableId}
            </span>
          </div>
        ) : (
          <nav className="hidden items-center gap-4 text-sm font-medium text-slate-600 md:flex">
          {!isAuthenticated && (
            <Link to="/order/1" className="hover:text-[#1B4332]">
              Khách gọi món
            </Link>
          )}
          {isAuthenticated && user?.role === ROLES.KITCHEN && (
            <Link to="/kitchen" className="hover:text-[#1B4332]">
              Bếp (KDS)
            </Link>
          )}
          {isAuthenticated && user?.role === ROLES.STAFF && (
            <Link to="/staff" className="hover:text-[#1B4332]">
              Thu ngân (POS)
            </Link>
          )}
          {isAuthenticated && user?.role === ROLES.ADMIN && (
            <Link to="/admin" className="hover:text-[#1B4332]">
              Quản trị
            </Link>
          )}
        </nav>
        )}

        <div className="relative flex items-center gap-3">
          {isCustomerPage ? (
            qrTableId ? (
              <Link
                to={`/order/${qrTableId}/status`}
                className="rounded-lg bg-[#1B4332] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#143326]"
              >
                Thực đơn
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent('udw-open-preorder-lookup'))}
                className="rounded-lg bg-[#1B4332] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#143326]"
              >
                Thực đơn
              </button>
            )
          ) : isAuthenticated && user ? (
            <>
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                className="flex items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pl-1 pr-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#1B4332] text-white">
                  <User className="h-4 w-4" />
                </span>
                <span>{user.name}</span>
              </button>
              {menuOpen && (
                <div className="absolute right-0 top-11 z-50 w-40 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-red-600 hover:bg-red-50"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Đăng xuất
                  </button>
                </div>
              )}
            </>
          ) : (
            <Link
              to="/login"
              className="rounded-lg bg-[#1B4332] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#143326]"
            >
              Đăng nhập
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

