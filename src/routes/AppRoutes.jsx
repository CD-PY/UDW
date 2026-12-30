import { Navigate, Route, Routes } from 'react-router-dom';
import { ROLES } from '../data/mockData';
import { getHomeRouteByRole, useAuthStore } from '../store/authStore';
import ProtectedRoute from './ProtectedRoute';

import LoginPage from '../pages/auth/LoginPage';
import OrderMenuPage from '../pages/customer/OrderMenuPage';
import OrderStatusPage from '../pages/customer/OrderStatusPage';
import KitchenKDSPage from '../pages/kitchen/KitchenKDSPage';
import TableMapPOSPage from '../pages/staff/TableMapPOSPage';
import CashierPOSPage from '../pages/cashier/CashierPOSPage';
import AdminDashboardPage from '../pages/admin/AdminDashboardPage';
import MenuManagerPage from '../pages/admin/MenuManagerPage';
import QRTableManagerPage from '../pages/admin/QRTableManagerPage';
import UserManagerPage from '../pages/admin/UserManagerPage';
import PromotionManagerPage from '../pages/admin/PromotionManagerPage';
import SettingsPage from '../pages/admin/SettingsPage';

function HomeRedirect() {
  const { isAuthenticated, user } = useAuthStore();
  if (isAuthenticated && user) {
    return <Navigate to={getHomeRouteByRole(user.role)} replace />;
  }
  return <Navigate to="/order/1" replace />;
}

export default function AppRoutes() {
  return (
    <Routes>
      {/* Điều hướng mặc định theo vai trò đang đăng nhập */}
      <Route path="/" element={<HomeRedirect />} />

      {/* Public: Đăng nhập nội bộ & Khách quét QR gọi món / Đặt trước */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/noi-bo" element={<LoginPage />} />
      <Route path="/order" element={<OrderMenuPage />} />
      <Route path="/pre-order" element={<OrderMenuPage />} />
      <Route path="/order/:tableId" element={<OrderMenuPage />} />
      <Route path="/order/:tableId/status" element={<OrderStatusPage />} />

      {/* Kitchen (Bếp / Bar) */}
      <Route element={<ProtectedRoute allowedRoles={[ROLES.KITCHEN, ROLES.ADMIN]} />}>
        <Route path="/kitchen" element={<KitchenKDSPage />} />
      </Route>

      {/* Staff (Phục vụ) */}
      <Route element={<ProtectedRoute allowedRoles={[ROLES.STAFF, ROLES.ADMIN]} />}>
        <Route path="/staff" element={<TableMapPOSPage />} />
        <Route path="/staff/tables" element={<TableMapPOSPage />} />
      </Route>

      {/* Cashier (Thu ngân) */}
      <Route element={<ProtectedRoute allowedRoles={[ROLES.CASHIER, ROLES.ADMIN]} />}>
        <Route path="/cashier" element={<CashierPOSPage />} />
      </Route>

      {/* Admin (Quản trị) */}
      <Route element={<ProtectedRoute allowedRoles={[ROLES.ADMIN]} />}>
        <Route path="/admin" element={<AdminDashboardPage />} />
        <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
        <Route path="/admin/menu" element={<MenuManagerPage />} />
        <Route path="/admin/tables" element={<QRTableManagerPage />} />
        <Route path="/admin/users" element={<UserManagerPage />} />
        <Route path="/admin/promotions" element={<PromotionManagerPage />} />
        <Route path="/admin/settings" element={<SettingsPage />} />
      </Route>

      <Route path="*" element={<HomeRedirect />} />
    </Routes>
  );
}
