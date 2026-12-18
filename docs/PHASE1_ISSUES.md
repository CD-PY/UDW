# Danh sách GitHub Issues — Giai đoạn 1 (Nền tảng, Phân quyền & Luồng Khách gọi món)

> **Hướng dẫn sử dụng:** Mỗi mục bên dưới được định dạng sẵn để copy-paste trực tiếp khi tạo Issue trên GitHub (`https://github.com/CD-PY/UDW/issues/new`).  
> **Tài liệu đối chiếu bắt buộc:** `docs/SRS.md` (V1.1), `docs/DATA_CONTRACT.md`, `docs/BUSINESS_RULES.md`, `AGENTS.md`.

---

## Tổng quan phân bổ & Thứ tự ưu tiên (12 Issues)

| Issue | Tiêu đề ngắn | Người phụ trách | Mục Master Plan | Nhánh Git | Phụ thuộc |
| :---: | :--- | :--- | :---: | :--- | :--- |
| **#1** | Cài Firebase SDK, `.env.example` & Chuẩn hóa Enum/MockData V1.1 | Châu Tuấn Kiệt | Mục 1, 2 | `feat/core-firebase-setup` | *(Làm đầu tiên)* |
| **#2** | Thiết lập 6 Collection Firestore, Seed Script & Service lõi | Châu Tuấn Kiệt | Mục 2 | `feat/core-firestore-schema` | #1 |
| **#3** | Viết & Kiểm thử Firestore Security Rules v2 cho 5 vai trò | Châu Tuấn Kiệt | Mục 2 | `feat/core-security-rules` | #2 |
| **#4** | Nâng cấp Đăng nhập Firebase Auth (`/login`) & `authStore` 5 vai trò | Nguyễn Văn Hiếu | Mục 3 | `feat/auth-roles` | #1 |
| **#5** | Hoàn thiện `ProtectedRoute` & Cập nhật `AppRoutes` theo SRS V1.1 | Nguyễn Văn Hiếu | Mục 3 | `feat/auth-roles` | #4 |
| **#6** | Xây dựng trang Quản lý tài khoản nhân viên (`/admin/users`) | Nguyễn Văn Hiếu | Mục 3 | `feat/admin-users` | #2, #5 |
| **#7** | Xây dựng trang Quản lý thực đơn CRUD & Bật/tắt hết món (`/admin/menu`) | Nguyễn Văn Hiếu | Mục 4 | `feat/admin-menu-crud` | #2, #5 |
| **#8** | Quét QR, Kiểm tra Token & Định danh Phiên bàn (Table Session) | Trần Nhật Tân | Mục 5 | `feat/customer-session` | #1, #2 |
| **#9** | Giao diện Thực đơn Mobile-first, Tìm kiếm & Bộ lọc món | Trần Nhật Tân | Mục 6 | `feat/customer-menu` | #1 |
| **#10** | Modal Tùy chỉnh món (Size, Đường/Đá, Topping, Ghi chú) & Cộng dồn giá | Trần Nhật Tân | Mục 6 | `feat/customer-menu` | #9 |
| **#11** | Luồng Gọi món trực tiếp (không giỏ hàng) kèm thanh Undo 5 giây | Trần Nhật Tân | Mục 7 | `feat/customer-direct-order` | #8, #10 |
| **#12** | Ghi đợt gọi món vào Firestore (Transaction), Gọi thêm đợt & Chặn hết món | Trần Nhật Tân | Mục 7 | `feat/customer-direct-order` | #2, #11 |

---

## Phần A: Châu Tuấn Kiệt (Hệ thống chung & Firebase)

### Issue #1: `[GĐ1][Core] Cài đặt Firebase SDK, cấu hình môi trường & Chuẩn hóa Enum/MockData V1.1`
- **Assignee:** Châu Tuấn Kiệt
- **Labels:** `phase-1`, `priority: blocker`, `core`
- **Branch:** `feat/core-firebase-setup` (tách từ `dev`)
- **Liên kết SRS / Master Plan:** Mục 1, Mục 2 | `FR-01.1`

**Mô tả công việc:**
Cập nhật nền tảng mã nguồn từ bản starter cũ (3 role chữ thường) lên đúng chuẩn **SRS V1.1** để Hiếu và Tân có thể code song song ngay mà không bị lệch schema.

**Checklist triển khai:**
- [ ] Cài đặt package `firebase` vào `package.json`.
- [ ] Tạo file `.env.example` chứa các biến `VITE_FIREBASE_*` và `VITE_USE_MOCK_REALTIME=false` (đảm bảo `.env` đã nằm trong `.gitignore`).
- [ ] Tạo `src/api/firebase.js` khởi tạo `app`, `db` (Firestore kèm `persistentLocalCache`), `auth` (Firebase Auth).
- [ ] Tạo `src/data/enums.js` (hoặc export trong `src/data/mockData.js`) chứa đầy đủ enum `UPPER_SNAKE` theo `docs/DATA_CONTRACT.md`: `ROLES`, `TABLE_STATUS`, `SERVICE_REQUEST`, `SESSION_STATUS`, `ITEM_STATUS`, `PAYMENT_METHOD`, `DISCOUNT_TYPE`.
- [ ] Cập nhật `src/data/mockData.js` khớp hoàn toàn schema V1.1 (`tables`, `menu_items` có `sizes`, `toppings`, `isAvailable`, `isBestSeller`, `isNew`, `isCombo`, `store_config/public.categories`).

**Phạm vi file được sửa:**
`package.json`, `.env.example`, `src/api/firebase.js`, `src/data/mockData.js`

**Tiêu chí hoàn thành (DoD):**
- [ ] Không còn enum viết thường cũ (`admin`, `staff`, `pending`...) trong `mockData.js`.
- [ ] `npm run build` và `npm run lint` đạt 0 lỗi, 0 cảnh báo.
- [ ] Đã merge vào `dev` để Hiếu và Tân kéo về.

---

### Issue #2: `[GĐ1][Core] Thiết lập 6 Collection Firestore, Seed Script & Hàm Service lõi`
- **Assignee:** Châu Tuấn Kiệt
- **Labels:** `phase-1`, `priority: high`, `firebase`
- **Branch:** `feat/core-firestore-schema` (tách từ `dev`)
- **Phụ thuộc:** Issue #1
- **Liên kết SRS / Master Plan:** Mục 2 | `FR-01`, `FR-01.3`

**Mô tả công việc:**
Khởi tạo cấu trúc 6 collection lõi trên Firebase Firestore, viết script seed dữ liệu mẫu chạy lặp lại được và cung cấp các hàm service đọc/ghi cơ bản cho Giai đoạn 1.

**Checklist triển khai:**
- [ ] Khởi tạo và xác minh 6 collection trên Firestore: `tables`, `sessions`, `orders`, `menu_items`, `users`, `store_config` (`public` và `private`).
- [ ] Viết seed script (`scripts/seed.js` hoặc nút/tiện ích seed có thể chạy lặp lại) tạo tối thiểu:
  - `>= 6` bàn (`T01` → `T06`) có `currentToken`, `capacity`, `area`, `status: 'AVAILABLE'`.
  - `>= 12` món trong `menu_items` đầy đủ `sizes`, `toppings`, `isAvailable`, `isBestSeller`, `isNew`.
  - `store_config/public` (có `categories[]`, `serviceCooldownSeconds: 60`, `idleWarningMinutes: 120`) và `store_config/private` (cấu hình ngân hàng VietQR mẫu & `vouchers[]`).
  - Tài liệu `users/{uid}` mẫu cho các vai trò (`ADMIN`, `STAFF`, `KITCHEN`, `CASHIER`).
- [ ] Bổ sung hàm reset dữ liệu demo và ghi hướng dẫn tạo tài khoản `ADMIN` đầu tiên vào `README.md`.

**Phạm vi file được sửa:**
`scripts/seed.js` (hoặc `src/api/seed.js`), `src/api/firestoreService.js`, `README.md`

**Tiêu chí hoàn thành (DoD):**
- [ ] Chạy seed script thành công, dữ liệu trên Firestore khớp 100% trường trong `docs/DATA_CONTRACT.md`.
- [ ] `npm run build` và `npm run lint` đạt 0 lỗi.

---

### Issue #3: `[GĐ1][Security] Viết & Kiểm thử Firestore Security Rules v2 cho 5 vai trò`
- **Assignee:** Châu Tuấn Kiệt
- **Labels:** `phase-1`, `priority: high`, `security`
- **Branch:** `feat/core-security-rules` (tách từ `dev`)
- **Phụ thuộc:** Issue #2
- **Liên kết SRS / Master Plan:** Mục 2 | `FR-01.2`, `FR-01.4`

**Mô tả công việc:**
Xây dựng `firestore.rules` và `firestore.indexes.json` theo ma trận phân quyền của SRS V1.1 để đảm bảo khách không đăng nhập không thể sửa menu/giá/cấu hình và không đọc được thông tin nội bộ.

**Checklist triển khai:**
- [ ] Tạo `firestore.rules` thực thi đúng ma trận quyền:
  - `CUSTOMER` (Anonymous Auth): chỉ đọc `store_config/public`, `menu_items`, `tables`; chỉ đọc/ghi `sessions` và `orders` thuộc phiên có `uid` trong `guestUids`; chỉ hủy được món `PENDING` do chính mình tạo (`createdByUid`).
  - Chặn `CUSTOMER` đọc `users` và `store_config/private`; chặn ghi `menu_items`, `users`, `store_config`.
  - Tài khoản nhân viên có `isActive == false` bị từ chối mọi thao tác đọc/ghi nội bộ.
  - Kiểm tra cooldown `serviceCooldownSeconds` (60s) trên `tables.lastCallStaffAt` và `tables.lastPaymentRequestAt` (`BR-05`).
- [ ] Tạo `firestore.indexes.json` cho các truy vấn cần composite index (VD: `orders` theo `sessionId` + `batchNumber`, `activeStatuses`).
- [ ] Kiểm thử ít nhất **10 trường hợp** trên Firebase Rules Playground / Emulator và ghi lại kết quả test.

**Phạm vi file được sửa:**
`firestore.rules`, `firestore.indexes.json`

**Tiêu chí hoàn thành (DoD):**
- [ ] Deploy rules lên Firebase thành công.
- [ ] Đạt tối thiểu 10/10 ca kiểm thử phân quyền (allow/deny) theo `FR-01.4`.

---

## Phần B: Nguyễn Văn Hiếu (Phân quyền 5 vai trò & Quản trị Thực đơn)

### Issue #4: `[GĐ1][Auth] Nâng cấp Đăng nhập Firebase Auth (/login) & authStore cho 5 vai trò`
- **Assignee:** Nguyễn Văn Hiếu
- **Labels:** `phase-1`, `priority: high`, `auth`
- **Branch:** `feat/auth-roles` (tách từ `dev`)
- **Phụ thuộc:** Issue #1
- **Liên kết SRS / Master Plan:** Mục 3 | `FR-02`, `FR-02.1`

**Mô tả công việc:**
Thay thế logic đăng nhập mock trong `authStore.js` và `LoginPage.jsx` bằng **Firebase Auth (Email / Mật khẩu)** kết hợp đọc hồ sơ từ `users/{uid}` trên Firestore.

**Checklist triển khai:**
- [ ] Cập nhật `src/store/authStore.js`:
  - Lắng nghe `onAuthStateChanged` từ Firebase Auth.
  - Khi đăng nhập, đọc `users/{uid}` để lấy `role` (`STAFF`, `KITCHEN`, `CASHIER`, `ADMIN`), `displayName`, `isActive`.
  - Nếu `isActive === false` → tự động `signOut()`, báo lỗi "Tài khoản đã bị khóa".
- [ ] Cập nhật `src/pages/auth/LoginPage.jsx`:
  - Form đăng nhập Email + Mật khẩu (bỏ đăng nhập username/password mock, bỏ OTP SĐT).
  - Sau khi đăng nhập thành công, tự động điều hướng theo vai trò:
    - `STAFF` → `/staff/tables`
    - `KITCHEN` → `/kitchen`
    - `CASHIER` → `/cashier`
    - `ADMIN` → `/admin/dashboard`
- [ ] Cập nhật nút Đăng xuất ở `Navbar.jsx` gọi `signOut()` của Firebase.

**Phạm vi file được sửa:**
`src/store/authStore.js`, `src/pages/auth/LoginPage.jsx`, `src/components/Navbar.jsx`

**Tiêu chí hoàn thành (DoD):**
- [ ] Đăng nhập được bằng 4 tài khoản nội bộ thật trên Firebase Auth và điều hướng đúng trang.
- [ ] Tài khoản `isActive = false` bị chặn ngay lúc đăng nhập.
- [ ] `npm run build` và `npm run lint` đạt 0 lỗi.

---

### Issue #5: `[GĐ1][Auth] Hoàn thiện ProtectedRoute & Cập nhật AppRoutes theo SRS V1.1`
- **Assignee:** Nguyễn Văn Hiếu
- **Labels:** `phase-1`, `priority: high`, `auth`
- **Branch:** `feat/auth-roles` (tách từ `dev`)
- **Phụ thuộc:** Issue #4
- **Liên kết SRS / Master Plan:** Mục 3 | `FR-02.2`

**Mô tả công việc:**
Cập nhật hệ thống định tuyến khớp bảng Routes của `docs/SRS.md` (V1.1) và chặn truy cập chéo giữa 5 vai trò.

**Checklist triển khai:**
- [ ] Cập nhật `src/routes/ProtectedRoute.jsx`:
  - Hiển thị trạng thái loading trong lúc chờ `onAuthStateChanged` khởi tạo (tránh bị đá nhầm về `/login` khi F5).
  - Chặn người chưa đăng nhập hoặc tài khoản `isActive === false` → chuyển về `/login`.
  - Cho phép `ADMIN` vào mọi khu vực vận hành (`/staff/tables`, `/kitchen`, `/cashier`, `/admin/*`).
  - Chặn truy cập chéo (VD: `KITCHEN` vào `/cashier` hoặc `/admin/*`) và hiển thị thông báo/chuyển về đúng trang của vai trò đó.
- [ ] Cập nhật `src/routes/AppRoutes.jsx` khai báo đủ các route V1.1:
  - `/order/:tableId`, `/order/:tableId/status`, `/login`
  - `/staff/tables`, `/kitchen`, `/cashier`
  - `/admin/dashboard`, `/admin/menu`, `/admin/tables`, `/admin/users`, `/admin/promotions`, `/admin/settings`
- [ ] Tạo các file trang placeholder tối thiểu cho route mới (`/cashier`, `/admin/users`, `/admin/promotions`, `/admin/settings`) nếu chưa có để build không lỗi.

**Phạm vi file được sửa:**
`src/routes/ProtectedRoute.jsx`, `src/routes/AppRoutes.jsx`, `src/pages/cashier/CashierPOSPage.jsx` (placeholder), `src/pages/admin/*` (placeholder nếu thiếu)

**Tiêu chí hoàn thành (DoD):**
- [ ] Test truy cập chéo giữa 4 vai trò nội bộ và khách chưa đăng nhập đều bị chặn chính xác.
- [ ] F5 trên trang nội bộ không bị mất phiên đăng nhập.
- [ ] `npm run build` và `npm run lint` đạt 0 lỗi.

---

### Issue #6: `[GĐ1][Admin] Xây dựng trang Quản lý tài khoản nhân viên (/admin/users)`
- **Assignee:** Nguyễn Văn Hiếu
- **Labels:** `phase-1`, `priority: high`, `admin`
- **Branch:** `feat/admin-users` (tách từ `dev`)
- **Phụ thuộc:** Issue #2, #5
- **Liên kết SRS / Master Plan:** Mục 3 | `FR-02.3`, `FR-02.4`

**Mô tả công việc:**
Xây dựng màn hình `/admin/users` cho phép `ADMIN` tạo tài khoản nhân viên mới, đổi vai trò và khóa/mở khóa tài khoản mà **không làm Admin bị đăng xuất**.

**Checklist triển khai:**
- [ ] Hiển thị bảng danh sách tài khoản từ collection `users` (`displayName`, `email`, `role`, `isActive`, `createdAt`).
- [ ] Modal **Tạo tài khoản nhân viên mới**:
  - Sử dụng **secondary Firebase App instance** (`initializeApp(config, 'Secondary')`) để gọi `createUserWithEmailAndPassword` nhằm giữ nguyên phiên đăng nhập của Admin (theo `FR-02.3` và rủi ro `R-13`).
  - Ghi bản ghi tương ứng vào `users/{uid}` với `role` (`STAFF`, `KITCHEN`, `CASHIER`, `ADMIN`) và `isActive: true`.
- [ ] Cho phép đổi `role` và bật/tắt công tắc `isActive` (khóa/mở khóa tài khoản) trực tiếp trên bảng.
- [ ] Không cho phép Admin tự khóa chính tài khoản đang đăng nhập của mình.

**Phạm vi file được sửa:**
`src/pages/admin/UserManagerPage.jsx`, `src/api/userService.js`

**Tiêu chí hoàn thành (DoD):**
- [ ] Admin tạo xong tài khoản mới vẫn ở nguyên màn hình `/admin/users` (không bị logout).
- [ ] Tài khoản vừa bị gạt `isActive = false` không đăng nhập hoặc thao tác được nữa.
- [ ] `npm run build` và `npm run lint` đạt 0 lỗi.

---

### Issue #7: `[GĐ1][Admin] Xây dựng trang Quản lý thực đơn CRUD & Bật/tắt hết món (/admin/menu)`
- **Assignee:** Nguyễn Văn Hiếu
- **Labels:** `phase-1`, `priority: high`, `admin`
- **Branch:** `feat/admin-menu-crud` (tách từ `dev`)
- **Phụ thuộc:** Issue #2, #5
- **Liên kết SRS / Master Plan:** Mục 4 | `FR-11.1`, `BR-05`

**Mô tả công việc:**
Hoàn thiện trang `/admin/menu` kết nối trực tiếp Firestore `menu_items` và `store_config/public.categories`, thay thế toàn bộ dữ liệu tĩnh hiện tại.

**Checklist triển khai:**
- [ ] Hiển thị danh sách món từ Firestore `menu_items`, hỗ trợ lọc theo danh mục và tìm kiếm theo tên.
- [ ] CRUD Danh mục món (lưu trong `store_config/public.categories[]`: `id`, `name`, `sortOrder`).
- [ ] Form/Modal **Thêm & Sửa món** đầy đủ trường theo `DATA_CONTRACT.md`:
  - `name`, `categoryId`, `price`, `description`, `image` (URL + preview ảnh).
  - Quản lý danh sách `sizes` (`{ name, extraPrice }`) và `toppings` (`{ name, price }`).
  - Cờ `isBestSeller`, `isNew`, `isAvailable`.
- [ ] Nút gạt (Toggle) **Bật/Tắt Hết hàng (`isAvailable`)** cập nhật tức thì lên Firestore để khóa/mở món trên màn hình khách (`BR-05`).
- [ ] Xử lý xóa món an toàn theo `FR-11.1`: món đã từng được gọi chỉ ẩn (`isAvailable = false`), không xóa cứng làm vỡ lịch sử đơn.

**Phạm vi file được sửa:**
`src/pages/admin/MenuManagerPage.jsx`, `src/api/menuService.js`

**Tiêu chí hoàn thành (DoD):**
- [ ] Thêm/sửa/ẩn món và đổi `isAvailable` lưu trực tiếp trên Firestore, F5 vẫn giữ đúng dữ liệu.
- [ ] `npm run build` và `npm run lint` đạt 0 lỗi.

---

## Phần C: Trần Nhật Tân (Phân hệ Khách hàng Mobile-first)

### Issue #8: `[GĐ1][Customer] Quét QR, Kiểm tra Token & Định danh Phiên bàn (Table Session)`
- **Assignee:** Trần Nhật Tân
- **Labels:** `phase-1`, `priority: high`, `customer`
- **Branch:** `feat/customer-session` (tách từ `dev`)
- **Phụ thuộc:** Issue #1, #2
- **Liên kết SRS / Master Plan:** Mục 5 | `FR-04`, `FR-04.1` → `FR-04.4`, `BR-01`, `BR-07`

**Mô tả công việc:**
Xây dựng cơ chế xác thực mã QR và tham gia phiên bàn tại `/order/:tableId?token=...` bằng Firebase Anonymous Auth, hỗ trợ nhiều khách ngồi cùng bàn dùng chung một phiên.

**Checklist triển khai:**
- [ ] Đọc `tableId` từ URL param và `token` từ query string (`?token=...`).
- [ ] Xử lý hàm `openOrJoinSession(tableId, token)` trong Firestore Transaction:
  - Kiểm tra `tables/{tableId}` tồn tại và `token === table.currentToken`.
  - Tự động đăng nhập ẩn danh (`signInAnonymously`) nếu chưa có `uid`.
  - Nếu bàn đã gộp (`mergedIntoTableId != null`) → tự động điều hướng/vào thẳng phiên của bàn chính (`BR-07`).
  - Nếu bàn `AVAILABLE` → tạo `sessions/{sessionId}` mới (`status: 'OPEN'`, `isFirstOrderConfirmed: false`, `batchCounter: 0`, `guestUids: [uid]`) và cập nhật bàn sang `OCCUPIED`.
  - Nếu bàn đang có `activeSessionId` (`OPEN`) → thêm `uid` hiện tại vào `guestUids` (`arrayUnion`).
- [ ] Xây dựng màn hình lỗi rõ ràng khi `tableId` không tồn tại, `token` sai hoặc phiên đã `CLOSED` (hướng dẫn gọi nhân viên / quét lại mã QR mới nhất; không ghi dữ liệu).
- [ ] Khi phiên chuyển sang `CLOSED` → hiển thị màn hình cảm ơn, khóa mọi nút gọi món (chỉ đọc).

**Phạm vi file được sửa:**
`src/pages/customer/OrderMenuPage.jsx`, `src/store/sessionStore.js`, `src/api/sessionService.js`

**Tiêu chí hoàn thành (DoD):**
- [ ] 2 thiết bị/tab ẩn danh cùng quét 1 link QR hợp lệ đều vào chung 1 `sessionId` và có mặt trong `guestUids`.
- [ ] Đổi sai `?token=` trên URL bị chặn và hiện màn hình lỗi ngay lập tức.
- [ ] `npm run build` và `npm run lint` đạt 0 lỗi.

---

### Issue #9: `[GĐ1][Customer] Giao diện Thực đơn Mobile-first, Tìm kiếm & Bộ lọc món`
- **Assignee:** Trần Nhật Tân
- **Labels:** `phase-1`, `priority: high`, `customer`, `ui-ux`
- **Branch:** `feat/customer-menu` (tách từ `dev`)
- **Phụ thuộc:** Issue #1
- **Liên kết SRS / Master Plan:** Mục 6 | `FR-05.1`, `FR-05.2`, `FR-05.4`

**Mô tả công việc:**
Thiết kế lại trang thực đơn `/order/:tableId` theo chuẩn **Mobile-first (360px–430px)**, tối ưu thao tác một tay trên điện thoại và hiển thị dữ liệu từ `menu_items` + `store_config/public.categories`.

**Checklist triển khai:**
- [ ] Header gọn gàng hiển thị tên quán, tên bàn (`tableName`), nút truy cập nhanh lịch sử/trạng thái đơn (`/order/:tableId/status`).
- [ ] Thanh danh mục cuộn ngang lấy từ `store_config/public.categories` (sắp xếp theo `sortOrder`).
- [ ] Ô tìm kiếm từ khóa theo tên/mô tả món + bộ lọc nhanh: **Bán chạy** (`isBestSeller`), **Món mới** (`isNew`), sắp xếp theo **Giá**.
- [ ] Thẻ món hiển thị ảnh (lazy loading), tên, mô tả ngắn, giá VND chuẩn (`29.000đ`), badge Bán chạy/Món mới.
- [ ] Món có `isAvailable === false`: làm mờ thẻ, gắn nhãn **"Hết hàng"** và khóa nút chọn.
- [ ] Đảm bảo bố cục không cuộn ngang trên màn hình `360px–430px`, mọi nút bấm đạt vùng chạm tối thiểu `44×44px`.

**Phạm vi file được sửa:**
`src/pages/customer/OrderMenuPage.jsx`, `src/pages/customer/components/*`

**Tiêu chí hoàn thành (DoD):**
- [ ] Kiểm tra trên Chrome DevTools (iPhone SE 375px & Pixel/Galaxy 360px) không vỡ layout, không scroll ngang.
- [ ] Lọc/tìm kiếm hoạt động mượt; món hết hàng không bấm chọn được.
- [ ] `npm run build` và `npm run lint` đạt 0 lỗi.

---

### Issue #10: `[GĐ1][Customer] Modal Tùy chỉnh món (Size, Đường/Đá, Topping, Ghi chú) & Cộng dồn giá`
- **Assignee:** Trần Nhật Tân
- **Labels:** `phase-1`, `priority: high`, `customer`
- **Branch:** `feat/customer-menu` (tách từ `dev`)
- **Phụ thuộc:** Issue #9
- **Liên kết SRS / Master Plan:** Mục 6 | `FR-05.3`

**Mô tả công việc:**
Xây dựng Bottom-sheet / Modal tùy chỉnh món ăn khi khách chạm vào một món còn hàng, tính đúng đơn giá `unitPrice` theo lựa chọn.

**Checklist triển khai:**
- [ ] Chọn **Size** (radio từ `item.sizes[]`, cộng thêm `extraPrice`).
- [ ] Chọn mức **Đường** (VD: 0%, 30%, 50%, 70%, 100%) và mức **Đá** (Không đá, Ít đá, Bình thường, Đá riêng).
- [ ] Chọn nhiều **Topping** (checkbox từ `item.toppings[]`, cộng dồn `price`).
- [ ] Chọn số lượng (`qty >= 1`) và ô nhập **Ghi chú riêng cho bếp** (`note`).
- [ ] Tính và hiển thị tức thì `unitPrice = price + size.extraPrice + sum(toppings.price)` và tổng tiền `unitPrice * qty` ngay trên nút **"Gọi món"**.

**Phạm vi file được sửa:**
`src/pages/customer/components/DishCustomizeModal.jsx`, `src/pages/customer/OrderMenuPage.jsx`

**Tiêu chí hoàn thành (DoD):**
- [ ] Thay đổi Size / Topping / Số lượng cập nhật tổng tiền chính xác 100%.
- [ ] Nút **"Gọi món"** trả về payload item đầy đủ trường (`menuItemId`, `name`, `unitPrice`, `size`, `sugar`, `ice`, `toppings`, `note`, `qty`).
- [ ] `npm run build` và `npm run lint` đạt 0 lỗi.

---

### Issue #11: `[GĐ1][Customer] Luồng Gọi món trực tiếp (không giỏ hàng) kèm thanh Undo 5 giây`
- **Assignee:** Trần Nhật Tân
- **Labels:** `phase-1`, `priority: high`, `customer`
- **Branch:** `feat/customer-direct-order` (tách từ `dev`)
- **Phụ thuộc:** Issue #8, #10
- **Liên kết SRS / Master Plan:** Mục 7 | `FR-06.1`, `BR-02`

**Mô tả công việc:**
Bỏ hoàn toàn luồng giỏ hàng truyền thống ở `OrderMenuPage.jsx` / `sessionStore.js`, thay bằng **gọi món trực tiếp** kèm thanh đếm ngược **Hoàn tác (Undo) 5 giây**.

**Checklist triển khai:**
- [ ] Gỡ bỏ state `cart` và thanh giỏ hàng cũ trong `OrderMenuPage.jsx` và `sessionStore.js`.
- [ ] Khi khách bấm **"Gọi món"** trong Modal:
  - Đóng modal, hiển thị toast/thanh đếm ngược **5 giây** kèm nút **"Hoàn tác (Undo)"** (dùng `react-hot-toast` hoặc component thanh đếm ngược riêng).
  - Trong 5 giây này **tuyệt đối chưa ghi gì lên Firestore**.
  - Nếu khách bấm **Undo** hoặc đóng/tải lại trang trong 5 giây → hủy timer, không tạo đợt gọi món.
  - Hết 5 giây → kích hoạt callback gửi đợt gọi món (nối vào Issue #12).

**Phạm vi file được sửa:**
`src/pages/customer/OrderMenuPage.jsx`, `src/pages/customer/components/UndoOrderBanner.jsx`, `src/store/sessionStore.js`

**Tiêu chí hoàn thành (DoD):**
- [ ] Bấm Undo trong 5s: không có request ghi dữ liệu nào phát đi.
- [ ] Tải lại trang (F5) khi thanh đếm ngược còn chạy: món không bị gửi lên server.
- [ ] `npm run build` và `npm run lint` đạt 0 lỗi.

---

### Issue #12: `[GĐ1][Customer] Ghi đợt gọi món vào Firestore (Transaction), Gọi thêm đợt & Chặn hết món`
- **Assignee:** Trần Nhật Tân
- **Labels:** `phase-1`, `priority: high`, `customer`, `firebase`
- **Branch:** `feat/customer-direct-order` (tách từ `dev`)
- **Phụ thuộc:** Issue #2, #11
- **Liên kết SRS / Master Plan:** Mục 7 | `FR-06.2`, `FR-06.3`, `FR-06.4`, `BR-01`, `BR-02`

**Mô tả công việc:**
Cài đặt hàm `createOrderBatch(sessionId, items)` ghi đợt gọi món thật lên Firestore bằng Transaction, đảm bảo không trùng `batchNumber` và xử lý trường hợp món vừa hết hàng.

**Checklist triển khai:**
- [ ] Cài đặt `createOrderBatch(sessionId, items)` dùng `runTransaction`:
  - Kiểm tra `session.status === 'OPEN'`.
  - Đọc lại `menu_items/{menuItemId}` để xác minh `isAvailable === true`; nếu món vừa bị báo hết → hủy transaction, báo lỗi rõ cho khách và cập nhật UI về trạng thái Hết hàng (`FR-06.4`).
  - Tăng `sessions.batchCounter` lên `+1` để lấy `batchNumber` không trùng ngay cả khi 2 người gửi cùng lúc.
  - Xác định `status` khởi tạo của từng item theo `BR-01`: nếu `isFirstOrderConfirmed === false` → `PENDING`, ngược lại → `CONFIRMED`.
  - Tạo document `orders/{orderId}` đầy đủ trường (`sessionId`, `tableId`, `tableName`, `batchNumber`, `createdByUid`, `items[]` có `itemKey` UUID, `activeStatuses`, `createdAt`, `updatedAt`).
  - Cập nhật `sessions.lastActivityAt` và cộng dồn `subtotal` / `totalAmount`.
- [ ] Hỗ trợ khách gọi thêm nhiều đợt liên tiếp (`batchNumber = 1, 2, 3...`) trong cùng phiên bàn.

**Phạm vi file được sửa:**
`src/api/orderService.js`, `src/pages/customer/OrderMenuPage.jsx`, `src/store/sessionStore.js`

**Tiêu chí hoàn thành (DoD):**
- [ ] Gửi đơn sau 5s tạo đúng document trên Firestore `orders`, `batchNumber` tăng tuần tự không trùng.
- [ ] Đợt đầu tiên có `items[].status = 'PENDING'`; sau khi `isFirstOrderConfirmed = true`, đợt tiếp theo vào thẳng `CONFIRMED`.
- [ ] Nếu Admin/Bếp tắt `isAvailable = false` trước khi hết 5s, đơn bị chặn và báo lỗi rõ.
- [ ] `npm run build` và `npm run lint` đạt 0 lỗi.

