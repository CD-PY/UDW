# Software Requirements Specification (SRS)
> **LƯU Ý:** Tài liệu này hiện tại chỉ là bản **demo / nháp khung**, chưa chính thức và không phải nội dung thật của dự án.

**Dự án:** Hệ thống Gọi món qua mã QR tại bàn cho Quán Cà phê / Nhà hàng

## 1. Giới thiệu
- **Mục tiêu:** Số hóa quy trình gọi món tại bàn bằng mã QR, kết nối thời gian thực giữa Khách hàng, Bếp/Pha chế (KDS), Thu ngân/Phục vụ (POS) và Quản trị viên.
- **Phạm vi Frontend:** Ứng dụng Single Page Application (SPA) xây dựng bằng Vite + ReactJS, Tailwind CSS, Zustand, React Router DOM.

## 2. Các vai trò người dùng (Actors)
1. **Khách hàng (Customer):** Quét mã QR tại bàn (`/order/:tableId`), không cần đăng nhập, xem thực đơn, thêm món vào giỏ, gửi đơn và theo dõi trạng thái chế biến.
2. **Bếp / Pha chế (Kitchen/Barista):** Đăng nhập với role `kitchen`, xem danh sách đơn hàng mới tại `/kitchen`, cập nhật trạng thái (`pending` -> `preparing` -> `ready` -> `served`).
3. **Thu ngân / Phục vụ (Staff/POS):** Đăng nhập với role `staff`, theo dõi sơ đồ bàn tại `/staff`, kiểm tra chi tiết hóa đơn từng bàn và xác nhận thanh toán (`paid`).
4. **Quản trị viên (Admin):** Đăng nhập với role `admin`, xem báo cáo doanh thu (`/admin`), quản lý thực đơn (`/admin/menu`) và quản lý bàn / sinh mã QR (`/admin/tables`).

## 3. Yêu cầu chức năng (Functional Requirements)
### 3.1. Phân hệ Khách hàng
- [ ] Hiển thị số bàn tương ứng từ URL `/order/:tableId`.
- [ ] Lọc món theo danh mục, tìm kiếm món, xem chi tiết món và ghi chú (ít đá, ít ngọt...).
- [ ] Giỏ hàng: thêm/bớt số lượng, tính tổng tiền, gửi đơn xuống bếp.
- [ ] Theo dõi trạng thái đơn hàng theo thời gian thực tại `/order/:tableId/status`.

### 3.2. Phân hệ Bếp (KDS)
- [ ] Nhận đơn mới tức thì từ khách hàng.
- [ ] Phân loại/lọc đơn theo trạng thái (`pending`, `preparing`, `ready`).
- [ ] Chuyển đổi trạng thái đơn hàng một chạm.

### 3.3. Phân hệ Thu ngân / Phục vụ (POS)
- [ ] Sơ đồ bàn trực quan theo khu vực và trạng thái (`available`, `occupied`, `reserved`).
- [ ] Xem tổng hợp các đơn chưa thanh toán của bàn và xác nhận thanh toán.

### 3.4. Phân hệ Quản trị (Admin)
- [ ] Dashboard thống kê doanh thu (biểu đồ `recharts`), số đơn hàng, bàn đang hoạt động.
- [ ] CRUD thực đơn (thêm, sửa, xóa, bật/tắt trạng thái còn món).
- [ ] CRUD bàn và tạo/in mã QR cho từng bàn (`qrcode.react`).

## 4. Yêu cầu phi chức năng (Non-Functional Requirements)
- **Giao diện:** Responsive, tối ưu trải nghiệm di động cho phân hệ Khách hàng và màn hình tablet/desktop cho KDS, POS, Admin.
- **Hiệu năng & Trạng thái:** Quản lý state tập trung bằng Zustand, hỗ trợ đồng bộ đa tab qua `BroadcastChannel` khi chạy mock mode.

