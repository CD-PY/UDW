# Trạng thái hiện tại của dự án (Current Status)

> **LƯU Ý:** Tài liệu này hiện tại chỉ là bản **demo / nháp khung**, chưa chính thức và không phải nội dung thật của dự án.

**Cập nhật lần cuối:** 2026-12-10

## 1. Hạ tầng & Cấu hình đã hoàn thành
- [x] Khởi tạo Git và kết nối remote `https://github.com/CD-PY/UDW.git`.
- [x] Thiết lập nhánh `main` và nhánh `dev`.
- [x] Khởi tạo dự án Vite + ReactJS (JavaScript).
- [x] Cài đặt thư viện: `react-router-dom`, `zustand`, `lucide-react`, `qrcode.react`, `recharts`, `react-hot-toast`.
- [x] Cấu hình Tailwind CSS v4 (`@tailwindcss/vite`).
- [x] Thiết lập cấu trúc thư mục tách biệt theo phân hệ trong `src/` và bộ tài liệu khung trong `docs/`.

## 2. Tiến độ các phân hệ (Starter / Skeleton)
- **Shared (`api/`, `components/`, `data/`, `store/`, `routes/`):** Đã có khung chuẩn và dữ liệu mock ban đầu.
- **Auth (`pages/auth/LoginPage.jsx`):** Đã có đăng nhập mẫu với 3 tài khoản (`admin`, `staff`, `kitchen`).
- **Customer (`pages/customer/`):** Đã có khung giao diện menu, giỏ hàng và trang theo dõi trạng thái đơn.
- **Kitchen (`pages/kitchen/KitchenKDSPage.jsx`):** Đã có khung KDS nhận và chuyển trạng thái đơn.
- **Staff (`pages/staff/TableMapPOSPage.jsx`):** Đã có khung sơ đồ bàn và modal thanh toán.
- **Admin (`pages/admin/`):** Đã có khung Dashboard (`recharts`), Menu Manager và QR Table Manager (`qrcode.react`).

## 3. Việc cần làm tiếp theo
- [ ] Thành viên 1: Hoàn thiện UI/UX phân hệ Khách hàng (chi tiết món, ghi chú món, tìm kiếm, đồng bộ realtime `BroadcastChannel` trên `OrderStatusPage`).
- [ ] Thành viên 2: Hoàn thiện phân hệ Bếp (KDS) & Thu ngân (POS) (lắng nghe `realtimeService`, tách hóa đơn, đổi trạng thái bàn).
- [ ] Thành viên 3: Hoàn thiện phân hệ Admin (CRUD thực đơn, CRUD bàn & tải/in QR code, lọc thống kê doanh thu).

