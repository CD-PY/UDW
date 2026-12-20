# Quy Ước Làm Việc Nhóm (Team Rules) — UDW

- **Dự án:** Hệ thống Gọi món qua mã QR tại bàn & Đặt trước (`ToTale Coffee Tea — T.C.T`)
- **Kho mã nguồn:** `https://github.com/CD-PY/UDW`
- **Nguyên tắc chung:** *One Team. One Context. One Standard.*

---

## 1. Thành viên & Vai trò (Ownership)

| Thành viên | Mảng phụ trách chính |
| :--- | :--- |
| **Châu Tuấn Kiệt** | Khởi tạo dự án, Kiến trúc, Firebase/Realtime, Quản lý bàn & QR, Admin Dashboard/Khuyến mãi, AI |
| **Trần Nhật Tân** | Luồng Khách hàng (`/order/:tableId`, `/pre-order`, `/order/:tableId/status`), Sơ đồ bàn Phục vụ (`/staff`) |
| **Nguyễn Văn Hiếu** | Đăng nhập & Phân quyền 5 vai trò, Quản lý Thực đơn, Bếp KDS (`/kitchen`), Thu ngân VietQR, Kiểm thử E2E & Deploy |

> *Ownership là đầu mối chịu trách nhiệm chính, không phải ranh giới cứng. Cả nhóm cùng review chéo `git diff` cho nhau.*

---

## 2. Quy tắc Git & Pull Request

### 2.1. Luồng nhánh (3 tầng)
```text
main  ←  dev  ←  feat/<ten-chuc-nang>
```
- **`main`:** Chỉ chứa bản ổn định để demo/nộp bài.
- **`dev`:** Nhánh tích hợp chung của cả nhóm.
- **`feat/<ten-chuc-nang>`:** Nhánh làm việc cá nhân tách từ `dev` (ví dụ: `feat/menu-crud`, `feat/staff-pos`).

### 2.2. Quy tắc bắt buộc
1. **Không commit/push trực tiếp** lên `main` (kể cả khi dùng AI hỗ trợ).
2. **Commit message** rõ ràng theo chuẩn: `<type>: <mô tả ngắn>` (ví dụ: `feat: thêm popup tách bill tại /staff`, `fix: sửa lỗi kéo thả trên mobile`).
3. **Pull Request (PR):** Nhánh `feat/*` mở PR vào `dev`, tự kiểm tra `npm run build` pass trước khi mở PR và có ít nhất **1 thành viên khác review** mới được merge.
4. **Bảo mật:** Tuyệt đối không commit `.env`, Firebase private key hay thông tin nhạy cảm lên Git.

---

## 3. Quy tắc sử dụng AI trong dự án

- Đọc kỹ file `AGENTS.md` ở thư mục gốc trước khi bắt đầu mọi task.
- **Think First, AI Second:** Với tính năng mới hoặc thay đổi lớn, lập file Plan ngắn trong `docs/KeHoach/` và thống nhất trước khi code.
- **Verify Everything:** Tự đọc lại `git diff` và chạy `npm run build` kiểm tra thực tế trước khi báo xong hoặc mở PR.
- **Give AI Context, Keep Control:** Không để AI sửa lan man ngoài phạm vi file của task đang làm.
