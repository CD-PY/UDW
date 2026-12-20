import { useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, UtensilsCrossed, QrCode, Users, Tag, Settings, Menu } from 'lucide-react';
import { STORE_INFO } from '../data/mockData';

const ADMIN_NAV = [
  { to: '/admin', label: 'Tổng quan', icon: LayoutDashboard },
  { to: '/admin/menu', label: 'Quản lý Thực đơn', icon: UtensilsCrossed },
  { to: '/admin/tables', label: 'Quản lý Bàn & QR', icon: QrCode },
  { to: '/admin/users', label: 'Quản lý Nhân viên', icon: Users },
  { to: '/admin/promotions', label: 'Khuyến mãi', icon: Tag },
  { to: '/admin/settings', label: 'Cài đặt Quán', icon: Settings },
];

export default function AdminLayout({ title, subtitle, actions, children }) {
  const { pathname } = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [pos, setPos] = useState({ x: 16, y: 8 });
  const dragRef = useRef({ active: false, moved: false, startX: 0, startY: 0, origX: 16, origY: 8 });

  const handlePointerDown = (e) => {
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      origX: pos.x,
      origY: pos.y,
    };
  };

  const handlePointerMove = (e) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) {
      dragRef.current.moved = true;
    }
    const maxX = window.innerWidth - 48;
    const maxY = window.innerHeight - 48;
    setPos({
      x: Math.max(8, Math.min(maxX, dragRef.current.origX + dx)),
      y: Math.max(6, Math.min(maxY, dragRef.current.origY + dy)),
    });
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const handleClick = () => {
    if (!dragRef.current.moved) {
      setDrawerOpen(true);
    }
  };

  const renderNavItems = (onItemClick) => (
    <nav className="flex flex-col gap-1.5">
      {ADMIN_NAV.map((item) => {
        const Icon = item.icon;
        const active = pathname === item.to;
        return (
          <Link
            key={item.to}
            to={item.to}
            onClick={onItemClick}
            className={`flex items-center gap-2.5 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
              active
                ? 'bg-[#E9B44C] font-semibold text-[#1A2E22]'
                : 'text-white/85 hover:bg-white/10 hover:text-white'
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="mx-auto flex min-h-[calc(100vh-3.5rem)] max-w-7xl flex-col gap-6 px-4 py-6 lg:flex-row">
      {/* Icon 3 gạch nổi có thể kéo thả tự do trên mobile/tablet (ẩn khi menu đang mở) */}
      {!drawerOpen && (
        <button
          type="button"
          aria-label="Mở menu quản trị"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onClick={handleClick}
          style={{ left: `${pos.x}px`, top: `${pos.y}px`, touchAction: 'none' }}
          className="fixed z-50 flex h-10 w-10 cursor-grab items-center justify-center rounded-full bg-[#1B4332] text-white shadow-lg active:cursor-grabbing lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>
      )}

      {/* Drawer xổ từ trái qua phải trên mobile/tablet */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-64 flex-col bg-[#1B4332] p-4 text-white shadow-xl">
            <div className="mb-6 flex items-center justify-between border-b border-white/15 pb-4">
              <div className="flex items-center gap-2.5">
                <img
                  src={STORE_INFO.logo}
                  alt={STORE_INFO.name}
                  className="h-9 w-9 rounded-xl border border-white/20 object-cover"
                />
                <div>
                  <p className="text-sm font-bold">{STORE_INFO.shortName}</p>
                  <p className="text-xs text-white/70">Quản trị hệ thống</p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Đóng menu quản trị"
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg p-1.5 text-white/90 hover:bg-white/10 hover:text-white"
              >
                <Menu className="h-5 w-5" />
              </button>
            </div>
            {renderNavItems(() => setDrawerOpen(false))}
          </aside>
        </div>
      )}

      {/* Sidebar cố định trên Desktop */}
      <aside className="hidden w-64 shrink-0 rounded-2xl bg-[#1B4332] p-4 text-white shadow-sm lg:block">
        <div className="mb-6 flex items-center gap-3 border-b border-white/15 pb-4">
          <img
            src={STORE_INFO.logo}
            alt={STORE_INFO.name}
            className="h-10 w-10 rounded-xl border border-white/20 object-cover"
          />
          <div className="min-w-0">
            <p className="truncate text-sm font-bold">{STORE_INFO.shortName}</p>
            <p className="text-xs text-white/70">Quản trị hệ thống</p>
          </div>
        </div>
        {renderNavItems()}
      </aside>

      {/* Nội dung chính */}
      <main className="min-w-0 flex-1">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-[#1B4332]">{title}</h1>
            {subtitle && <p className="mt-0.5 text-sm text-slate-600">{subtitle}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
        {children}
      </main>
    </div>
  );
}
