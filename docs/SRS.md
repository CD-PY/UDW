# Software Requirements Specification (SRS V1.1 — Hợp nhất)
**Dự án:** Hệ thống Gọi món qua mã QR tại bàn cho Quán Cà phê / Nhà hàng  
**Nguồn chuẩn:** Hợp nhất từ `UDW_SRS_V1_1.docx` và `HKT - MASTER PLAN.xlsx`  
**Tech Stack:** Vite + ReactJS (JavaScript) + Tailwind CSS v4 + React Router DOM + Zustand + Firebase (Firestore + Auth) + `qrcode.react` + `recharts` + `react-hot-toast`

---

## 1. Các vai trò người dùng (5 Vai trò)

| Vai trò | Mã (`Role`) | Đăng nhập | Tuyến đường chính | Quyền chính |
| :--- | :--- | :--- | :--- | :--- |
| Khách hàng | `CUSTOMER` (logic) | Ẩn danh (`Anonymous Auth`), không có hồ sơ `users` | `/order/:tableId?token=...`, `/order/:tableId/status` | Quét QR, xem menu, gọi món (Undo 5s), hủy món `PENDING` của mình, theo dõi đơn, gọi nhân viên, yêu cầu thanh toán. |
| Phục vụ | `STAFF` | Email / Mật khẩu | `/staff/tables` | Sơ đồ bàn 4 màu, duyệt/từ chối đơn đầu phiên, xử lý yêu cầu hỗ trợ, đánh dấu `SERVED`, chuyển/gộp bàn. |
| Bếp / Bar | `KITCHEN` | Email / Mật khẩu | `/kitchen` | Màn hình KDS theo FIFO, đổi trạng thái 1 chạm, bảng gom mẻ, báo hết món, hủy món kèm lý do. |
| Thu ngân | `CASHIER` | Email / Mật khẩu | `/cashier` | Hóa đơn tổng theo phiên, tách bill, áp voucher, thu tiền mặt/VietQR động, in hóa đơn, đóng phiên. |
| Quản lý / Admin | `ADMIN` | Email / Mật khẩu | `/admin/*` | Kế thừa quyền `STAFF`, `KITCHEN`, `CASHIER`; CRUD thực đơn, bàn/QR, cấu hình quán, tài khoản nhân viên, voucher, báo cáo. |

---

## 2. Yêu cầu chức năng (Functional Requirements)

| Mã | Epic / Chức năng | Ưu tiên | Mục Master Plan |
| :--- | :--- | :---: | :---: |
| **FR-01** | Nền tảng dữ liệu Firebase (6 collection lõi, enum `UPPER_SNAKE`, Security Rules, seed script). | **M** | 2 |
| **FR-02** | Đăng nhập nội bộ (`/login`), phân quyền 5 vai trò, `ProtectedRoute`, CRUD tài khoản nhân viên (`/admin/users` dùng secondary Firebase app để Admin không bị đăng xuất). | **M** | 3 |
| **FR-03** | Đồng bộ thời gian thực đa thiết bị bằng Firestore `onSnapshot` (< 1s, tự hội tụ khi có mạng lại, cờ `VITE_USE_MOCK_REALTIME=true` fallback sang `BroadcastChannel`). | **M** | 8 |
| **FR-04** | Quét QR & Phiên bàn (`/order/:tableId?token=...`): kiểm tra token, mở phiên mới (`AVAILABLE`) hoặc tham gia phiên `OPEN` (thêm `uid` vào `guestUids`), hỗ trợ bàn đã gộp (`mergedIntoTableId`), màn hình lỗi khi token sai/phiên đóng. | **M** | 5 |
| **FR-05** | Thực đơn & Tùy chỉnh món: danh mục từ `store_config/public.categories`, tìm kiếm, lọc (Bán chạy / Món mới / Giá), khóa món `isAvailable=false`, Modal chọn Size/Đường/Đá/Topping/Ghi chú cộng dồn giá; bố cục mobile 360–430px, vùng chạm ≥ 44×44px. | **M** | 6 |
| **FR-06** | Gọi món trực tiếp (không giỏ hàng), thanh **Undo 5 giây** (chưa ghi Firestore trong 5s), tạo đợt mới với `batchNumber` tăng dần trong transaction, kiểm tra `isAvailable` lúc ghi. | **M** | 7 |
| **FR-07** | Theo dõi đơn live, hủy món `PENDING` của chính mình, hiển thị lý do nếu bị Bếp/Admin hủy, nút Gọi nhân viên & Yêu cầu thanh toán có cooldown 60s (`/order/:tableId/status`). | **M** | 10 |
| **FR-08** | Sơ đồ bàn 4 màu (`/staff/tables`), lọc khu vực, duyệt/từ chối đơn đầu phiên, xử lý yêu cầu hỗ trợ, đánh dấu `SERVED`, chuyển/gộp bàn, cảnh báo phiên treo. | **M** | 11 |
| **FR-09** | Màn hình Bếp KDS (`/kitchen`): phiếu FIFO, nút "Bật âm thanh" báo đơn mới, đổi trạng thái 1 chạm (`CONFIRMED` → `PREPARING` → `READY`) trong transaction, báo hết món, hủy món kèm lý do, bảng gom mẻ. | **M** | 12 |
| **FR-10** | Thu ngân & Thanh toán (`/cashier`): hóa đơn theo phiên, tách bill (chia đều / theo món), tiền mặt & VietQR động (kèm fallback thông tin chuyển khoản thủ công), in hóa đơn (`window.print`), đóng phiên & xoay token bàn. | **M** | 13 |
| **FR-11** | Quản trị thực đơn (`/admin/menu`), bàn & QR (`/admin/tables` — `qrcode.react`, không xóa bàn `OCCUPIED`), cấu hình quán & VietQR (`/admin/settings`). | **M** | 4, 9 |
| **FR-12.1** | Dashboard báo cáo doanh thu & thống kê vận hành (`Recharts`) tại `/admin/dashboard`. | **S** | 14 |
| **FR-12.2** | Quản lý Voucher & Combo tại `/admin/promotions` và áp mã tại Thu ngân. | **S** | 15 |
| **FR-12.3** | Đánh giá món 1–5 sao sau khi phiên `CLOSED` (`reviews` collection). | **C** | 16 |
| **FR-12.4** | Trợ lý AI gợi ý món & Upsell (tối đa 5 lần/phiên, timeout 10s fallback cục bộ). | **C** | 17 |

*(Ưu tiên MoSCoW: **M** = Must, **S** = Should, **C** = Could)*

---

## 3. Tuyến đường ứng dụng (Routes)

| Route | Màn hình | Vai trò được phép |
| :--- | :--- | :--- |
| `/order/:tableId?token=...` | Thực đơn, tùy chỉnh món, thanh Undo 5s | `CUSTOMER` (Công khai) |
| `/order/:tableId/status` | Theo dõi đơn theo đợt, hủy món, gọi hỗ trợ/thanh toán | `CUSTOMER` (cùng phiên) |
| `/login` | Đăng nhập nội bộ, tự chuyển trang theo vai trò | Công khai |
| `/staff/tables` | Sơ đồ bàn 4 màu, duyệt đơn đầu, hỗ trợ, chuyển/gộp bàn | `STAFF`, `ADMIN` |
| `/kitchen` | KDS FIFO, gom mẻ, báo hết món, hủy món | `KITCHEN`, `ADMIN` |
| `/cashier` | Hóa đơn phiên, tách bill, VietQR, in hóa đơn, đóng phiên | `CASHIER`, `ADMIN` |
| `/admin/dashboard` | Báo cáo doanh thu & thống kê (`Recharts`) | `ADMIN` |
| `/admin/menu` | CRUD thực đơn, bật/tắt hết món | `ADMIN` |
| `/admin/tables` | Quản lý bàn, sinh & in mã QR | `ADMIN` |
| `/admin/users` | Tạo, đổi vai trò, khóa/mở tài khoản nhân viên | `ADMIN` |
| `/admin/promotions` | Voucher & combo | `ADMIN` |
| `/admin/settings` | Thông tin quán, VietQR, cooldown, cảnh báo phiên treo | `ADMIN` |
