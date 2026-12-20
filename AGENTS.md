# AGENTS.md — Quy tắc cho AI Agent (UDW — ToTale Coffee Tea)

## 1. Tổng quan dự án
- **Tên dự án:** Hệ thống Gọi món qua mã QR tại bàn & Đặt trước (`ToTale Coffee Tea — T.C.T`).
- **Stack:** Vite + ReactJS (JavaScript ES6+, không TypeScript) + Tailwind CSS v4 + React Router DOM + Zustand + Lucide React + `qrcode.react` + Recharts + `react-hot-toast`.
- **Thương hiệu & Dữ liệu:** Logo `/images/logoTCT.jpg`, màu chủ đạo `#1B4332` (xanh rêu), nền `#F9F6EE` (kem ấm), nhấn `#E9B44C` (vàng), VietQR `KienlongBank - 18112007 - CHAU TUAN KIET`.

## 2. Git & Phạm vi sửa code
- Luồng nhánh: `main` ← `dev` ← `feat/<tên-chức-năng>`.
- Chỉ sửa các file liên quan trực tiếp đến yêu cầu hiện tại.
- Không hardcode secret/API key; không commit `.env` hay file Excel/tài liệu nháp cá nhân.
- **Không tự `git commit` / `git push`** trừ khi người dùng yêu cầu trực tiếp.

## 3. Quy trình bắt buộc (`Plan → Code → Verify`)
1. **Plan:**
   - Với **tính năng mới**: lập file kế hoạch ngắn trong `docs/KeHoach/` (theo mẫu `docs/KeHoach/README.md`) và chờ người dùng duyệt trước khi code.
   - Với **lỗi nhỏ / chỉnh sửa giao diện**: sửa trực tiếp đúng file liên quan.
2. **Code:** Tuân thủ cấu trúc `src/pages/<role>/`, `src/components/`, `src/store/`, `src/data/`.
3. **Verify:** Luôn chạy `npm run build` sau khi sửa code để đảm bảo không lỗi cú pháp/import trước khi báo hoàn thành.

## 4. Quy ước Nghiệp vụ cốt lõi (Theo `UDW_SRS_V1_1.md`)
1. **Không đăng nhập khách & Không giỏ hàng TMĐT:** Khách quét QR (`/order/:tableId`) gọi món trực tiếp vào Phiên bàn; nếu chưa có số bàn (`/pre-order`) thì ở chế độ Đặt trước chờ tới quán trước giờ đóng cửa.
2. **Phân quyền giao diện rõ ràng:** Mỗi vai trò (`CUSTOMER`, `STAFF`, `KITCHEN`, `ADMIN`) chỉ thấy đúng màn hình và chức năng của mình.
3. **An toàn thao tác xóa:** Xóa nhóm món / khu vực bàn phải có hộp thoại cảnh báo và đếm ngược xác nhận 5 giây.
4. **Thanh toán VietQR:** Kèm bước chụp/tải ảnh xác nhận chuyển khoản của khách trước khi đóng bàn.

## 5. Quy tắc đặt tên (Naming Conventions)
- **Component & Page (`src/components/`, `src/pages/`):** `PascalCase.jsx` (VD: `OrderMenuPage.jsx`, `AdminLayout.jsx`), mỗi file 1 component chính, `export default`.
- **Store, API & Data (`src/store/`, `src/api/`, `src/data/`):** `camelCase.js` (VD: `menuStore.js`, `sessionStore.js`, `mockData.js`).
- **Biến & Hàm:** `camelCase` (VD: `tableId`, `handleCloseSession`); **Hằng số:** `UPPER_SNAKE_CASE` (VD: `STORE_INFO`, `ORDER_STATUS`).
- **Route URL:** `kebab-case` (VD: `/pre-order`, `/admin/tables`).
- **Nhánh Git:** `feat/<ten-chuc-nang-khong-dau>` (VD: `feat/split-bill`, `fix/mobile-drag`).
- **Commit Message:** `<type>: <mô tả ngắn>` (`feat:`, `fix:`, `docs:`, `refactor:`).
