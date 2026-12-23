# Danh sách GitHub Issues — Xử lý Tồn đọng & Chuẩn hóa theo Plan mới (4 Vai trò / SRS V1.1.1)

> **Mục đích:** Giải quyết dứt điểm toàn bộ các điểm tồn đọng, lệch schema và cảnh báo code đang có sau khi nhóm chốt **Master Plan 18 mục (4 vai trò)** & **SRS V1.1.1**, đảm bảo nền tảng sạch 100% trước khi mở Issue Giai đoạn 2.  
> **Quy ước Git:** Mọi nhánh sửa đều tách từ `dev` và mở PR vào **`dev`** (`fix/*` hoặc `chore/* → dev`).

---

## Tổng quan 5 Issues tồn đọng cần xử lý ngay

| STT | Tiêu đề ngắn | Người phụ trách | Mức ưu tiên | Nhánh đề xuất |
| :---: | :--- | :--- | :---: | :--- |
| **TĐ-1** | Hoàn thiện Seed Script, chia sẻ `.env` chung & `firestore.rules` v2 (4 vai trò) | Châu Tuấn Kiệt | Blocker | `fix/core-seed-rules-4roles` |
| **TĐ-2** | Chuẩn hóa Schema `kitchenConfig` & Cài đặt Quán (`settingsStore.js`, `SettingsPage.jsx`) | Châu Tuấn Kiệt | Cao | `fix/settings-kds-schema` |
| **TĐ-3** | Cập nhật `ORDER_STATUS_FLOW` hỗ trợ KDS 1 chạm (`ONE_TAP`) & Undo mục Vừa xong | Nguyễn Văn Hiếu | Cao | `fix/order-status-flow-v111` |
| **TĐ-4** | Đồng bộ `OrderStatusPage.jsx` với `orderService.js` (V1.1), tách Cooldown 2 nút & Hủy món thật | Trần Nhật Tân | Cao | `fix/customer-order-status-sync` |
| **TĐ-5** | Merge PR dọn 4 vai trò (`feat/phase1-hieu-auth-admin`) & Dọn sạch 4 warning `oxlint` | Hiếu + Tân + Kiệt | Trung bình | `chore/cleanup-lint-4roles` |

---

### Issue TĐ-1: `[Backlog][Core] Hoàn thiện Seed Script, chia sẻ .env chung & Firestore Security Rules v2 (4 vai trò)`
- **Assignee:** Châu Tuấn Kiệt
- **Labels:** `backlog`, `priority: blocker`, `firebase`, `security`
- **Branch:** `fix/core-seed-rules-4roles` (tách từ `dev`)
- **Liên kết:** Master Plan Mục 2 | `FR-01.2`, `FR-01.3`, `FR-01.4`, `BR-05`

**Vấn đề hiện tại:**
- Chưa có `.env` Firebase chung cho 3 thành viên test đọc/ghi thật.
- Chưa có seed script dữ liệu mẫu (`>= 6` bàn, `>= 12` món, `store_config/public` & `private`) và hướng dẫn tạo tài khoản `ADMIN` đầu tiên trong `README.md`.
- `firestore.rules` hiện tại chưa chặn tài khoản bị khóa (`isActive == false`), đang để `allow read: if true` cho cả `store_config/private` (lộ STK ngân hàng/voucher), chưa cho `KITCHEN` cập nhật riêng `menu_items.isAvailable`, và chưa kiểm tra cooldown 60s (`BR-05`).

**Checklist xử lý:**
- [ ] Chia sẻ cấu hình `.env` Firebase chung qua kênh nội bộ (tuyệt đối không commit `.env`).
- [ ] Tạo `scripts/seed.js` chạy lặp được + lệnh reset demo (seed `tables`, `menu_items` kèm `station`, `store_config/public` kèm `categories` & `kitchenConfig`, `store_config/private` kèm VietQR & `vouchers`) và ghi hướng dẫn tạo `ADMIN` đầu tiên vào `README.md`.
- [ ] Cập nhật `firestore.rules` cho 4 vai trò (`CUSTOMER`, `STAFF`, `KITCHEN`, `ADMIN`):
  - Chặn mọi thao tác nội bộ nếu `users/{uid}.isActive == false`.
  - Tách `store_config/public` (đọc công khai) và `store_config/private` (chỉ `STAFF`, `ADMIN` đọc; `ADMIN` ghi).
  - Cho phép `KITCHEN` chỉ sửa duy nhất trường `isAvailable` trên `menu_items`.
  - Kiểm tra cooldown 60s (`lastCallStaffAt`, `lastPaymentRequestAt`) theo `BR-05`.
- [ ] Tạo `firestore.indexes.json` nếu có truy vấn cần chỉ mục tổng hợp và test ≥ 10 ca trên Rules Playground.

**Phạm vi file:** `scripts/seed.js`, `firestore.rules`, `firestore.indexes.json`, `README.md`

---

### Issue TĐ-2: `[Backlog][Admin] Chuẩn hóa Schema kitchenConfig & Lưu thật Cài đặt Quán (settingsStore & SettingsPage)`
- **Assignee:** Châu Tuấn Kiệt
- **Labels:** `backlog`, `priority: high`, `schema-drift`
- **Branch:** `fix/settings-kds-schema` (tách từ `dev`)
- **Liên kết:** Master Plan Mục 9 | `DATA_CONTRACT.md`, `FR-11.3`

**Vấn đề hiện tại:**
- `src/store/settingsStore.js` đang dùng tên trường cũ (`twoTapMode`, `showStationFilter`, `showBatching`, `showWaitWarning`) không khớp với `store_config/public.kitchenConfig` trong SRS V1.1.1 (`touchMode: 'TWO_TAP' | 'ONE_TAP'`, `enableStations`, `enableBatching`, `warnMinutes: 5`, `criticalMinutes: 7`).
- `src/pages/admin/SettingsPage.jsx` bấm nút **Lưu** hiện chỉ hiện `toast.success(...)` mà không lưu vào store hay Firestore; đồng thời tên trường đang lệch (`serviceCooldownSec`, `staleSessionMin` thay vì `serviceCooldownSeconds`, `idleWarningMinutes`).

**Checklist xử lý:**
- [ ] Cập nhật `src/store/settingsStore.js` khớp hoàn toàn cấu trúc `kitchenConfig` (`touchMode`, `enableStations`, `enableBatching`, `warnMinutes`, `criticalMinutes`) + hàm đồng bộ từ Firestore `store_config/public`.
- [ ] Cập nhật `src/pages/admin/SettingsPage.jsx` dùng đúng tên trường `serviceCooldownSeconds`, `idleWarningMinutes`, thêm ô chỉnh `warnMinutes` / `criticalMinutes` cho KDS, và lưu thật lên `store_config/public` + `store_config/private` khi có Firebase (fallback lưu vào Zustand persist khi chạy Demo).
- [ ] Cập nhật lại chỗ đọc `kdsConfig` trong `KitchenKDSPage.jsx` nếu đổi tên key (phối hợp Hiếu) để không lỗi runtime.

**Phạm vi file:** `src/store/settingsStore.js`, `src/pages/admin/SettingsPage.jsx`

---

### Issue TĐ-3: `[Backlog][Core] Cập nhật ORDER_STATUS_FLOW hỗ trợ KDS 1 chạm (ONE_TAP) & Undo mục Vừa xong`
- **Assignee:** Nguyễn Văn Hiếu
- **Labels:** `backlog`, `priority: high`, `kitchen`
- **Branch:** `fix/order-status-flow-v111` (tách từ `dev`)
- **Liên kết:** Master Plan Mục 12 | `BR-03`, `FR-09.2`, `FR-09.3`

**Vấn đề hiện tại:**
- Trong `src/services/firestoreService.js` (dòng 35), `ORDER_STATUS_FLOW` hiện chỉ cho phép `CONFIRMED → PREPARING → READY` (cứng 2 chạm), chưa cho phép đi thẳng `CONFIRMED → READY` khi bật chế độ KDS 1 chạm (`ONE_TAP`), và chưa cho phép ngoại lệ hoàn tác `READY → PREPARING` (hoặc `CONFIRMED` nếu `ONE_TAP`) ở mục Vừa xong trước khi Nhân viên đánh dấu `SERVED` theo `BR-03` V1.1.1.

**Checklist xử lý:**
- [ ] Cập nhật `canTransitionOrderStatus(currentStatus, nextStatus, { touchMode, allowUndo })` trong `src/services/firestoreService.js` hỗ trợ:
  - `TWO_TAP`: `CONFIRMED → PREPARING → READY`.
  - `ONE_TAP`: `CONFIRMED → READY`.
  - Ngoại lệ Undo mục Vừa xong: `READY → PREPARING` (hoặc `CONFIRMED` khi `ONE_TAP`) chỉ khi món chưa chuyển `SERVED`.
- [ ] Đảm bảo `src/services/orderService.js` dùng chung luật chuyển trạng thái này trong transaction.
- [ ] Chạy `npm run lint` và `npm run build` đạt 0 lỗi.

**Phạm vi file:** `src/services/firestoreService.js`, `src/services/orderService.js`

---

### Issue TĐ-4: `[Backlog][Customer] Đồng bộ OrderStatusPage với orderService V1.1, tách Cooldown 2 nút & Hủy món thật`
- **Assignee:** Trần Nhật Tân
- **Labels:** `backlog`, `priority: high`, `customer`
- **Branch:** `fix/customer-order-status-sync` (tách từ `dev`)
- **Liên kết:** Master Plan Mục 10 | `FR-07.1` → `FR-07.3`, `BR-04`, `BR-05`

**Vấn đề hiện tại:**
- `OrderMenuPage.jsx` đã chuyển sang chuẩn V1.1 (`items[].status`, `unitPrice`, `qty`, `sessionService`, `orderService`), nhưng `src/pages/customer/OrderStatusPage.jsx` vẫn đang đọc theo kiểu cũ (`o.status`, `i.price`, `i.quantity`).
- Nút Hủy đơn đang chỉ ẩn trong state local `cancelledIds` thay vì gọi `cancelOwnItem` lên `sessionStore` / Firestore (chỉ hủy được món `PENDING` của chính khách đó).
- Cooldown 60s đang lưu ở 1 biến `useState(0)` dùng chung cho cả 2 nút **Gọi nhân viên** & **Yêu cầu thanh toán** (F5 là mất, không tách riêng `lastCallStaffAt` và `lastPaymentRequestAt` theo `BR-05`).

**Checklist xử lý:**
- [ ] Hiển thị chi tiết từng đợt và từng món theo đúng trường mới (`items[].status`, `unitPrice`, `qty`, `size`, `toppings`, `cancelReason`).
- [ ] Nối nút Hủy món `PENDING` gọi thật qua `sessionStore` / `orderService.cancelOwnItem` (khóa ngay khi món đã `CONFIRMED`).
- [ ] Tách riêng 2 bộ đếm cooldown 60s cho **Gọi nhân viên** (`CALL_STAFF`) và **Yêu cầu thanh toán** (`REQUEST_PAYMENT`), đồng bộ timestamp với `tables` trên Firestore (fallback `localStorage` khi chạy Demo) để F5 không vượt qua được.
- [ ] Chạy `npm run lint` và `npm run build` đạt 0 lỗi.

**Phạm vi file:** `src/pages/customer/OrderStatusPage.jsx`, `src/store/sessionStore.js`

---

### Issue TĐ-5: `[Backlog][Chore] Chốt PR dọn 4 vai trò trên dev & Dọn sạch 4 warning oxlint`
- **Assignee:** Nguyễn Văn Hiếu *(PR 4 vai trò)*, Trần Nhật Tân *(3 warning `TableMapPOSPage`)*, Châu Tuấn Kiệt *(1 warning `QRTableManagerPage`)*
- **Labels:** `backlog`, `chore`, `code-quality`
- **Branch:** `feat/phase1-hieu-auth-admin` *(đã sẵn sàng)* & `chore/fix-oxlint-warnings`

**Vấn đề hiện tại:**
- PR #19 đã merge bản 5 vai trò vào `dev`; commit `2a51069` dọn gọn về 4 vai trò (xóa placeholder `CashierPOSPage.jsx`, gộp `/cashier` về `TableMapPOSPage` cho `STAFF` & `ADMIN`) đang nằm trên `feat/phase1-hieu-auth-admin` chưa merge vào `dev`.
- Toàn dự án còn 4 warning `oxlint`:
  - `src/pages/staff/TableMapPOSPage.jsx` (dòng 7–9): 3 import thừa `QrCode`, `Printer`, `Split`.
  - `src/pages/admin/QRTableManagerPage.jsx` (dòng 83): gọi `setDeleteCountdown(5)` đồng bộ trong `useEffect` (`react(set-state-in-effect)`).

**Checklist xử lý:**
- [ ] Hiếu mở và merge PR `feat/phase1-hieu-auth-admin → dev` để hoàn tất chuyển đổi 4 vai trò trong code.
- [ ] Tân gỡ 3 import chưa dùng trong `TableMapPOSPage.jsx`.
- [ ] Kiệt chuyển `setDeleteCountdown(5)` ra event handler mở modal xóa khu vực trong `QRTableManagerPage.jsx`.
- [ ] Xác nhận `npm run lint` đạt **0 warnings, 0 errors** trên toàn bộ dự án.
