# Trạng thái hiện tại của dự án (Current Status)

**Cập nhật lần cuối:** 2026-12-23  
**Hạn hoàn thành dự án:** `19/01/2027`

## 1. Hạ tầng & Tài liệu đã hoàn thành
- [x] Khởi tạo Git (`https://github.com/CD-PY/UDW.git`), đồng bộ nhánh `main` và `dev`.
- [x] Khởi tạo Vite + ReactJS + Tailwind CSS v4 + React Router DOM + Zustand + Firebase (`^13.5.1`) + Lucide React + `qrcode.react` + `recharts` + `react-hot-toast`.
- [x] Đồng bộ bộ tài liệu chuẩn theo **Master Plan 18 mục (4 vai trò)** và **SRS V1.1.1 (KDS cấu hình linh hoạt)**: `docs/MASTER_PLAN.md`, `docs/SRS.md`, `docs/DATA_CONTRACT.md`, `docs/BUSINESS_RULES.md`, `AGENTS.md`.

## 2. Tiến độ thực tế theo Giai đoạn
- **Giai đoạn 1 (~90%):**
  - Đã hoàn thành luồng Khách hàng (PR #17 — Tân) và luồng Auth + `/admin/users` + `/admin/menu` Firestore (nhánh `feat/phase1-hieu-auth-admin` — Hiếu).
  - Còn thiếu: seed script (`Issue #2`) & hoàn thiện `firestore.rules` v2 (`Issue #3` — Kiệt) + chia sẻ `.env` Firebase chung.
- **Giai đoạn 2 (~45%):**
  - Đã có khung UI cho KDS (`/kitchen`), Nhân viên (`/staff`), QR/Settings (`/admin/tables`, `/admin/settings`), nhưng đa số còn dùng dữ liệu mock cục bộ, cần nối Firestore `onSnapshot` thật.
  - Theo Master Plan mới: gộp Phục vụ + Thu ngân thành 1 vai trò **Nhân viên (`STAFF`)** do **Trần Nhật Tân** phụ trách tại `/staff/tables` & `/cashier`; **Nguyễn Văn Hiếu** tập trung hoàn thiện KDS linh hoạt (`/kitchen`), kiểm thử E2E và Deploy Production.
- **Giai đoạn 3 (~15%):**
  - Mới có khung UI tĩnh cho Dashboard & Khuyến mãi; Đánh giá 1–5 sao, AI, E2E Test & Deploy Production triển khai sau khi hoàn tất GĐ2.
