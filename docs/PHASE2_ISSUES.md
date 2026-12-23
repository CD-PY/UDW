# Danh sách GitHub Issues — Giai đoạn 2 (Đồng bộ Real-time & Vận hành nội bộ)

> **Hướng dẫn sử dụng:** Copy-paste trực tiếp từng mục để tạo Issue trên GitHub (`https://github.com/CD-PY/UDW/issues/new`).  
> **Cập nhật theo Master Plan 18 mục (4 vai trò) & SRS V1.1.1.** Mọi PR bắt buộc mở vào nhánh **`dev`** (`feat/* → dev`).

---

## Tổng quan phân bổ & Thứ tự triển khai (8 Issues)

| Issue | Tiêu đề ngắn | Người phụ trách | Mục Master Plan | Nhánh Git | Phụ thuộc |
| :---: | :--- | :--- | :---: | :--- | :--- |
| **GĐ2-1** | Hoàn thiện Seed Script, `.env` chung & Security Rules v2 (4 vai trò) | Châu Tuấn Kiệt | Mục 2 *(nốt GĐ1)* | `feat/core-seed-rules` | *(Ưu tiên số 1)* |
| **GĐ2-2** | Chuẩn hóa lớp Realtime Service (`onSnapshot` + fallback `BroadcastChannel`) | Châu Tuấn Kiệt | Mục 8 | `feat/realtime-sync` | GĐ2-1 |
| **GĐ2-3** | Nối Firestore cho Quản lý Bàn/QR (`/admin/tables`) & Cài đặt Quán + KDS (`/admin/settings`) | Châu Tuấn Kiệt | Mục 9 | `feat/admin-tables-settings` | GĐ2-1, GĐ2-2 |
| **GĐ2-4** | Chuẩn hóa Theo dõi đơn live, Hủy món & Cooldown 60s server-side (`/order/:tableId/status`) | Trần Nhật Tân | Mục 10 | `feat/customer-order-status` | GĐ2-1, GĐ2-2 |
| **GĐ2-5** | Nối Firestore Sơ đồ bàn 4 màu, Duyệt đơn đầu & Chuyển/Gộp bàn (`/staff/tables`) | Trần Nhật Tân | Mục 11 (Phần 1) | `feat/staff-table-map` | GĐ2-1, GĐ2-2 |
| **GĐ2-6** | Nối Firestore Thanh toán VietQR động, Tách bill, In hóa đơn & Đóng phiên (`/staff` & `/cashier`) | Trần Nhật Tân | Mục 11 (Phần 2) | `feat/staff-pos-vietqr` | GĐ2-5 |
| **GĐ2-7** | Nối Firestore KDS (`orders.activeStatuses`), Transaction 1/2 chạm & Undo mục Vừa xong (`/kitchen`) | Nguyễn Văn Hiếu | Mục 12 (Phần 1) | `feat/kitchen-kds-realtime` | GĐ2-1, GĐ2-2 |
| **GĐ2-8** | Hoàn thiện KDS cấu hình linh hoạt (`kitchenConfig`: lọc trạm, gom mẻ, đồng hồ cam/đỏ, âm báo) | Nguyễn Văn Hiếu | Mục 12 (Phần 2) | `feat/kitchen-kds-realtime` | GĐ2-3, GĐ2-7 |

---

## Phần A: Châu Tuấn Kiệt (Nền tảng Firebase, Realtime & Admin Bàn/Cài đặt)

### Issue GĐ2-1: `[GĐ1→GĐ2][Core] Hoàn thiện Seed Script, chia sẻ .env chung & Firestore Security Rules v2 (4 vai trò)`
- **Assignee:** Châu Tuấn Kiệt
- **Labels:** `phase-2`, `priority: blocker`, `firebase`, `security`
- **Branch:** `feat/core-seed-rules` (tách từ `dev`)
- **Liên kết:** Mục 2 | `FR-01.2`, `FR-01.3`, `FR-01.4`, `BR-05`

**Checklist triển khai:**
- [ ] Tạo Firebase Project chung và gửi cấu hình `.env` cho Hiếu & Tân qua kênh riêng (tuyệt đối không commit `.env`).
- [ ] Tạo `scripts/seed.js` chạy lặp được: seed `>= 6` bàn (`T01`–`T06` có `currentToken`), `>= 12` món (có `sizes`, `toppings`, `station`), `store_config/public` (có `categories[]`, `serviceCooldownSeconds: 60`, `idleWarningMinutes: 120`, `kitchenConfig`) và `store_config/private` (VietQR + `vouchers[]`), kèm lệnh reset dữ liệu demo & hướng dẫn tạo `ADMIN` đầu tiên trong `README.md`.
- [ ] Cập nhật `firestore.rules` cho 4 vai trò (`CUSTOMER`, `STAFF`, `KITCHEN`, `ADMIN`):
  - Kiểm tra `isActive != false` cho mọi tài khoản nhân viên.
  - Chặn `CUSTOMER` đọc `store_config/private` và `users`.
  - Cho phép `KITCHEN` cập nhật riêng `menu_items.isAvailable` và trạng thái chế biến `orders`.
  - Kiểm tra cooldown 60s (`lastCallStaffAt`, `lastPaymentRequestAt`) theo `BR-05`.
- [ ] Tạo `firestore.indexes.json` nếu có truy vấn composite index.

**Phạm vi file:** `scripts/seed.js`, `firestore.rules`, `firestore.indexes.json`, `README.md`

---

### Issue GĐ2-2: `[GĐ2][Core] Chuẩn hóa lớp Realtime Service đa thiết bị (Firestore onSnapshot)`
- **Assignee:** Châu Tuấn Kiệt
- **Labels:** `phase-2`, `priority: high`, `realtime`
- **Branch:** `feat/realtime-sync` (tách từ `dev`)
- **Phụ thuộc:** GĐ2-1
- **Liên kết:** Mục 8 | `FR-03.1` → `FR-03.4`

**Checklist triển khai:**
- [ ] Chuẩn hóa các hàm subscribe trong `src/services/firestoreService.js` (hoặc `src/services/realtimeService.js`):
  - `subscribeAllTables(cb)`
  - `subscribeKitchenOrders(cb)` (`activeStatuses` `array-contains-any` `['CONFIRMED', 'PREPARING', 'READY']`)
  - `subscribeStaffOrders(cb)` (`activeStatuses` chứa `PENDING` hoặc `READY`)
  - `subscribeStoreConfigPublic(cb)` (đọc `categories`, `kitchenConfig`, `serviceCooldownSeconds`, `idleWarningMinutes`)
- [ ] Đảm bảo mọi hàm trả về hàm `unsubscribe` để dọn listener khi unmount (`FR-03.3`).
- [ ] Hiển thị chỉ báo `"Đang offline"` khi mất mạng và tự đồng bộ lại khi có mạng (`FR-03.2`); giữ fallback `BroadcastChannel` khi `VITE_USE_MOCK_REALTIME=true`.

**Phạm vi file:** `src/services/firestoreService.js`, `src/components/Navbar.jsx` (chỉ báo offline)

---

### Issue GĐ2-3: `[GĐ2][Admin] Nối Firestore cho Quản lý Bàn/QR (/admin/tables) & Cài đặt Quán + KDS (/admin/settings)`
- **Assignee:** Châu Tuấn Kiệt
- **Labels:** `phase-2`, `priority: high`, `admin`
- **Branch:** `feat/admin-tables-settings` (tách từ `dev`)
- **Phụ thuộc:** GĐ2-1, GĐ2-2
- **Liên kết:** Mục 9 | `FR-11.2`, `FR-11.3`

**Checklist triển khai:**
- [ ] `QRTableManagerPage.jsx`: bỏ `useState(INITIAL_TABLES)`, đọc/ghi trực tiếp Firestore `tables` (CRUD bàn theo khu vực, không cho xóa bàn `OCCUPIED`, sinh/in mã QR chứa `tableId` & `currentToken`, nút xoay token thủ công; giữ cảnh báo xóa khu vực 5s và sửa warning `oxlint` dòng `setDeleteCountdown`).
- [ ] `SettingsPage.jsx`: đổi tên trường khớp `DATA_CONTRACT.md` (`serviceCooldownSeconds`, `idleWarningMinutes`, `kitchenConfig: { touchMode, enableStations, enableBatching, warnMinutes, criticalMinutes }`); bấm **Lưu** ghi thật lên `store_config/public` và `store_config/private` (VietQR).
- [ ] Đồng bộ `settingsStore.js` với `store_config/public.kitchenConfig` real-time để KDS tự ẩn/hiện tính năng ngay khi Admin gạt công tắc.

**Phạm vi file:** `src/pages/admin/QRTableManagerPage.jsx`, `src/pages/admin/SettingsPage.jsx`, `src/store/settingsStore.js`

---

## Phần B: Trần Nhật Tân (Khách hàng Live & Phân hệ Nhân viên gộp Phục vụ + Thu ngân)

### Issue GĐ2-4: `[GĐ2][Customer] Chuẩn hóa Theo dõi đơn live, Hủy món & Cooldown 60s server-side (/order/:tableId/status)`
- **Assignee:** Trần Nhật Tân
- **Labels:** `phase-2`, `priority: high`, `customer`
- **Branch:** `feat/customer-order-status` (tách từ `dev`)
- **Phụ thuộc:** GĐ2-1, GĐ2-2
- **Liên kết:** Mục 10 | `FR-07.1` → `FR-07.3`, `BR-04`, `BR-05`

**Checklist triển khai:**
- [ ] Lắng nghe real-time các đợt gọi món của phiên bàn hiện tại (`subscribeTableSession`), hiển thị trạng thái từng món theo `items[].status` và lý do hủy (`cancelReason`) nếu bị Bếp/Nhân viên hủy.
- [ ] Nút **Hủy món**: chỉ hiển thị với món do chính khách tạo (`createdByUid`) đang ở `PENDING`, gọi `cancelOwnItem` chạy Transaction trên Firestore (bỏ mảng `cancelledIds` cục bộ).
- [ ] Tách riêng 2 nút **Gọi nhân viên** (`CALL_STAFF`) và **Yêu cầu thanh toán** (`REQUEST_PAYMENT`): ghi `pendingRequests` + `lastCallStaffAt` / `lastPaymentRequestAt` lên `tables/{tableId}`, tính đếm ngược cooldown 60s từ timestamp Firestore để F5 không vượt qua được (`BR-05`).

**Phạm vi file:** `src/pages/customer/OrderStatusPage.jsx`, `src/services/orderService.js`, `src/services/sessionService.js`

---

### Issue GĐ2-5: `[GĐ2][Staff] Nối Firestore Sơ đồ bàn 4 màu, Duyệt đơn đầu & Chuyển/Gộp bàn (/staff/tables)`
- **Assignee:** Trần Nhật Tân
- **Labels:** `phase-2`, `priority: high`, `staff`
- **Branch:** `feat/staff-table-map` (tách từ `dev`)
- **Phụ thuộc:** GĐ2-1, GĐ2-2
- **Liên kết:** Mục 11 (Phần 1) | `FR-08.1` → `FR-08.4`, `BR-01`, `BR-07`, `BR-10`

**Checklist triển khai:**
- [ ] Bỏ `useState(INITIAL_STAFF_TABLES)` trong `TableMapPOSPage.jsx`; dùng `subscribeAllTables` và `subscribeStaffOrders` hiển thị sơ đồ bàn 4 màu (`AVAILABLE`, `OCCUPIED`, `ASSISTANCE`, `PAYMENT_REQUESTED`) + cảnh báo phiên treo quá `idleWarningMinutes`.
- [ ] Duyệt đơn đầu phiên (`confirmFirstOrder`: `PENDING → CONFIRMED`, đặt `isFirstOrderConfirmed = true`) hoặc từ chối kèm lý do (`rejectOrder`).
- [ ] Xử lý yêu cầu gọi nhân viên (`resolveServiceRequest` theo thứ tự ưu tiên `PAYMENT_REQUESTED > ASSISTANCE > OCCUPIED`), đánh dấu `SERVED` khi có món `READY`.
- [ ] Chuyển bàn (`moveTable`) và gộp bàn (`mergeTables` dùng `mergedIntoTableId`) trong `writeBatch` theo `BR-07`.
- [ ] Dọn 3 import thừa (`QrCode`, `Printer`, `Split`) nếu chưa dùng để `npm run lint` đạt 0 warning.

**Phạm vi file:** `src/pages/staff/TableMapPOSPage.jsx`, `src/services/sessionService.js`

---

### Issue GĐ2-6: `[GĐ2][Staff] Nối Firestore Thanh toán VietQR động, Tách bill, In hóa đơn & Đóng phiên (/staff & /cashier)`
- **Assignee:** Trần Nhật Tân
- **Labels:** `phase-2`, `priority: high`, `staff`
- **Branch:** `feat/staff-pos-vietqr` (tách từ `dev`)
- **Phụ thuộc:** GĐ2-5
- **Liên kết:** Mục 11 (Phần 2) | `FR-10.1` → `FR-10.5`, `BR-06`, `BR-08`, `BR-09`

**Checklist triển khai:**
- [ ] Tính tổng hóa đơn phiên bàn từ các đợt trên Firestore (bỏ qua món `CANCELLED`), đọc thông tin ngân hàng từ `store_config/private` để sinh mã **VietQR động** (có fallback hiển thị STK/số tiền/nội dung nếu ảnh lỗi) kèm bước tải/chụp ảnh xác nhận chuyển khoản.
- [ ] Hỗ trợ tách bill theo người / theo món (`payments[]`), đảm bảo tổng các phần tách = `totalAmount` (`BR-08`).
- [ ] In hóa đơn bằng `window.print()` (CSS in gọn).
- [ ] Thực thi `closeSession(sessionId, payments)` trong `writeBatch`: chặn đóng nếu còn món chưa `SERVED`/`CANCELLED` (chỉ `ADMIN` được ép đóng), chuyển `SERVED → PAID`, `session → CLOSED`, `table → AVAILABLE` (cả bàn gộp nếu có), xoay `currentToken` mới (`BR-06`).

**Phạm vi file:** `src/pages/staff/TableMapPOSPage.jsx`, `src/pages/staff/components/*`, `src/services/orderService.js`

---

## Phần C: Nguyễn Văn Hiếu (Màn hình Điều phối Bếp KDS cấu hình linh hoạt)

### Issue GĐ2-7: `[GĐ2][Kitchen] Nối Firestore KDS (orders.activeStatuses), Transaction 1/2 chạm & Undo mục Vừa xong (/kitchen)`
- **Assignee:** Nguyễn Văn Hiếu
- **Labels:** `phase-2`, `priority: high`, `kitchen`
- **Branch:** `feat/kitchen-kds-realtime` (tách từ `dev`)
- **Phụ thuộc:** GĐ2-1, GĐ2-2
- **Liên kết:** Mục 12 (Phần 1) | `FR-09.1`, `FR-09.2`, `FR-09.3`, `BR-03`, `BR-04`

**Checklist triển khai:**
- [ ] Bỏ hoàn toàn `INITIAL_TICKETS` mock viết thường (`confirmed`, `preparing`) trong `KitchenKDSPage.jsx`; lắng nghe real-time từ `subscribeKitchenOrders` (lọc theo `activeStatuses`, sắp xếp FIFO theo `createdAt`).
- [ ] Chạy `updateItemStatus` trong Firestore Transaction hỗ trợ đủ 2 chế độ:
  - `TWO_TAP`: `CONFIRMED → PREPARING → READY`
  - `ONE_TAP`: `CONFIRMED → READY`
- [ ] Xây dựng mục **Vừa xong** hiển thị món `READY` kèm nút **Hoàn tác (Undo)** kéo ngược về `PREPARING` (hoặc `CONFIRMED` nếu `ONE_TAP`) khi chưa bị Nhân viên đánh dấu `SERVED` (`BR-03`).
- [ ] Nút **Báo hết món** (`toggleMenuItemAvailability` → đồng bộ khóa menu khách tức thì) và nút **Hủy món** (`CONFIRMED`/`PREPARING`/`READY` → `CANCELLED`, bắt buộc nhập `cancelReason` để khách nhìn thấy — `BR-04`).

**Phạm vi file:** `src/pages/kitchen/KitchenKDSPage.jsx`, `src/services/orderService.js`

---

### Issue GĐ2-8: `[GĐ2][Kitchen] Hoàn thiện KDS cấu hình linh hoạt (lọc trạm, gom mẻ, đồng hồ cam/đỏ, âm báo)`
- **Assignee:** Nguyễn Văn Hiếu
- **Labels:** `phase-2`, `priority: high`, `kitchen`
- **Branch:** `feat/kitchen-kds-realtime` (tách từ `dev`)
- **Phụ thuộc:** GĐ2-3, GĐ2-7
- **Liên kết:** Mục 12 (Phần 2) | `FR-09.1`, `FR-09.4`, `FR-09.5`, `TC-09`

**Checklist triển khai:**
- [ ] Đọc `store_config/public.kitchenConfig` real-time (fallback `settingsStore` khi offline) để tự động ẩn/hiện trên cùng 1 màn hình `/kitchen`:
  - `enableStations = true`: hiện thanh lọc `Tất cả | Quầy nước (DRINK) | Bếp nóng (KITCHEN)` theo `menu_items.station`.
  - `enableBatching = true`: hiện bảng gom mẻ cộng dồn số lượng món trùng (`menuItemId + size`) đang `CONFIRMED`/`PREPARING`.
- [ ] Đồng hồ chờ thời gian thực theo `createdAt` của phiếu: tự đổi màu **cam** khi vượt `warnMinutes` (mặc định `5` phút) và **đỏ** khi vượt `criticalMinutes` (mặc định `7` phút).
- [ ] Thêm nút **"Bật âm thanh"** (vượt cơ chế chặn autoplay của trình duyệt — `R-12`) phát tiếng chuông khi có phiếu mới xuất hiện trên KDS.
- [ ] Kiểm thử toàn bộ kịch bản `TC-09`, `npm run lint` và `npm run build` đạt 0 lỗi.

**Phạm vi file:** `src/pages/kitchen/KitchenKDSPage.jsx`
