# MASTER PLAN DỰ ÁN - 2026 (Bản cập nhật mới nhất — 4 Vai trò)
**Đề tài:** Hệ thống Gọi món qua mã QR tại bàn cho Quán Cà phê / Nhà hàng (`ToTale Coffee Tea`)  
**Nguồn:** Sheet `TỔNG THỂ DỰ ÁN` — `HKT - MASTER PLAN.xlsx` & `UDW_SRS_V1_1_1.docx`  
**Thành viên nhóm:** Châu Tuấn Kiệt, Nguyễn Văn Hiếu, Trần Nhật Tân  
**Tổng khối lượng:** 18 đầu việc (216 giờ) | **Timeline tổng thể:** `09/12/2026 - 19/01/2027` *(lịch gốc 30/12, gia hạn đến 19/01/2027)*

---

## Ghi chú Công nghệ & Môi trường phát triển
- **Ngôn ngữ lập trình:** JavaScript (ES6+), HTML5, CSS3 (không sử dụng TypeScript).
- **Framework & Thư viện:** ReactJS (Vite), Tailwind CSS v4, React Router DOM, Zustand, Lucide React, `qrcode.react`, Recharts, `react-hot-toast` (thông báo & Undo 5s).
- **Backend & Đồng bộ Real-time:** Firebase (Firestore `onSnapshot` + Firebase Auth: Email/Password & Anonymous Auth); giữ `BroadcastChannel` làm chế độ dự phòng offline.
- **Mô hình phân quyền:** **4 vai trò** — `CUSTOMER` (Khách công khai, Anonymous Auth), `STAFF` (Nhân viên — gộp Phục vụ & Thu ngân tại `/staff/tables` & `/cashier`), `KITCHEN` (Bếp/Bar tại `/kitchen`), `ADMIN` (Quản lý tại `/admin/*`).
- **Quản lý mã nguồn:** Git & GitHub ([github.com/CD-PY/UDW](https://github.com/CD-PY/UDW)) theo quy trình `main` ← `dev` ← `feat/*`.

---

## Giai đoạn 1 (1.0): Nền tảng, Phân quyền & Luồng Khách gọi món (`09/12 - 20/12`)

| STT | Nhóm | Chức năng | Thành viên | Thời gian (giờ) | Timeline | Trạng thái |
| :---: | :--- | :--- | :--- | :---: | :---: | :--- |
| 1 | Hệ thống chung | Khởi tạo dự án, Cấu trúc & Tài liệu chuẩn (`AGENTS.md`, `docs/`) | Châu Tuấn Kiệt | 12 | 09/12 - 15/12 | Đang xử lý |
| 2 | Hệ thống chung | Backend Firebase, CSDL (6 collection) & Vòng đời đơn hàng + Security Rules | Châu Tuấn Kiệt | 12 | 16/12 - 18/12 | Đang xử lý |
| 3 | Quản lý / Admin | Quản lý tài khoản & Phân quyền **4 Vai trò** (`/login`, `/admin/users`) | Nguyễn Văn Hiếu | 12 | 16/12 - 18/12 | Đang xử lý |
| 4 | Quản lý / Admin | Quản lý thực đơn (CRUD) & Bật/tắt hết món (`/admin/menu`) | Nguyễn Văn Hiếu | 12 | 18/12 - 20/12 | Đang xử lý |
| 5 | Khách hàng | Quét QR & Phiên bàn (`Table Session`, Anonymous Auth, chống đơn ảo) | Trần Nhật Tân | 12 | 16/12 - 18/12 | Đang xử lý |
| 6 | Khách hàng | Trang chủ, Khám phá thực đơn & Tùy chỉnh món (Size/Đường/Đá/Topping) | Trần Nhật Tân | 12 | 17/12 - 19/12 | Đang xử lý |
| 7 | Khách hàng | Gọi món trực tiếp (Undo 5s) & Gọi thêm đợt nối Firestore | Trần Nhật Tân | 12 | 18/12 - 20/12 | Đang xử lý |

---

## Giai đoạn 2 (2.0): Đồng bộ Real-time & Vận hành nội bộ (`20/12 - 25/12`)

| STT | Nhóm | Chức năng | Thành viên | Thời gian (giờ) | Timeline | Trạng thái |
| :---: | :--- | :--- | :--- | :---: | :---: | :--- |
| 8 | Hệ thống chung | Đồng bộ Real-time đa thiết bị (`Firestore onSnapshot` + fallback `BroadcastChannel`) | Châu Tuấn Kiệt | 12 | 20/12 - 22/12 | Chờ Xác nhận |
| 9 | Quản lý / Admin | Quản lý bàn, Sinh mã QR & Cấu hình quán (`/admin/tables`, `/admin/settings`) | Châu Tuấn Kiệt | 12 | 21/12 - 23/12 | Chờ Xác nhận |
| 10 | Khách hàng | Theo dõi đơn live, Hủy món `PENDING` & Gọi hỗ trợ/Tính tiền (Cooldown 60s) | Trần Nhật Tân | 12 | 21/12 - 24/12 | Đang xử lý |
| 11 | Nhân viên | Sơ đồ bàn, Xử lý yêu cầu & Thanh toán VietQR — gộp Phục vụ + Thu ngân (`/staff/tables` & `/cashier`) | Trần Nhật Tân | 12 | 21/12 - 25/12 | Đang xử lý |
| 12 | Bếp | Màn hình điều phối bếp KDS cấu hình linh hoạt theo quy mô quán (`/kitchen`) | Nguyễn Văn Hiếu | 12 | 21/12 - 24/12 | Chờ Xác nhận |

---

## Giai đoạn 3 (3.0): Báo cáo, Mở rộng, Kiểm thử & Triển khai (`25/12 - 30/12`, gia hạn `19/01/2027`)

| STT | Nhóm | Chức năng | Ưu tiên | Thành viên | Thời gian (giờ) | Timeline | Trạng thái |
| :---: | :--- | :--- | :---: | :--- | :---: | :---: | :--- |
| 13 | Quản lý / Admin | Báo cáo doanh thu & Thống kê vận hành (`/admin/dashboard`) | Should | Châu Tuấn Kiệt | 12 | 25/12 - 27/12 | Chờ Xác nhận |
| 14 | Quản lý / Admin | Khuyến mãi, Voucher & Combo ưu đãi (`/admin/promotions`) | Should | Châu Tuấn Kiệt | 12 | 25/12 - 27/12 | Chờ Xác nhận |
| 15 | Khách hàng | Đánh giá món sau thanh toán (1–5 sao) | Could | Trần Nhật Tân | 12 | 26/12 - 27/12 | Đang xử lý |
| 16 | Khách hàng | Trợ lý AI gợi ý món & Upsell theo khẩu vị (fallback cục bộ) | Could | Trần Nhật Tân | 12 | 26/12 - 27/12 | Đang xử lý |
| 17 | Hệ thống chung | Kiểm thử E2E đa thiết bị & Xử lý ngoại lệ | Must | Nguyễn Văn Hiếu | 12 | 27/12 - 29/12 | Chờ Xác nhận |
| 18 | Hệ thống chung | Triển khai Production (Vercel/Netlify + Firebase) & Chuẩn bị Demo | Must | Nguyễn Văn Hiếu | 12 | 29/12 - 30/12 | Chờ Xác nhận |
