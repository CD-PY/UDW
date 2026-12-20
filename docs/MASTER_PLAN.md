# MASTER PLAN DỰ ÁN - 2026 (Hợp nhất theo SRS V1.1)
**Đề tài:** Hệ thống Gọi món qua mã QR tại bàn cho Quán Cà phê / Nhà hàng  
**Nguồn:** `HKT - MASTER PLAN.xlsx` & `UDW_SRS_V1_1.docx`  
**Thành viên nhóm:** Châu Tuấn Kiệt, Nguyễn Văn Hiếu, Trần Nhật Tân  
**Tổng khối lượng:** 19 đầu việc (228 giờ) | **Timeline tổng thể:** `09/12/2026 - 19/01/2027` *(gia hạn đến 19/01/2027)*

---

## Ghi chú Công nghệ & Môi trường phát triển
- **Ngôn ngữ lập trình:** JavaScript (ES6+), HTML5, CSS3 (không sử dụng TypeScript).
- **Framework & Thư viện:** ReactJS (Vite), Tailwind CSS v4, React Router DOM, Zustand, Lucide React, `qrcode.react`, Recharts, `react-hot-toast` (thông báo & Undo 5s).
- **Backend & Đồng bộ Real-time:** Firebase (Firestore `onSnapshot` + Firebase Auth: Email/Password & Anonymous Auth); giữ `BroadcastChannel` qua cờ `VITE_USE_MOCK_REALTIME=true` làm chế độ dự phòng offline.
- **Môi trường & Công cụ:** Node.js (LTS) + npm, `oxlint`, Chrome/Edge DevTools (Mobile-first 360–430px).
- **Quản lý mã nguồn:** Git & GitHub ([github.com/CD-PY/UDW](https://github.com/CD-PY/UDW)) theo quy trình `main` → `dev` → `feat/*`.

---

## Giai đoạn 1: Nền tảng, Phân quyền & Luồng Khách gọi món (`09/12 - 20/12`)

| STT | Nhóm | Chức năng | Thành viên | Thời gian (giờ) | Timeline | Trạng thái |
| :---: | :--- | :--- | :--- | :---: | :---: | :--- |
| 1 | Hệ thống chung | Khởi tạo dự án, Cấu trúc & Tài liệu chuẩn (`AGENTS.md`, `docs/`) | Châu Tuấn Kiệt | 12 | 09/12 - 15/12 | Đang xử lý |
| 2 | Hệ thống chung | Backend Firebase, CSDL (6 collection) & Vòng đời đơn hàng + Security Rules | Châu Tuấn Kiệt | 12 | 16/12 - 18/12 | Đang xử lý |
| 3 | Quản lý / Admin | Quản lý tài khoản & Phân quyền 5 Vai trò (`/login`, `/admin/users`) | Nguyễn Văn Hiếu | 12 | 16/12 - 18/12 | Đang xử lý |
| 4 | Quản lý / Admin | Quản lý thực đơn (CRUD) & Bật/tắt hết món (`/admin/menu`) | Nguyễn Văn Hiếu | 12 | 18/12 - 20/12 | Chờ Xác nhận |
| 5 | Khách hàng | Quét QR & Phiên bàn (`Table Session`, Anonymous Auth, chống đơn ảo) | Trần Nhật Tân | 12 | 16/12 - 18/12 | Chờ Xác nhận |
| 6 | Khách hàng | Trang chủ, Khám phá thực đơn & Tùy chỉnh món (Size/Đường/Đá/Topping) | Trần Nhật Tân | 12 | 17/12 - 19/12 | Chờ Xác nhận |
| 7 | Khách hàng | Gọi món trực tiếp (Undo 5s) & Gọi thêm đợt nối Firestore | Trần Nhật Tân | 12 | 18/12 - 20/12 | Chờ Xác nhận |

---

## Giai đoạn 2: Đồng bộ Real-time & Vận hành nội bộ (`20/12 - 25/12`)

| STT | Nhóm | Chức năng | Thành viên | Thời gian (giờ) | Timeline | Trạng thái |
| :---: | :--- | :--- | :--- | :---: | :---: | :--- |
| 8 | Hệ thống chung | Đồng bộ Real-time đa thiết bị (`Firestore onSnapshot` + fallback `BroadcastChannel`) | Châu Tuấn Kiệt | 12 | 20/12 - 22/12 | Chờ Xác nhận |
| 9 | Quản lý / Admin | Quản lý bàn, Sinh mã QR & Cấu hình quán (`/admin/tables`, `/admin/settings`) | Châu Tuấn Kiệt | 12 | 21/12 - 23/12 | Chờ Xác nhận |
| 10 | Khách hàng | Theo dõi đơn live, Hủy món `PENDING` & Gọi hỗ trợ/Tính tiền (Cooldown 60s) | Trần Nhật Tân | 12 | 21/12 - 24/12 | Chờ Xác nhận |
| 11 | Phục vụ | Sơ đồ bàn 4 màu (`/staff/tables`), duyệt đơn đầu phiên, `SERVED`, chuyển/gộp bàn | Trần Nhật Tân | 12 | 21/12 - 24/12 | Chờ Xác nhận |
| 12 | Bếp | Màn hình điều phối bếp KDS (`/kitchen`), FIFO, âm báo & Bảng gom mẻ | Nguyễn Văn Hiếu | 12 | 21/12 - 24/12 | Chờ Xác nhận |
| 13 | Thu ngân | Màn hình Thu ngân (`/cashier`), Tách bill, Thanh toán VietQR & Đóng phiên | Nguyễn Văn Hiếu | 12 | 22/12 - 25/12 | Chờ Xác nhận |

---

## Giai đoạn 3: Báo cáo, Mở rộng, Kiểm thử & Triển khai (`25/12 - 30/12`)

| STT | Nhóm | Chức năng | Ưu tiên | Thành viên | Thời gian (giờ) | Timeline | Trạng thái |
| :---: | :--- | :--- | :---: | :--- | :---: | :---: | :--- |
| 14 | Quản lý / Admin | Báo cáo doanh thu & Thống kê vận hành (`/admin/dashboard`) | Should | Châu Tuấn Kiệt | 12 | 25/12 - 27/12 | Chờ Xác nhận |
| 15 | Quản lý / Admin | Khuyến mãi, Voucher & Combo ưu đãi (`/admin/promotions`) | Should | Châu Tuấn Kiệt | 12 | 25/12 - 27/12 | Chờ Xác nhận |
| 16 | Khách hàng | Đánh giá món sau thanh toán (1–5 sao) | Could | Trần Nhật Tân | 12 | 26/12 - 27/12 | Chờ Xác nhận |
| 17 | Khách hàng | Trợ lý AI gợi ý món & Upsell theo khẩu vị (fallback cục bộ) | Could | Trần Nhật Tân | 12 | 26/12 - 27/12 | Chờ Xác nhận |
| 18 | Hệ thống chung | Kiểm thử E2E đa thiết bị & Xử lý ngoại lệ | Must | Nguyễn Văn Hiếu | 12 | 27/12 - 29/12 | Chờ Xác nhận |
| 19 | Hệ thống chung | Triển khai Production (Vercel/Netlify + Firebase) & Chuẩn bị Demo | Must | Nguyễn Văn Hiếu | 12 | 29/12 - 30/12 | Chờ Xác nhận |
