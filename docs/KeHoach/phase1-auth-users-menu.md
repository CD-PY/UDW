# Kế hoạch: Hoàn thiện Giai đoạn 1 — Phân quyền 4 vai trò, Quản lý Nhân viên & Thực đơn

- **Người thực hiện:** Nguyễn Văn Hiếu (`hieunguyenpro1919`)
- **Nhánh Git:** `feat/phase1-hieu-auth-admin` *(tách từ `main`)*
- **Vai trò liên quan:** Khách hàng (`CUSTOMER`) / Nhân viên (`STAFF` — gộp Phục vụ & Thu ngân) / Bếp (`KITCHEN`) / Quản lý (`ADMIN`)
- **Issues liên quan:** `#4`, `#5`, `#6`, `#7` (`docs/PHASE1_ISSUES.md`)

## 1. Mục tiêu
Hoàn thiện toàn bộ các đầu việc Giai đoạn 1 của Nguyễn Văn Hiếu theo **Master Plan mới (4 vai trò)** & **SRS V1.1.1**, hỗ trợ chạy đồng thời cả **Firebase thật** (khi có `.env`) và **chế độ Mock fallback** (khi chưa cấu hình `.env`):
1. **Issue #4:** Nâng cấp đăng nhập Firebase Auth (Email/Mật khẩu) tại `/login` và `authStore.js` cho 4 vai trò, chặn tài khoản bị khóa (`isActive === false`).
2. **Issue #5:** Hoàn thiện `ProtectedRoute.jsx` (chờ trạng thái `authLoading`, chặn truy cập chéo vai trò) và cập nhật `AppRoutes.jsx` (cho phép `STAFF` & `ADMIN` truy cập `/staff`, `/staff/tables`, `/cashier`).
3. **Issue #6:** Nối `UserManagerPage.jsx` (`/admin/users`) với Firestore `users/{uid}`, dùng **secondary Firebase App** khi tạo tài khoản mới để Admin không bị đăng xuất (`FR-02.3`, `R-13`).
4. **Issue #7:** Nối `MenuManagerPage.jsx` (`/admin/menu`) với Firestore (`menu_items`, `store_config/public.categories`), bổ sung trường trạm chế biến `station` (`DRINK` | `KITCHEN`) theo SRS V1.1.1, ẩn món theo `FR-11.1`, giữ nguyên kéo thả nhóm món và xóa đếm ngược 5 giây.

## 2. Các file dự kiến sửa / tạo
- **Tạo mới:**
  - `src/services/userService.js` (CRUD `users`, tạo tài khoản qua secondary Firebase App)
  - `src/services/menuService.js` (đồng bộ `menu_items` & `store_config/public.categories`)
- **Cập nhật:**
  - `src/store/authStore.js`
  - `src/pages/auth/LoginPage.jsx`
  - `src/components/Navbar.jsx`
  - `src/routes/ProtectedRoute.jsx`
  - `src/routes/AppRoutes.jsx`
  - `src/App.jsx` (khởi chạy `initAuthListener`)
  - `src/pages/admin/UserManagerPage.jsx`
  - `src/pages/admin/MenuManagerPage.jsx`
  - `src/store/menuStore.js`

## 3. Tiêu chí kiểm tra (Verify)
- [ ] Cài đặt thành công gói `firebase` (`npm install`).
- [ ] Đăng nhập mock (khi chưa có `.env`) vẫn hoạt động mượt với 4 vai trò (`CUSTOMER`, `STAFF`, `KITCHEN`, `ADMIN`).
- [ ] Khi có `.env` Firebase, đăng nhập dùng Firebase Auth, tạo user dùng secondary App không làm đăng xuất Admin.
- [ ] `ProtectedRoute` chặn truy cập chéo đúng vai trò và hiển thị loading khi kiểm tra phiên.
- [ ] `MenuManagerPage.jsx` cho phép chọn & hiển thị trạm chế biến (`DRINK` / `KITCHEN`) và giữ nguyên xóa đếm ngược 5 giây.
- [ ] `npm run lint` đạt 0 warnings, 0 errors.
- [ ] `npm run build` thành công không lỗi.

