# Software Requirements Specification (SRS V1.1.1 — Hợp nhất)
**Dự án:** Hệ thống Gọi món qua mã QR tại bàn cho Quán Cà phê / Nhà hàng  
**Ngày cập nhật:** `19/12/2026` *(Cập nhật KDS cấu hình linh hoạt theo quy mô quán)*  
**Nguồn chuẩn:** Hợp nhất từ `UDW_SRS_V1_1_1.docx` và `HKT - MASTER PLAN.xlsx`  
**Tech Stack:** Vite + ReactJS (JavaScript) + Tailwind CSS v4 + React Router DOM + Zustand + Firebase (Firestore + Auth) + `qrcode.react` + `recharts` + `react-hot-toast`

---

## 1. Các vai trò người dùng (4 Vai trò — Gộp Phục vụ & Thu ngân thành Nhân viên)

| Vai trò | Mã (`Role`) | Đăng nhập | Tuyến đường chính | Quyền chính |
| :--- | :--- | :--- | :--- | :--- |
| Khách hàng | `CUSTOMER` (logic) | Ẩn danh (`Anonymous Auth`), không có hồ sơ `users` | `/order/:tableId?token=...`, `/order/:tableId/status` | Quét QR, xem menu, gọi món (Undo 5s), hủy món `PENDING` của mình, theo dõi đơn, gọi nhân viên, yêu cầu thanh toán. |
| Nhân viên (Phục vụ & Thu ngân) | `STAFF` | Email / Mật khẩu | `/staff/tables`, `/cashier` | Sơ đồ bàn 4 màu, duyệt/từ chối đơn đầu phiên, xử lý yêu cầu hỗ trợ, đánh dấu `SERVED`, chuyển/gộp bàn; xem hóa đơn tổng, tách bill, áp voucher, thu tiền mặt/VietQR động, in hóa đơn và đóng phiên. |
| Bếp / Bar | `KITCHEN` | Email / Mật khẩu | `/kitchen` | KDS cấu hình linh hoạt theo quy mô quán (FIFO, 1 hoặc 2 chạm, lọc trạm, gom mẻ, cảnh báo thời gian chờ), báo hết món, hoàn tác (Undo) mục Vừa xong, hủy món kèm lý do. |
| Quản lý / Admin | `ADMIN` | Email / Mật khẩu | `/admin/*` | Kế thừa quyền `STAFF`, `KITCHEN`; CRUD thực đơn, bàn/QR, cấu hình quán & chế độ KDS, tài khoản nhân viên, voucher, báo cáo. |

---

## 2. Yêu cầu chức năng (Functional Requirements)

| Mã | Epic / Chức năng | Ưu tiên | Mục Master Plan |
| :--- | :--- | :---: | :---: |
| **FR-01** | Nền tảng dữ liệu Firebase (6 collection lõi, enum `UPPER_SNAKE`, Security Rules, seed script). | **M** | 2 |
| **FR-02** | Đăng nhập nội bộ (`/login`), phân quyền 4 vai trò (`CUSTOMER`, `STAFF`, `KITCHEN`, `ADMIN`), `ProtectedRoute`, CRUD tài khoản nhân viên (`/admin/users` dùng secondary Firebase app để Admin không bị đăng xuất). | **M** | 3 |
| **FR-03** | Đồng bộ thời gian thực đa thiết bị bằng Firestore `onSnapshot` (< 1s, tự hội tụ khi có mạng lại, cờ `VITE_USE_MOCK_REALTIME=true` fallback sang `BroadcastChannel`). | **M** | 8 |
| **FR-04** | Quét QR & Phiên bàn (`/order/:tableId?token=...`): kiểm tra token, mở phiên mới (`AVAILABLE`) hoặc tham gia phiên `OPEN` (thêm `uid` vào `guestUids`), hỗ trợ bàn đã gộp (`mergedIntoTableId`), màn hình lỗi khi token sai/phiên đóng. | **M** | 5 |
| **FR-05** | Thực đơn & Tùy chỉnh món: danh mục từ `store_config/public.categories`, tìm kiếm, lọc (Bán chạy / Món mới / Giá), khóa món `isAvailable=false`, Modal chọn Size/Đường/Đá/Topping/Ghi chú cộng dồn giá; bố cục mobile 360–430px, vùng chạm ≥ 44×44px. | **M** | 6 |
| **FR-06** | Gọi món trực tiếp (không giỏ hàng), thanh **Undo 5 giây** (chưa ghi Firestore trong 5s), tạo đợt mới với `batchNumber` tăng dần trong transaction, kiểm tra `isAvailable` lúc ghi. | **M** | 7 |
| **FR-07** | Theo dõi đơn live, hủy món `PENDING` của chính mình, hiển thị lý do nếu bị Bếp/Admin hủy, nút Gọi nhân viên & Yêu cầu thanh toán có cooldown 60s (`/order/:tableId/status`). | **M** | 10 |
| **FR-08** | Sơ đồ bàn 4 màu (`/staff/tables`), lọc khu vực, duyệt/từ chối đơn đầu phiên, xử lý yêu cầu hỗ trợ, đánh dấu `SERVED`, chuyển/gộp bàn, cảnh báo phiên treo. | **M** | 11 |
| **FR-09** | Màn hình điều phối bếp KDS (`/kitchen`) — dùng chung 1 màn hình & 1 luồng Firestore duy nhất, đọc cấu hình từ `store_config/public.kitchenConfig` để ẩn/hiện tính năng theo quy mô quán. | **M** | 12 |
| **FR-09.1** | Phần luôn bật (mọi quy mô): phiếu món FIFO theo thời gian đợt, nổi bật số bàn, tên món, size, đường/đá, topping, ghi chú; âm báo đơn mới (nút "Bật âm thanh"). | **M** | 12 |
| **FR-09.2** | Chế độ thao tác linh hoạt (`kitchenConfig.touchMode`): `ONE_TAP` (1 chạm `CONFIRMED` → `READY`) hoặc `TWO_TAP` (2 chạm `CONFIRMED` → `PREPARING` → `READY`), chạy trong transaction. | **M** | 12 |
| **FR-09.3** | Phần an toàn luôn bật: báo hết món (`isAvailable = false`), hủy món kèm lý do (`BR-04`), mục **Vừa xong** có nút **Hoàn tác (Undo)** kéo `READY` ngược về `PREPARING` (hoặc `CONFIRMED` nếu `ONE_TAP`) khi chưa `SERVED`. | **M** | 12 |
| **FR-09.4** | Bộ lọc trạm & gom mẻ bật/tắt linh hoạt: `kitchenConfig.enableStations = true` hiện lọc `Tất cả \| Quầy nước \| Bếp nóng` (theo `menu_items.station` hoặc danh mục); `kitchenConfig.enableBatching = true` hiện bảng gom mẻ (`menuItemId + size` đang `CONFIRMED`/`PREPARING`). | **M** | 12 |
| **FR-09.5** | Cảnh báo thời gian chờ linh hoạt: đồng hồ phiếu tự đổi màu cam khi vượt `kitchenConfig.warnMinutes` (mặc định `5` phút) và đỏ khi vượt `kitchenConfig.criticalMinutes` (mặc định `7` phút). | **M** | 12 |
| **FR-10** | Thanh toán & Đóng phiên tại phân hệ Nhân viên (`/staff/tables` & `/cashier`): hóa đơn theo phiên, tách bill (chia đều / theo món), tiền mặt & VietQR động (kèm fallback chuyển khoản thủ công), in hóa đơn (`window.print`), đóng phiên & xoay token bàn. | **M** | 11 |
| **FR-11** | Quản trị thực đơn (`/admin/menu` — kèm gán trạm chế biến `station: DRINK \| KITCHEN`), bàn & QR (`/admin/tables` — `qrcode.react`, không xóa bàn `OCCUPIED`), cấu hình quán, VietQR & khối `kitchenConfig` (`/admin/settings`). | **M** | 4, 9 |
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
| `/staff/tables` & `/cashier` | Sơ đồ bàn 4 màu, duyệt đơn đầu, hỗ trợ, `SERVED`, chuyển/gộp bàn, tách bill, VietQR, in hóa đơn & đóng phiên | `STAFF`, `ADMIN` |
| `/kitchen` | KDS cấu hình linh hoạt (FIFO, 1/2 chạm, lọc trạm, gom mẻ, đồng hồ cam/đỏ, báo hết món, mục Vừa xong có Undo) | `KITCHEN`, `ADMIN` |
| `/admin/dashboard` | Báo cáo doanh thu & thống kê (`Recharts`) | `ADMIN` |
| `/admin/menu` | CRUD thực đơn, gán trạm chế biến, bật/tắt hết món | `ADMIN` |
| `/admin/tables` | Quản lý bàn, sinh & in mã QR | `ADMIN` |
| `/admin/users` | Tạo, đổi vai trò, khóa/mở tài khoản nhân viên | `ADMIN` |
| `/admin/promotions` | Voucher & combo | `ADMIN` |
| `/admin/settings` | Thông tin quán, VietQR, cooldown, cảnh báo phiên treo, công tắc cấu hình KDS bếp | `ADMIN` |
