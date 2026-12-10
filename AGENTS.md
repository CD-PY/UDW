# AGENTS.md — Hướng dẫn làm việc với AI Agent & Nhóm phát triển

## 1. Tổng quan dự án
- **Tên dự án:** Hệ thống Gọi món qua mã QR tại bàn cho Quán Cà phê / Nhà hàng.
- **Tech stack:** Vite + React (JavaScript) + Tailwind CSS v4 + React Router DOM + Zustand + Lucide React + `qrcode.react` + `recharts` + `react-hot-toast`.
- **Repo:** `https://github.com/CD-PY/UDW.git`

## 2. Quy ước nhánh Git (Git Workflow)
- `main`: Nhánh ổn định dùng cho demo / nộp bài. Không commit trực tiếp lên `main`.
- `dev`: Nhánh tích hợp chung của nhóm.
- Nhánh tính năng: Tách từ `dev` theo phân hệ để tránh conflict:
  - `feature/customer-*` (Phân hệ Khách hàng)
  - `feature/kitchen-staff-*` (Phân hệ Bếp & Thu ngân)
  - `feature/admin-*` (Phân hệ Quản trị)

## 3. Phân chia ranh giới thư mục
- Chỉ sửa code trong thư mục phân hệ của mình thuộc `src/pages/<phan-he>/`.
- Các file dùng chung (`src/data/mockData.js`, `src/store/*`, `src/components/*`, `src/routes/*`) cần thống nhất trước khi chỉnh sửa.
- Cập nhật `docs/CURRENT_STATUS.md` và `docs/DATA_CONTRACT.md` khi có thay đổi cấu trúc dữ liệu.

## 4. Lệnh kiểm tra bắt buộc trước khi commit / push
- `npm run build` — Đảm bảo build Vite thành công không lỗi.
- `npm run lint` — Đảm bảo `oxlint` không có lỗi hoặc cảnh báo.
