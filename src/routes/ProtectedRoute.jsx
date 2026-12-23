import { Navigate, Outlet } from 'react-router-dom';
import { ROLES } from '../data/mockData';
import { getHomeRouteByRole, useAuthStore } from '../store/authStore';

export default function ProtectedRoute({ allowedRoles }) {
  const { isAuthenticated, user, loading } = useAuthStore();

  if (loading) {
    return (
      <div className="flex min-h-[calc(100vh-3.5rem)] items-center justify-center bg-[#F9F6EE]">
        <div className="flex flex-col items-center gap-3 text-sm text-[#1B4332]">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#1B4332]/20 border-t-[#1B4332]" />
          <span>Đang kiểm tra phiên đăng nhập...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user || user.isActive === false) {
    return <Navigate to="/login" replace />;
  }

  // ADMIN luôn có quyền truy cập toàn bộ khu vực vận hành
  if (user.role === ROLES.ADMIN) {
    return <Outlet />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={getHomeRouteByRole(user.role)} replace />;
  }

  return <Outlet />;
}
