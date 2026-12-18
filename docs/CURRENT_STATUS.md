# Trạng thái hiện tại của dự án (Current Status)

**Cập nhật lần cuối:** 2026-12-18  
**Hạn hoàn thành dự án:** `19/01/2027`

## 1. Hạ tầng & Tài liệu đã hoàn thành
- [x] Khởi tạo Git (`https://github.com/CD-PY/UDW.git`), thiết lập nhánh `main` và `dev`.
- [x] Khởi tạo Vite + ReactJS + Tailwind CSS v4 + React Router DOM + Zustand + Lucide React + `qrcode.react` + `recharts` + `react-hot-toast`.
- [x] Hợp nhất đặc tả **SRS V1.1** (`UDW_SRS_V1_1.docx`) và đồng bộ `docs/SRS.md`, `docs/BUSINESS_RULES.md`, `docs/DATA_CONTRACT.md`, `docs/MASTER_PLAN.md`, `AGENTS.md`.
- [x] Đóng băng Schema 6 collection Firestore & enum `UPPER_SNAKE`.

## 2. Trạng thái Code (Starter Skeleton)
- **Shared (`api/`, `components/`, `data/`, `store/`, `routes/`):** Đang ở mức starter mock (`BroadcastChannel`, `mockData.js` bản 3 role cũ); cần nâng cấp lên Firebase SDK + 5 role & schema V1.1.
- **Các phân hệ Pages (`auth/`, `customer/`, `kitchen/`, `staff/`, `admin/`):** Có khung starter UI ban đầu; chưa nối Firestore và chưa có `/cashier`, `/admin/users`, `/admin/promotions`, `/admin/settings`.

## 3. Việc cần làm tiếp theo (Theo Master Plan GĐ1)
- [ ] **Châu Tuấn Kiệt:** Thiết lập Firebase project, Firestore Security Rules, seed data, nâng cấp `DATA_CONTRACT` / `src/data/mockData.js` & `src/api/` theo chuẩn V1.1.
- [ ] **Nguyễn Văn Hiếu:** Nâng cấp `/login` & `ProtectedRoute` cho 5 vai trò (`STAFF`, `KITCHEN`, `CASHIER`, `ADMIN`), xây dựng `/admin/users` và `/admin/menu` (CRUD + bật/tắt hết món).
- [ ] **Trần Nhật Tân:** Xây dựng luồng Quét QR & Phiên bàn (`/order/:tableId?token=...`), thực đơn Mobile-first với Modal tùy chỉnh món và luồng Gọi món trực tiếp kèm **Undo 5s**.
