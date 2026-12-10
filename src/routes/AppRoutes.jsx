import { Navigate, Route, Routes } from 'react-router-dom';
import { ROLES } from '../data/mockData';
import ProtectedRoute from './ProtectedRoute';

import LoginPage from '../pages/auth/LoginPage';
import OrderMenuPage from '../pages/customer/OrderMenuPage';
import OrderStatusPage from '../pages/customer/OrderStatusPage';
import KitchenKDSPage from '../pages/kitchen/KitchenKDSPage';
import TableMapPOSPage from '../pages/staff/TableMapPOSPage';
import AdminDashboardPage from '../pages/admin/AdminDashboardPage';
import MenuManagerPage from '../pages/admin/MenuManagerPage';
import QRTableManagerPage from '../pages/admin/QRTableManagerPage';

export default function AppRoutes() {
  return (
    <Routes>
      {/* Mặc định chuyển hướng sang bàn 1 để demo luồng khách gọi món */}
      <Route path="/" element={<Navigate to="/order/1" replace />} />

      {/* Public: Đăng nhập nội bộ & Khách quét QR gọi món */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/order/:tableId" element={<OrderMenuPage />} />
      <Route path="/order/:tableId/status" element={<OrderStatusPage />} />

      {/* Kitchen (Bếp / Bar) */}
      <Route element={<ProtectedRoute allowedRoles={[ROLES.KITCHEN, ROLES.ADMIN]} />}>
        <Route path="/kitchen" element={<KitchenKDSPage />} />
      </Route>

      {/* Staff (Thu ngân / Phục vụ) */}
      <Route element={<ProtectedRoute allowedRoles={[ROLES.STAFF, ROLES.ADMIN]} />}>
        <Route path="/staff" element={<TableMapPOSPage />} />
      </Route>

      {/* Admin (Quản trị) */}
      <Route element={<ProtectedRoute allowedRoles={[ROLES.ADMIN]} />}>
        <Route path="/admin" element={<AdminDashboardPage />} />
        <Route path="/admin/menu" element={<MenuManagerPage />} />
        <Route path="/admin/tables" element={<QRTableManagerPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/order/1" replace />} />
    </Routes>
  );
}

