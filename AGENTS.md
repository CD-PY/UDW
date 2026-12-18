# AGENTS.md — Hướng dẫn làm việc với AI Agent & Nhóm phát triển

## 1. Tổng quan dự án
- **Tên dự án:** Hệ thống Gọi món qua mã QR tại bàn cho Quán Cà phê / Nhà hàng.
- **Tech stack:** Vite + React (JavaScript) + Tailwind CSS v4 + React Router DOM + Zustand + Firebase (Firestore + Auth) + Lucide React + `qrcode.react` + `recharts` + `react-hot-toast`.
- **Repo:** `https://github.com/CD-PY/UDW.git`

## 2. Chuẩn Schema & Enum bắt buộc (SRS V1.1)
Mọi code và dữ liệu mới phải tuân thủ tuyệt đối `docs/DATA_CONTRACT.md` và `docs/BUSINESS_RULES.md`:
- **Enum `UPPER_SNAKE`:**
  - `Role`: `CUSTOMER` (logic, Anonymous Auth), `STAFF`, `KITCHEN`, `CASHIER`, `ADMIN`.
  - `TableStatus`: `AVAILABLE`, `OCCUPIED`, `ASSISTANCE`, `PAYMENT_REQUESTED`.
  - `SessionStatus`: `OPEN`, `CLOSED`.
  - `ItemStatus`: `PENDING`, `CONFIRMED`, `PREPARING`, `READY`, `SERVED`, `PAID`, `CANCELLED` (lưu ở `orders.items[].status`, kèm `activeStatuses` ở cấp đợt).
- **6 Collection Firestore lõi:** `tables`, `sessions`, `orders`, `menu_items`, `users`, `store_config` (`public` & `private`).

## 3. Quy ước nhánh Git (Git Workflow)
- `main`: Nhánh ổn định dùng cho demo / nộp bài. Không commit trực tiếp lên `main`.
- `dev`: Nhánh tích hợp chung của nhóm.
- Nhánh tính năng: Tách từ `dev` theo phân hệ để tránh conflict (`feat/auth-roles`, `feat/customer-*`, `feat/staff-*`, `feat/kitchen-*`, `feat/cashier-*`, `feat/admin-*`).

## 4. Phân chia ranh giới thư mục
- Chỉ sửa code trong thư mục phân hệ được giao thuộc `src/pages/`:
  - `src/pages/auth/`
  - `src/pages/customer/`
  - `src/pages/staff/`
  - `src/pages/kitchen/`
  - `src/pages/cashier/`
  - `src/pages/admin/`
- Các file dùng chung (`src/api/*`, `src/data/mockData.js`, `src/store/*`, `src/components/*`, `src/routes/*`) cần thống nhất trước khi chỉnh sửa.
- Cập nhật `docs/CURRENT_STATUS.md` khi hoàn thành đầu việc.

## 5. Lệnh kiểm tra bắt buộc trước khi commit / push
- `npm run build` — Đảm bảo build Vite thành công không lỗi.
- `npm run lint` — Đảm bảo `oxlint` không có lỗi hoặc cảnh báo.
