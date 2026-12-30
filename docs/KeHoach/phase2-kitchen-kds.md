# Kế hoạch: Giai đoạn 2 — Màn hình Điều phối Bếp KDS cấu hình linh hoạt (`/kitchen`)

- **Người thực hiện:** Nguyễn Văn Hiếu (`hieunguyenpro1919`)
- **Nhánh Git:** `feat/kitchen-kds-realtime` *(tách từ `dev`)*
- **Vai trò liên quan:** Bếp / Quầy Bar (`KITCHEN`), Quản lý (`ADMIN`)
- **Issues liên quan:** `#32` (`GĐ2-6`), `#33` (`GĐ2-7`)

## 1. Mục tiêu
Nâng cấp `src/pages/kitchen/KitchenKDSPage.jsx` từ bản mock cứng (`INITIAL_TICKETS`) sang bản **thời gian thực chuẩn SRS V1.1.1**:
1. Đọc danh sách đợt gọi món từ Firestore (`orders` lọc `activeStatuses` chứa `CONFIRMED`, `PREPARING`, `READY`), sắp xếp FIFO theo `createdAt`; fallback mượt sang `useSessionStore` khi chạy Demo chưa có `.env`.
2. Đọc `kitchenConfig` real-time từ `store_config/public` (tương thích ngược cả key cũ và key SRS V1.1.1: `touchMode`, `enableStations`, `enableBatching`, `warnMinutes`, `criticalMinutes`).
3. Mọi thao tác đổi trạng thái món chạy qua `updateOrderItemStatus` (Firestore Transaction):
   - Chế độ `TWO_TAP`: `CONFIRMED → PREPARING → READY`
   - Chế độ `ONE_TAP`: `CONFIRMED → READY`
   - Mục **Vừa xong**: nút **Hoàn tác (Undo)** kéo `READY` ngược về `PREPARING` (hoặc `CONFIRMED` khi `ONE_TAP`) trước khi Nhân viên đánh dấu `SERVED` (`BR-03`).
   - Nút **Hủy món**: bắt buộc nhập `cancelReason` (`BR-04`).
4. Nút **Báo hết món nhanh** gọi `toggleMenuItemAvailability` đồng bộ tức thì lên menu khách.
5. Bổ sung **đồng hồ chờ live** đổi màu cam (`warnMinutes = 5p`) / đỏ (`criticalMinutes = 7p`), **bảng gom mẻ** (`name + size`), **bộ lọc trạm** (`DRINK | KITCHEN`) và **nút Bật âm thanh** (`Web Audio API` — `R-12`).

## 2. Các file dự kiến sửa
- `src/pages/kitchen/KitchenKDSPage.jsx`

## 3. Tiêu chí kiểm tra (Verify)
- [ ] Không còn `INITIAL_TICKETS` mock viết thường.
- [ ] Hiển thị đúng ở cả 2 chế độ `TWO_TAP` / `ONE_TAP`, lọc trạm, gom mẻ, Undo mục Vừa xong, hủy món bắt buộc lý do, báo hết món và nút Bật âm thanh.
- [ ] `npm run lint` — 0 warnings, 0 errors.
- [ ] `npm run build` — thành công không lỗi.

