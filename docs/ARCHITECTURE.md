# Tài liệu Thiết kế Kiến trúc Hệ thống (System Architecture Design Document)
# Hệ Thống Ứng Dụng Web Đặt Món Ăn Tại Bàn Qua Mã QR (`UDW`)

| Thông tin tài liệu | Chi tiết |
| :--- | :--- |
| **Tên hệ thống** | Hệ thống Gọi món qua mã QR tại bàn cho Quán Cà phê / Nhà hàng (`UDW`) |
| **Tài liệu gốc đối chiếu** | `docs/SRS.md` (v1.0 — Bản đặc tả chính thức theo Master Plan 2026) |
| **Phiên bản kiến trúc** | `1.0` (Production-Grade Baseline Architecture) |
| **Ngày ban hành** | `2026-12-16` |
| **Phạm vi tài liệu** | Thiết kế kiến trúc tổng thể, phân tầng mã nguồn, lược đồ vật lý Firestore, chỉ mục tổng hợp, bảo mật 2 lớp, đồng bộ real-time, xử lý đồng thời, tích hợp ngoài và ma trận truy vết toàn diện. |

> **Quy ước tài liệu:** Toàn bộ đoạn mã đặc tả (Firestore Security Rules v2, Composite Indexes JSON, hợp đồng Serverless Function và cấu trúc service) trong tài liệu này là **đặc tả tham chiếu kiến trúc** phục vụ triển khai, không tạo trực tiếp tệp cấu hình thực thi trong phạm vi bàn giao tài liệu.

---

## 1. Tổng quan & Ranh giới Công nghệ

### 1.1. Bối cảnh hệ thống & Phong cách kiến trúc
Hệ thống `UDW` được thiết kế theo mô hình **Serverless Real-time Single Page Application + Backend-as-a-Service (SPA + BaaS)**:
- **Phía Client (SPA):** Ứng dụng web React chạy hoàn toàn trên trình duyệt (Mobile trình duyệt khách hàng và Tablet/Desktop cho nhân sự vận hành), giao tiếp trực tiếp với **Cloud Firestore** và **Firebase Authentication** qua kết nối TLS.
- **Đồng bộ thời gian thực:** Thay thế mô hình polling HTTP truyền thống bằng kênh lắng nghe thay đổi trạng thái **Firestore `onSnapshot`** (độ trễ `< 1 giây`), kết hợp bộ đệm cục bộ (`persistentLocalCache`) để chịu lỗi mất mạng tạm thời và bộ chuyển đổi `BroadcastChannel` cho chế độ phát triển cục bộ không cần kết nối Internet.
- **Thành phần Compute phía Server duy nhất:** Duy nhất **1 Serverless AI Proxy** (triển khai trên Vercel Functions hoặc Netlify Functions) đóng vai trò cổng trung gian không trạng thái (stateless) để ẩn `AI_API_KEY` khi gọi mô hình ngôn ngữ lớn (LLM).

### 1.2. Ranh giới Công nghệ Bắt buộc (Technology Boundary)

| Lớp / Thành phần | Công nghệ chuẩn hóa | Phiên bản / Quy cách | Ràng buộc loại trừ |
| :--- | :--- | :--- | :--- |
| **Frontend Core** | Vite + ReactJS (JavaScript ES6+) | `vite ^8.4.0`, `react ^19.3.1` | Không sử dụng TypeScript (`.ts`/`.tsx`) theo `AGENTS.md` và `docs/MASTER_PLAN.md` |
| **UI & Styling** | Tailwind CSS v4 + Lucide React | `tailwindcss ^4.3.5`, `@tailwindcss/vite ^4.3.5`, `lucide-react ^1.89.0` | Không cài đặt UI framework nặng ngoài Tailwind |
| **Định tuyến & Trạng thái** | React Router DOM + Zustand | `react-router-dom ^7.18.7`, `zustand ^5.1.0` | Zustand chỉ đóng vai trò reactive projection của Firestore |
| **Tiện ích hiển thị** | `qrcode.react`, `recharts`, `react-hot-toast` | `^4.2.0`, `^3.11.3`, `^2.6.1` | — |
| **CSDL & Xác thực (BaaS)** | Firebase (`Cloud Firestore` + `Firebase Authentication`) | `firebase` JS SDK (Modular v11+) | **Không** dùng Firebase Cloud Functions (`functions/`), **không** dùng Realtime Database |
| **AI Proxy** | 1 Serverless Function | Vercel (`/api/ai-assistant`) hoặc Netlify (`/.netlify/functions/ai-assistant`) | **Không** dựng backend tùy chỉnh (Node/Express/NestJS/Socket.IO) |
| **Thanh toán & Xác thực** | VietQR động + Firebase Anonymous/Email Auth | Chuẩn URL `img.vietqr.io` + EMVCo fallback | **Không** tích hợp cổng thanh toán qua OTP SMS / SĐT |

**Hệ quả kiến trúc trực tiếp từ ranh giới BaaS:**
Vì hệ thống **không sử dụng Cloud Functions hay backend server tùy chỉnh**, mọi bất biến nghiệp vụ (chống giả mạo đơn giá, chống tự chuyển trạng thái `PAID`, chống đặt ảo từ xa, kiểm soát cooldown 60 giây, ràng buộc đánh giá sau thanh toán và tính toàn vẹn khi chuyển/gộp bàn) **bắt buộc phải được thực thi đồng thời** thông qua sự kết hợp chặt chẽ giữa:
1. **Firestore Security Rules v2** (kiểm tra `get()`, `exists()`, `getAfter()`, `hashing.sha256()`, `diff().affectedKeys()` và biểu thức CEL).
2. **Firestore Transactions (`runTransaction`) & Batched Writes (`writeBatch`)** bảo đảm tính nguyên tử (atomicity) khi cập nhật chéo nhiều collection.
3. **Luồng phân quyền thực thi theo vai trò (`guest`, `staff`, `kitchen`, `cashier`, `admin`)** tại client.

### 1.3. Phân tích Khoảng trống Hiện trạng (Baseline Gap Analysis)
Đối chiếu mã nguồn khởi tạo (`src/`), `package.json` và các tài liệu nháp (`docs/API.md`, `docs/BUSINESS_RULES.md`, `docs/DATA_CONTRACT.md`, `docs/CURRENT_STATUS.md`, `docs/MASTER_PLAN.md`) với đặc tả chính thức **`docs/SRS.md` v1.0** cho thấy các khoảng trống kiến trúc cần bắc cầu:

| Miền kiến trúc | Hiện trạng Starter (`src/` & tài liệu nháp) | Mục tiêu chính thức (`docs/SRS.md` v1.0) | Giải pháp kiến trúc bắc cầu |
| :--- | :--- | :--- | :--- |
| **SDK & Hạ tầng** | `package.json` chưa cài đặt `firebase`; `src/api/client.js` chỉ có `BroadcastChannel('udw_qr_order_realtime')` và `fetch` khung. | Kết nối Cloud Firestore + Firebase Auth (`onSnapshot` `< 1s`), giữ `BroadcastChannel` làm chế độ fallback cục bộ. | Thiết kế lớp `src/services/firebase.js` và `realtimeAdapter.js` tách biệt giao vận khỏi store/UI (`VITE_REALTIME_MODE=firestore \| mock`). |
| **Xác thực & Vai trò** | `mockData.js` & `authStore.js` chỉ có 3 vai trò (`admin`, `staff`, `kitchen`), mật khẩu plaintext trong JS, lưu `localStorage`. | 5 vai trò (`guest` qua Anonymous Auth; `staff`, `kitchen`, `cashier`, `admin` qua Email/Password + `users/{uid}` có cờ `isActive`). | Tách riêng `cashier` và `guest`; bổ sung Firebase Auth bootstrap (`onAuthStateChanged`), giám sát `isActive` real-time và Secondary Firebase App cho luồng Admin tạo nhân viên. |
| **Định tuyến & Bảo vệ** | `AppRoutes.jsx` có `/` redirect `/order/1` (không token), `/staff` gộp POS, chưa có `/cashier`, `/admin/settings`, `/admin/users`, `/admin/promotions`. `ProtectedRoute.jsx` chưa kiểm tra `authLoading` và `isActive`. | 12 tuyến đường chuẩn cho 5 vai trò; `/order/:tableId?token=...` bắt buộc xác thực `qrToken`; `ProtectedRoute` chặn chéo vai trò và thu hồi phiên ngay khi `isActive === false`. | Chuẩn hóa bảng định tuyến 5 vai trò, luồng guard bất đồng bộ `initializing -> anonymous \| staff \| unauthenticated` và trang lỗi QR không hợp lệ. |
| **Luồng gọi món** | `sessionStore.js` và `OrderMenuPage.jsx` dùng giỏ hàng `cart[]` trong RAM (mất khi F5), chưa có modal tùy chỉnh món, chưa có `sessions`, `roundNumber` hay Undo 5s. | Gọi món trực tiếp kèm **Undo 5 giây** (`BR-04`), Dish Customization Modal (size/đường/đá/topping/note), nhiều đợt `roundNumber` chung `sessions` (`BR-01`), sống sót qua reload. | Thay thế `cart[]` bằng `pendingUndoBuffer` lưu `sessionStorage` + Transaction tăng `currentRound` và ghi đơn chunked tối đa 5 items/doc. |
| **Chuẩn hóa Enum** | `ORDER_STATUS` viết thường (`pending`, `preparing`, `ready`, `served`, `paid`, `cancelled`), thiếu `CONFIRMED`. `TABLE_STATUS` dùng `available`, `occupied`, `reserved`. | `orders.status`: `PENDING \| CONFIRMED \| PREPARING \| READY \| SERVED \| PAID \| CANCELLED`. `tables.status`: `empty \| serving \| calling_staff \| request_payment`. | Áp đặt enum chuẩn của `docs/SRS.md` trên toàn bộ schema, Security Rules, composite index và giao diện. |
| **Phân hệ vận hành** | `KitchenKDSPage.jsx` cho phép bếp bấm `READY -> SERVED` (sai quyền); `TableMapPOSPage.jsx` gộp Staff & POS; `AdminDashboardPage.jsx` dùng dữ liệu tĩnh; `QRTableManagerPage.jsx` tạo URL không có `?token=`. | Tách bạch Staff (duyệt đầu phiên, gọi hỗ trợ, `READY -> SERVED`, chuyển/gộp bàn), KDS (FIFO + âm báo + hết món + Batching), Cashier (POS, voucher, Split Bill, VietQR, in bill, đóng phiên + xoay vòng `qrToken`), Admin (CRUD đầy đủ + thống kê thật). | Thu hồi quyền `READY -> SERVED` khỏi `/kitchen` sang `/staff/tables`; thiết kế các module dịch vụ riêng cho từng phân hệ và thuật toán Transaction đồng bộ đa thiết bị. |
| **Phạm vi tài liệu** | `MASTER_PLAN.md` (14 mục) có hạng mục Khách hàng thân thiết & giao hàng; các file `API.md`, `DATA_CONTRACT.md`, `BUSINESS_RULES.md`, `CURRENT_STATUS.md` mang nhãn nháp. | `docs/SRS.md` v1.0 là nguồn chuẩn duy nhất gồm **19 hạng mục**, loại bỏ OTP, giỏ hàng truyền thống, tích điểm loyalty và backend tùy chỉnh. | Toàn bộ kiến trúc bám sát 100% `docs/SRS.md` v1.0 và chuẩn hóa đối chiếu 19/19 hạng mục. |

---

## 2. Kiến trúc Phân tầng Frontend & Dịch vụ (`src/`)

Kiến trúc mã nguồn phía Frontend tuân thủ nghiêm ngặt ranh giới phân hệ trong `AGENTS.md` (`src/pages/customer/`, `src/pages/staff/`, `src/pages/kitchen/`, `src/pages/cashier/`, `src/pages/admin/`, `src/pages/auth/`), tổ chức thành **4 tầng logic** có chiều phụ thuộc một chiều từ trên xuống dưới.

### 2.1. Sơ đồ kiến trúc phân tầng

```mermaid
flowchart TB
    subgraph L1["Tầng 1: Presentation Layer (src/pages/* & src/components/*)"]
        direction LR
        CUST["customer/\nOrderMenuPage, OrderStatusPage\n(Mobile-first 360-430px)"]
        STAFF["staff/\nStaffTableMapPage"]
        KDS["kitchen/\nKitchenKDSPage"]
        CASH["cashier/\nCashierPOSPage"]
        ADMIN["admin/\nDashboard, Menu, Tables,\nSettings, Users, Promotions"]
        AUTH["auth/\nLoginPage"]
    end

    subgraph L2["Tầng 2: Routing & Guard Layer (src/routes/*)"]
        ROUTES["AppRoutes.jsx\n(12 routes + fallback)"]
        GUARD["ProtectedRoute.jsx\n(Auth state, role matrix, isActive check)"]
    end

    subgraph L3["Tầng 3: Reactive State Layer (src/store/*)"]
        ASTORE["authStore"]
        CSTORE["customerSessionStore"]
        MSTORE["menuStore"]
        TSTORE["tableStore"]
        KSTORE["kdsStore"]
        PSTORE["cashierStore"]
        ADSTORE["adminStore"]
    end

    subgraph L4["Tầng 4: Service, Repository & Adapter Layer (src/services/*)"]
        REPO["Domain Repositories\nauthService, tableService, sessionService,\norderService, menuService, promotionService,\nreviewService, storeConfigService"]
        INTEG["Integration Services\naiService (Proxy + Fallback)\nvietqrService (URL + EMVCo Fallback)"]
        ADAPT["realtimeAdapter\n(Firestore onSnapshot vs BroadcastChannel)"]
        FB["firebase.js\nPrimary App + persistentLocalCache\n+ Secondary App ('admin-worker')"]
    end

    L1 --> L2
    L1 --> L3
    L2 --> L3
    L3 --> L4
    REPO --> ADAPT
    REPO --> FB
    INTEG --> FB
```

### 2.2. Trách nhiệm từng tầng và ánh xạ cấu trúc thư mục

1. **Tầng 1 — Presentation Layer (`src/pages/*`, `src/components/*`):**
   - Mỗi nhóm tính năng chỉ chỉnh sửa trong thư mục phân hệ được phân công theo `AGENTS.md`:
     - `src/pages/customer/`: `OrderMenuPage.jsx`, `OrderStatusPage.jsx`, kèm các component cục bộ (DishCustomizationModal, UndoBanner, AiAssistantDrawer, PostPaymentReviewModal).
     - `src/pages/staff/`: `StaffTableMapPage.jsx` (sơ đồ bàn 4 trạng thái, modal duyệt đơn đầu phiên, modal chuyển/gộp bàn, hàng đợi món `READY`).
     - `src/pages/kitchen/`: `KitchenKDSPage.jsx` (hàng đợi FIFO, nút mở khóa âm báo autoplay, thẻ món `CONFIRMED`/`PREPARING`, công tắc `isAvailable`, bảng tổng hợp Gom mẻ Batching).
     - `src/pages/cashier/`: `CashierPOSPage.jsx` (danh sách bàn cần thanh toán, bộ áp dụng Voucher/Combo, Split Bill, VietQR modal, mẫu in hóa đơn `@media print`, nút Đóng phiên).
     - `src/pages/admin/`: `AdminDashboardPage.jsx`, `MenuManagerPage.jsx`, `QRTableManagerPage.jsx`, `StoreSettingsPage.jsx`, `UserManagerPage.jsx`, `PromotionManagerPage.jsx`.
     - `src/pages/auth/`: `LoginPage.jsx`.
   - Giao diện không gọi trực tiếp Firestore SDK (`getDoc`, `onSnapshot`, `runTransaction`) mà chỉ tương tác qua Zustand actions hoặc service methods.

2. **Tầng 2 — Routing & Auth Guard Layer (`src/routes/AppRoutes.jsx`, `src/routes/ProtectedRoute.jsx`):**
   - Định nghĩa toàn bộ 12 tuyến đường chuẩn theo `docs/SRS.md` mục 2.2.
   - `ProtectedRoute` quản lý máy trạng thái khởi tạo xác thực (`initializing -> anonymous | staff | unauthenticated`) để tránh chuyển hướng sai (redirect flicker) trước khi `onAuthStateChanged` và document `users/{uid}` hoàn tất tải.

3. **Tầng 3 — Reactive State Layer (`src/store/*`):**
   - Các store Zustand được tách theo miền nghiệp vụ để cô lập phạm vi re-render:
     - `authStore`: giữ `firebaseUser`, `profile` (`users/{uid}`), `authStatus` (`initializing | authenticated | anonymous | deactivated`), `unsubscribeProfile`.
     - `customerSessionStore`: giữ `table`, `session`, `orders`, `pendingUndoBuffer`, `qrValidationState` (`valid | invalid | expired | loading`), `serviceCooldownUntil`, `syncMetadata` (`fromCache`, `hasPendingWrites`).
     - `menuStore`: giữ `items[]`, `categories[]`, bộ lọc tìm kiếm phía client (search, `isBestSeller`, `isNew`, `priceRange`, `isCombo`) cho phản hồi tức thì (`NFR-02`).
     - `tableStore`: dùng chung cho Staff/Cashier/Admin giữ `tables[]` theo khu vực và danh sách `activeSessions[]`.
     - `kdsStore`: giữ `activeTickets[]` (`CONFIRMED`, `PREPARING`), trạng thái mở khóa âm thanh (`soundEnabled`), dữ liệu gom mẻ tính bằng hàm thuần (`computeBatchSummary`).
     - `cashierStore`: giữ `selectedSession`, `sessionOrders[]`, `activePromotions[]`, trạng thái `splitPlan`, `billSnapshot` (cho in ấn).
     - `adminStore`: giữ `users[]`, `storeConfig`, `promotions[]`, dữ liệu báo cáo Recharts tổng hợp từ truy vấn giới hạn ngày (`startDate`–`endDate`).

4. **Tầng 4 — Service, Repository & Adapter Layer (`src/services/*`):**
   - `firebase.js`:
     - Khởi tạo Primary Firebase App với `initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) })`.
     - Cung cấp hàm `createSecondaryWorkerApp()` khởi tạo một Firebase App thứ cấp tên `'admin-worker'` dùng riêng cho thao tác `FR-ADMIN-01` (tạo tài khoản nhân viên mới mà không làm mất phiên đăng nhập của Admin hiện tại).
   - **Domain Repositories:** `authService.js`, `tableService.js`, `sessionService.js`, `orderService.js`, `menuService.js`, `promotionService.js`, `reviewService.js`, `storeConfigService.js`. Toàn bộ logic `runTransaction`, `writeBatch`, chunking >6 items trong `orders`, chunking >450 docs khi chuyển/gộp bàn và băm SHA-256 `qrToken` nằm tại tầng này.
   - **Integration Services:** `aiService.js` (gọi Serverless AI Proxy kèm timeout `8s` và Rule-Based Fallback), `vietqrService.js` (tạo URL `img.vietqr.io` và EMVCo QR fallback).
   - **`realtimeAdapter.js`:** Trừu tượng hóa nguồn dữ liệu theo `import.meta.env.VITE_REALTIME_MODE` (`'firestore'` mặc định hoặc `'mock'` dùng `BroadcastChannel('udw_qr_order_realtime')` để phát triển cục bộ).

### 2.3. Chiến lược Responsive Đa thiết bị (`NFR-07`)

| Tiêu chí | Phân hệ Khách hàng (`360px–430px`) | Phân hệ Nội bộ (`>= 768px` Tablet / `>= 1024px` Desktop) |
| :--- | :--- | :--- |
| **Bố cục tổng thể** | Single-column (`max-w-md mx-auto`), thanh tìm kiếm/danh mục dính trên (`sticky top-0`), vùng thao tác chính nằm trong tầm ngón tay cái (thumb zone). | Multi-column CSS Grid (`lg:grid-cols-3` cho KDS, Split View 2 cột `5:7` cho Thu ngân POS, Grid 4–6 cột theo khu vực cho Table Map). |
| **Tương tác & Điều khiển** | Bottom Sheet cho Dish Customization Modal, Trợ lý AI và Đánh giá món; thanh Undo 5s cố định đáy màn hình (`bottom-4 inset-x-4`). | Nút bấm kích thước cảm ứng lớn (`min-h-[44px] min-w-[44px]`), thao tác 1 chạm chuyển trạng thái trên KDS và Table Map, hỗ trợ bàn phím trên POS/Admin. |
| **Điều hướng** | Thanh điều hướng tối giản: tên bàn, nút gọi hỗ trợ/thanh toán nhanh, liên kết `/order/:tableId/status`. | Sidebar hoặc Header điều hướng cố định theo vai trò kèm chỉ báo kết nối real-time và tên nhân sự đang đăng nhập. |

---

## 3. Kiến trúc Dữ liệu Vật lý (`6 + 2` Collections) & Chỉ mục Tổng hợp

Mô hình dữ liệu logic của `docs/SRS.md` được hiện thực hóa thành **8 collection cấp cao nhất** (`6` collection cốt lõi + `2` collection mở rộng giai đoạn 3) cùng **1 subcollection cách ly bí mật** (`tables/{tableId}/secrets/qr`) nhằm giữ nguyên số lượng collection cấp cao là `6 + 2` trong khi cô lập hoàn toàn `qrToken` gốc khỏi quyền đọc của khách hàng.

### 3.1. Đặc tả Chi tiết Lược đồ Vật lý (Physical Firestore Schemas)

#### 1. `tables/{tableId}` và Subcollection `tables/{tableId}/secrets/qr`
- **ID tài liệu (`tables/{tableId}`):** Chuỗi định danh bàn ổn định (ví dụ `'table-01'`, `'1'`).
- **Lý do phi chuẩn hóa (Denormalization):** Lưu `qrTokenHash` (chuỗi SHA-256 Hex viết thường 64 ký tự của `qrToken`) trực tiếp trên `tables/{tableId}` để khách hàng có thể kiểm tra tính hợp lệ của QR bằng 1 lần `get(tables/{tableId})` mà không lộ `qrToken` gốc; đồng thời lưu `lastServiceCallAt` để Security Rules kiểm soát cooldown 60 giây (`BR-06`) ở cấp CSDL.

| Trường (`tables/{tableId}`) | Kiểu dữ liệu | Bắt buộc / Nullability | Mặc định | Ràng buộc & Ý nghĩa |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `string` | Bắt buộc | `tableId` | Khớp ID document |
| `name` | `string` | Bắt buộc | — | Tên hiển thị (ví dụ `"Bàn 01"`), độ dài `1..50` |
| `area` | `string` | Bắt buộc | — | Khu vực (ví dụ `"Tầng 1"`, `"Ban công"`) |
| `capacity` | `number` (int) | Bắt buộc | `4` | Sức chứa `>= 1` |
| `status` | `string` (enum) | Bắt buộc | `'empty'` | `'empty' \| 'serving' \| 'calling_staff' \| 'request_payment'` |
| `currentSessionId` | `string \| null` | Nullable | `null` | ID của phiên đang mở; bắt buộc `null` khi `status === 'empty'` |
| `qrTokenHash` | `string` | Bắt buộc | — | Chuỗi Hex viết thường 64 ký tự `[0-9a-f]{64}` của `SHA-256(qrToken)` (khớp tuyệt đối giữa Web Crypto API và `hashing.sha256().toHexString().lower()` trên Rules, tránh lệch Base64/Base64URL và padding `=`); **không lưu plaintext `qrToken` tại đây** |
| `lastServiceCallAt` | `Timestamp \| null` | Nullable | `null` | Thời điểm bấm Gọi nhân viên / Yêu cầu thanh toán gần nhất (`BR-06`) |
| `lastServiceCallType` | `string \| null` | Nullable | `null` | `'calling_staff' \| 'request_payment' \| null` |
| `updatedAt` | `Timestamp` | Bắt buộc | `serverTimestamp()` | Thời điểm cập nhật cuối |

- **Subcollection bảo mật `tables/{tableId}/secrets/qr`:**
  - Chỉ chứa duy nhất 1 document ID cố định `'qr'`.
  - Quyền đọc/ghi chỉ cấp cho `admin`, `staff`, `cashier`; **tuyệt đối chặn `guest` và `kitchen`**.

| Trường (`tables/{tableId}/secrets/qr`) | Kiểu dữ liệu | Bắt buộc | Ràng buộc & Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `qrToken` | `string` | Bắt buộc | Chuỗi ngẫu nhiên an toàn URL (tối thiểu 16 ký tự crypto-random, ví dụ 24 ký tự Base64URL) dùng để in lên mã QR `/order/:tableId?token=...` và làm cơ sở tạo `redirectInfo` khi chuyển/gộp bàn |
| `rotatedAt` | `Timestamp` | Bắt buộc | Thời điểm sinh hoặc xoay vòng token gần nhất (`BR-08`) |

#### 2. `sessions/{sessionId}`
- **ID tài liệu:** Auto-ID Firestore hoặc UUIDv4 sinh phía client (`doc(collection(db, 'sessions'))`).
- **Lý do phi chuẩn hóa:** Lưu `tableName`, `currentRound`, `guestUids`, `redirectInfo` và các trường tổng kết thanh toán trên cùng một document giúp màn hình POS/Staff hiển thị tức thì và Security Rules kiểm soát quyền thành viên phiên chỉ với 1 lần `get()`.

| Trường | Kiểu dữ liệu | Nullability | Mặc định | Ràng buộc & Ý nghĩa |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `string` | Bắt buộc | `sessionId` | Khớp ID document |
| `tableId` | `string` | Bắt buộc | — | Tham chiếu `tables/{tableId}` |
| `tableName` | `string` | Bắt buộc | — | Denormalized từ `tables.name` |
| `status` | `string` (enum) | Bắt buộc | `'active'` | `'active' \| 'closed'` |
| `isVerified` | `boolean` | Bắt buộc | `false` | Cờ xác thực đơn đầu phiên (`BR-02`). Chỉ `staff`/`admin` được chuyển sang `true` |
| `currentRound` | `number` (int) | Bắt buộc | `0` | Bộ đếm nguyên tử số đợt gọi món (`>= 0`). Mỗi lần gửi đơn tăng `+1` trong Transaction |
| `startedAt` | `Timestamp` | Bắt buộc | `serverTimestamp()` | Thời điểm mở phiên |
| `closedAt` | `Timestamp \| null` | Nullable | `null` | Thời điểm đóng phiên (khi thanh toán, gộp bàn hoặc hủy đơn ảo đầu phiên) |
| `subtotal` | `number` (int) | Bắt buộc | `0` | Tổng tiền trước giảm giá (VND `>= 0`), do Thu ngân chốt |
| `discount` | `number` (int) | Bắt buộc | `0` | Tiền giảm giá (VND `>= 0`), do Thu ngân chốt |
| `totalAmount` | `number` (int) | Bắt buộc | `0` | Tổng phải trả `max(0, subtotal - discount)` (VND `>= 0`), do Thu ngân chốt |
| `voucherCode` | `string \| null` | Nullable | `null` | Mã khuyến mãi đã áp dụng |
| `appliedPromoId` | `string \| null` | Nullable | `null` | ID document trong `promotions` |
| `paymentMethod` | `string \| null` | Nullable | `null` | `'cash' \| 'vietqr' \| 'split' \| null`. Bắt buộc khác `null` khi đóng phiên thanh toán thật |
| `cashReceived` | `number \| null` | Nullable | `null` | Tiền mặt khách đưa (VND) |
| `changeAmount` | `number \| null` | Nullable | `null` | Tiền thối lại (VND) |
| `splitPayments` | `Array<SplitPayment>` | Tùy chọn / `[]` | `[]` | Mảng các phần tách bill: `{ splitId, mode: 'equal'\|'item', label, amount, method: 'cash'\|'vietqr', paidAt, itemRefs: string[] }` |
| `guestUids` | `Array<string>` | Bắt buộc | `[uid]` | Danh sách Firebase Anonymous UIDs đã tham gia phiên (`BR-01`) |
| `joinProof` | `Object \| null` | Nullable | `null` | `{ uid: string, token: string } \| null`. Bằng chứng xác thực khi thiết bị mới tham gia phiên đang mở; khởi tạo `null` lúc tạo phiên |
| `mergedIntoSessionId` | `string \| null` | Nullable | `null` | Nếu phiên bị gộp vào phiên khác, chứa `sessionA.id`; dùng để chặn kích hoạt đánh giá sau thanh toán ở phiên nguồn |
| `pendingMerge` | `Object \| null` | Nullable | `null` | `{ targetSessionId, targetTableId, targetTableName, roundOffset, mergedVerified } \| null`. Chỉ đặt khi gộp bàn vượt `> 400` đơn (Two-Phase Idempotent Resume) để khóa nhận đơn mới trên phiên nguồn và cho phép tiếp tục chuyển đơn nếu gián đoạn giữa chừng |
| `redirectInfo` | `Object \| null` | Nullable | `null` | `{ targetTableId: string, targetToken: string } \| null`. Chỉ ghi khi chuyển/gộp bàn để các thiết bị đang mở phiên cũ tự chuyển hướng an toàn mà không lộ `secrets/qr` của bàn khác; xóa về `null` khi đóng phiên thanh toán |
| `qrToken` | `string` | Bắt buộc | — | Bằng chứng token QR lúc khởi tạo phiên, đối chiếu SHA-256 với `tables/{tableId}.qrTokenHash` (chỉ kiểm tra ở thao tác `create`) |
| `updatedAt` | `Timestamp` | Bắt buộc | `serverTimestamp()` | Thời điểm cập nhật cuối |

#### 3. `orders/{orderId}`
- **ID tài liệu:** Auto-ID Firestore.
- **Ràng buộc giới hạn Firestore Rules (`<= 10` `get()`/doc & `<= 20` reads/transaction):**
  - Mảng `items` trong mỗi document `orders` bị giới hạn cứng từ **`1` đến `5` phần tử**: mỗi lần kiểm tra `orders` create trong Security Rules cần `1` `get(tables)` + `1` `get(sessions)` + `1` `getAfter(sessions)` + tối đa `5` `get(menu_items)` = **`8/10` lượt `get()/getAfter()` tối đa cho 1 document** (giữ biên an toàn 2 lượt đọc phòng trường hợp engine phát sinh kiểm tra tồn tại bổ sung; bắt buộc xác minh trên Firestore Emulator).
  - Đồng thời, Firestore giới hạn tối đa **`20` lượt đọc (`get()/exists()/getAfter()`) trên toàn bộ một `runTransaction` nhiều tài liệu**. Do đó, một `runTransaction` gọi món chỉ được phép ghi tối đa **`2` document `orders` (`<= 10` món khác nhau)** cùng lúc với cập nhật `sessions.currentRound` (`1 table + 1 session get + 1 session getAfter + 10 menu_items = 13 <= 20` lượt đọc phân biệt). Nếu khách đặt `> 10` món khác nhau trong một lần, client tự động chia thành các transaction tuần tự nối tiếp (mỗi transaction tối đa `2` `orders` docs).

| Trường | Kiểu dữ liệu | Nullability | Mặc định | Ràng buộc & Ý nghĩa |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `string` | Bắt buộc | `orderId` | Khớp ID document |
| `sessionId` | `string` | Bắt buộc | — | Tham chiếu `sessions/{sessionId}` |
| `tableId` | `string` | Bắt buộc | — | Tham chiếu `tables/{tableId}` |
| `tableName` | `string` | Bắt buộc | — | Denormalized từ `tables.name` cho màn hình KDS |
| `roundNumber` | `number` (int) | Bắt buộc | `1` | Số thứ tự đợt gọi (`>= 1`) |
| `status` | `string` (enum) | Bắt buộc | `'PENDING'` | `'PENDING' \| 'CONFIRMED' \| 'PREPARING' \| 'READY' \| 'SERVED' \| 'PAID' \| 'CANCELLED'` |
| `items` | `Array<OrderItem>` | Bắt buộc | — | Mảng `1..5` phần tử; cấu trúc `OrderItem` bên dưới |
| `orderTotal` | `number` (int) | Bắt buộc | — | Tổng tiền VND của document đơn (`sum(items[i].lineTotal)`), xác thực chính xác trong Rules |
| `createdByUid` | `string` | Bắt buộc | `auth.uid` | UID của người tạo đơn (`FR-AUTH-03`) |
| `qrToken` | `string` | Bắt buộc | — | Token QR đối chiếu SHA-256 với `tables/{tableId}.qrTokenHash` tại thời điểm ghi |
| `cancelReason` | `string \| null` | Nullable | `null` | Lý do hủy (`'guest_cancelled'`, `'staff_rejected_spam'`, v.v.) |
| `createdAt` | `Timestamp` | Bắt buộc | `serverTimestamp()` | Mốc thời gian chuẩn cho thứ tự FIFO KDS và báo cáo doanh thu |
| `updatedAt` | `Timestamp` | Bắt buộc | `serverTimestamp()` | Thời điểm cập nhật cuối |

- **Cấu trúc `OrderItem` (snapshot bất biến giá/tên món tại thời điểm đặt — phục vụ `BR-05`):**

| Trường trong `OrderItem` | Kiểu dữ liệu | Ràng buộc |
| :--- | :--- | :--- |
| `itemId` | `string` | ID document trong `menu_items` |
| `name` | `string` | Tên món snapshot |
| `size` | `string \| null` | `'S' \| 'M' \| 'L' \| null` |
| `sugar` | `string \| null` | Mức đường (ví dụ `'100%'`, `'70%'`, `'50%'`, `'0%'`) |
| `ice` | `string \| null` | Mức đá (ví dụ `'Bình thường'`, `'Ít đá'`, `'Không đá'`) |
| `toppings` | `Array<{ name: string, price: number }>` | Danh sách topping đã chọn (`price >= 0`) |
| `note` | `string` | Ghi chú cho bếp (tối đa 200 ký tự, mặc định `""`) |
| `unitPrice` | `number` (int) | Đơn giá sau size + topping (`>= menu_items.basePrice`) |
| `quantity` | `number` (int) | Số lượng `1..50` |
| `lineTotal` | `number` (int) | `unitPrice * quantity` |
| `isCombo` | `boolean` | Cờ phân biệt món lẻ / combo ưu đãi |

#### 4. `menu_items/{itemId}`
- **ID tài liệu:** Auto-ID Firestore hoặc mã món chuẩn hóa (ví dụ `'m1'`).

| Trường | Kiểu dữ liệu | Nullability | Mặc định | Ràng buộc & Ý nghĩa |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `string` | Bắt buộc | `itemId` | Khớp ID document |
| `name` | `string` | Bắt buộc | — | Tên món (`1..100` ký tự) |
| `category` | `string` | Bắt buộc | — | Mã danh mục (`'coffee'`, `'tea'`, `'food'`, `'dessert'`, `'combo'`, ...) |
| `basePrice` | `number` (int) | Bắt buộc | — | Giá gốc VND (`>= 0`) |
| `sizes` | `Array<{ name: string, priceDelta: number }>` | Bắt buộc | `[]` | Tùy chọn kích cỡ (tối đa `4` size, `priceDelta >= 0`) |
| `toppings` | `Array<{ name: string, price: number }>` | Bắt buộc | `[]` | Danh sách topping hợp lệ (`price >= 0`) |
| `imageUrl` | `string` | Bắt buộc | `""` | Đường dẫn ảnh món |
| `description` | `string` | Bắt buộc | `""` | Mô tả nguyên liệu |
| `isAvailable` | `boolean` | Bắt buộc | `true` | Trạng thái còn/hết món (`BR-05`) |
| `isBestSeller` | `boolean` | Bắt buộc | `false` | Nhãn Bán chạy |
| `isNew` | `boolean` | Bắt buộc | `false` | Nhãn Món mới |
| `ratingAvg` | `number` (float) | Bắt buộc | `0` | Điểm trung bình `0..5` |
| `ratingCount` | `number` (int) | Bắt buộc | `0` | Tổng số lượt đánh giá (`>= 0`) |
| `ratingSum` | `number` (int) | Bắt buộc | `0` | Tổng điểm tích lũy (`>= 0`), cặp đôi với `ratingCount` để xác thực `ratingAvg` trong Rules |
| `lastReviewId` | `string \| null` | Nullable | `null` | ID document đánh giá vừa ghi (`${sessionId}_${menuItemId}_${uid}`), dùng để ghép cặp giao dịch nguyên tử với collection `reviews` |
| `isCombo` | `boolean` | Bắt buộc | `false` | Phân biệt Combo ưu đãi (`FR-ADMIN-06`) |
| `comboItems` | `Array<{ itemId: string, name: string, quantity: number }>` | Bắt buộc | `[]` | Thành phần combo nếu `isCombo === true` |
| `createdAt` | `Timestamp` | Bắt buộc | `serverTimestamp()` | Thời điểm tạo |
| `updatedAt` | `Timestamp` | Bắt buộc | `serverTimestamp()` | Thời điểm cập nhật |

#### 5. `users/{uid}`
- **ID tài liệu:** Bắt buộc trùng khớp tuyệt đối với Firebase Authentication `uid`.
- **Cách ly:** `guest` không có quyền `read` hoặc `write` trên collection này (`NFR-03`).

| Trường | Kiểu dữ liệu | Nullability | Mặc định | Ràng buộc & Ý nghĩa |
| :--- | :--- | :--- | :--- | :--- |
| `uid` | `string` | Bắt buộc | `uid` | Khớp ID document & Firebase Auth UID |
| `email` | `string` | Bắt buộc | — | Email đăng nhập nội bộ |
| `displayName` | `string` | Bắt buộc | — | Tên hiển thị nhân viên |
| `role` | `string` (enum) | Bắt buộc | — | `'staff' \| 'kitchen' \| 'cashier' \| 'admin'` |
| `isActive` | `boolean` | Bắt buộc | `true` | Cờ kích hoạt / khóa tài khoản (`FR-ADMIN-01`) |
| `createdAt` | `Timestamp` | Bắt buộc | `serverTimestamp()` | Thời điểm tạo |
| `updatedAt` | `Timestamp` | Bắt buộc | `serverTimestamp()` | Thời điểm cập nhật |

#### 6. `store_config/{configId}` (Document chuẩn: `store_config/default`)
- **Cách ly bảo mật (`NFR-03`) & Lưu ý vận hành tên quán:** Chỉ các vai trò nhân sự (`staff`, `kitchen`, `cashier`, `admin`) được phép đọc; chỉ `admin` được phép ghi. **`guest` bị cấm đọc/ghi hoàn toàn** `store_config` nhằm cô lập thông tin tài khoản ngân hàng. Màn hình Khách hàng lấy tên quán từ biến môi trường build-time (`VITE_STORE_NAME`) và dùng `60` giây mặc định cho cooldown local kết hợp kiểm tra timestamp trên `tables/{tableId}` tại Security Rules.
  - **Ràng buộc vận hành:** Khi Admin cập nhật `storeName` tại `/admin/settings`, tên quán mới có hiệu lực tức thì trên POS và mẫu in hóa đơn; riêng tiêu đề trên màn hình Khách hàng chỉ cập nhật sau khi quản trị viên cập nhật biến `VITE_STORE_NAME` trên Vercel/Netlify và thực hiện build/redeploy lại (xem Mục 9.3).

| Trường | Kiểu dữ liệu | Nullability | Mặc định | Ràng buộc & Ý nghĩa |
| :--- | :--- | :--- | :--- | :--- |
| `storeName` | `string` | Bắt buộc | `"UDW Coffee & Kitchen"` | Tên hiển thị trên hóa đơn in & POS |
| `address` | `string` | Bắt buộc | `""` | Địa chỉ quán trên hóa đơn |
| `phone` | `string` | Bắt buộc | `""` | Số điện thoại quán trên hóa đơn |
| `bankBin` | `string` | Bắt buộc | `""` | Mã BIN ngân hàng 6 chữ số chuẩn Napas (ví dụ `'970436'`) |
| `bankAccountNo` | `string` | Bắt buộc | `""` | Số tài khoản nhận chuyển khoản VietQR |
| `bankAccountName` | `string` | Bắt buộc | `""` | Tên chủ tài khoản (không dấu hoặc chuẩn hiển thị ngân hàng) |
| `vietQrTemplate` | `string` (enum) | Bắt buộc | `'compact2'` | `'compact2' \| 'compact' \| 'qr_only' \| 'print'` |
| `serviceCooldownSeconds` | `number` (int) | Bắt buộc | `60` | Tham số hiển thị tham chiếu cho cấu hình quán (`BR-06` khóa cứng `>= 60s` trong Security Rules) |
| `updatedAt` | `Timestamp` | Bắt buộc | `serverTimestamp()` | Thời điểm cập nhật cuối |

#### 7. `promotions/{promoId}` *(Giai đoạn 3)*
- **ID tài liệu:** Auto-ID Firestore.

| Trường | Kiểu dữ liệu | Nullability | Mặc định | Ràng buộc & Ý nghĩa |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `string` | Bắt buộc | `promoId` | Khớp ID document |
| `code` | `string` | Bắt buộc | — | Mã voucher viết hoa, duy nhất (ví dụ `'GIAM20'`), cắt khoảng trắng |
| `title` | `string` | Bắt buộc | — | Tên chương trình khuyến mãi |
| `type` | `string` (enum) | Bắt buộc | `'percent'` | `'percent' \| 'fixed'` |
| `value` | `number` | Bắt buộc | — | Nếu `'percent'`: `1..100`; nếu `'fixed'`: VND `>= 1000` |
| `minOrderAmount` | `number` (int) | Bắt buộc | `0` | Giá trị `subtotal` tối thiểu để áp dụng (`>= 0`) |
| `validFrom` | `Timestamp` | Bắt buộc | — | Thời điểm bắt đầu hiệu lực |
| `validTo` | `Timestamp` | Bắt buộc | — | Thời điểm hết hiệu lực (`validTo > validFrom`) |
| `isActive` | `boolean` | Bắt buộc | `true` | Bật/tắt voucher tức thì |
| `usageLimit` | `number \| null` | Nullable | `null` | Giới hạn lượt sử dụng (`null` = không giới hạn) |
| `usedCount` | `number` (int) | Bắt buộc | `0` | Số lượt đã sử dụng (`>= 0`), tăng nguyên tử khi Thu ngân thanh toán |
| `createdAt` | `Timestamp` | Bắt buộc | `serverTimestamp()` | Thời điểm tạo |
| `updatedAt` | `Timestamp` | Bắt buộc | `serverTimestamp()` | Thời điểm cập nhật |

#### 8. `reviews/{reviewId}` *(Giai đoạn 3)*
- **ID tài liệu tất định (Deterministic ID):** Bắt buộc có định dạng `${sessionId}_${menuItemId}_${createdByUid}`. Cơ chế ID tất định ngăn chặn triệt để việc một thiết bị khách đánh giá trùng nhiều lần cho cùng một món trong một phiên mà không cần Cloud Functions kiểm tra trùng lặp.

| Trường | Kiểu dữ liệu | Nullability | Mặc định | Ràng buộc & Ý nghĩa |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `string` | Bắt buộc | `${sessionId}_${menuItemId}_${createdByUid}` | Khớp ID document |
| `sessionId` | `string` | Bắt buộc | — | Phiên đã thanh toán (`status == 'closed' && mergedIntoSessionId == null && paymentMethod != null`) |
| `menuItemId` | `string` | Bắt buộc | — | Món được đánh giá |
| `rating` | `number` (int) | Bắt buộc | — | Điểm nguyên `1..5` |
| `comment` | `string` | Bắt buộc | `""` | Nhận xét ngắn (`<= 500` ký tự) |
| `createdByUid` | `string` | Bắt buộc | `auth.uid` | UID khách đánh giá (`in session.guestUids`) |
| `createdAt` | `Timestamp` | Bắt buộc | `serverTimestamp()` | Thời điểm đánh giá |

### 3.2. Đặc tả Chỉ mục Tổng hợp (Firestore Composite Indexes)

Mọi truy vấn kết hợp nhiều trường lọc (`where`) và sắp xếp (`orderBy`) trong toàn hệ thống phải khớp chính xác với bảng chỉ mục tổng hợp sau (tương ứng cấu hình `firestore.indexes.json` khi triển khai):

| STT | Collection | Trường & Thứ tự Sắp xếp | Phạm vi | Mục đích truy vấn & Phân hệ sử dụng |
| :-: | :--- | :--- | :---: | :--- |
| 1 | `orders` | `sessionId ASC`, `roundNumber ASC`, `createdAt ASC` | COLLECTION | **Guest** (`/order/:tableId/status`) & **Cashier** (`/cashier`): tải toàn bộ đợt gọi món theo đúng thứ tự đợt và thời gian |
| 2 | `orders` | `status ASC`, `createdAt ASC` | COLLECTION | **KDS** (`/kitchen`): `where('status', 'in', ['CONFIRMED', 'PREPARING']).orderBy('createdAt', 'asc')` (FIFO); **Staff** (`/staff/tables`): theo dõi `PENDING` và `READY`; **Admin** (`/admin/dashboard`): thống kê đơn `PAID` hoặc `CANCELLED` theo khoảng `createdAt >= start && createdAt <= end` |
| 3 | `orders` | `tableId ASC`, `status ASC`, `createdAt ASC` | COLLECTION | **Staff** (`/staff/tables`): kiểm tra nhanh đơn đang mở của từng bàn |
| 4 | `sessions` | `tableId ASC`, `status ASC`, `startedAt DESC` | COLLECTION | **Guest / Staff / Cashier**: tìm phiên `active` hiện hành hoặc lịch sử phiên gần nhất của bàn |
| 5 | `sessions` | `status ASC`, `closedAt DESC` | COLLECTION | **Admin** (`/admin/dashboard`): truy vấn doanh thu và tỷ trọng `paymentMethod` (`cash` vs `vietqr` vs `split`) của phiên `closed` trong khoảng `closedAt >= start && closedAt <= end` (`FR-ADMIN-05`) |
| 6 | `menu_items` | `category ASC`, `isAvailable DESC`, `basePrice ASC` | COLLECTION | **Guest / Admin**: duyệt thực đơn theo danh mục, ưu tiên món còn hàng và sắp xếp giá |
| 7 | `menu_items` | `isAvailable ASC`, `isBestSeller DESC` | COLLECTION | **Guest / AI Fallback**: lọc nhanh món đang bán và nổi bật |
| 8 | `promotions` | `isActive ASC`, `code ASC` | COLLECTION | **Cashier** (`/cashier`): kiểm tra nhanh voucher hợp lệ theo mã |
| 9 | `promotions` | `isActive ASC`, `validTo ASC` | COLLECTION | **Admin / Cashier**: danh sách khuyến mãi đang hoạt động còn hạn |
| 10 | `reviews` | `menuItemId ASC`, `createdAt DESC` | COLLECTION | **Guest / Admin**: hiển thị danh sách đánh giá mới nhất của từng món |
| 11 | `tables` | `area ASC`, `name ASC` | COLLECTION | **Staff / Admin**: sắp xếp sơ đồ bàn theo khu vực và tên bàn |

---

## 4. Kiến trúc Bảo mật 2 Lớp & Phân quyền RBAC (`BR-10`, `NFR-03`)

Hệ thống thực thi mô hình phòng thủ theo chiều sâu gồm **2 lớp độc lập**: Lớp 1 tại tầng định tuyến/giao diện (`ProtectedRoute` + Auth Bootstrap) và Lớp 2 tại tầng cơ sở dữ liệu (**Firestore Security Rules v2**).

### 4.1. Lớp 1 — Ma trận Định tuyến 5 Vai trò & Quy trình Quản lý Phiên Auth (`ProtectedRoute`)

| Vai trò (`role`) | Hình thức Auth | Tuyến đường được phép | Hành vi khi truy cập trái phép |
| :--- | :--- | :--- | :--- |
| **`guest`** | Firebase Anonymous Auth (tự động) | `/order/:tableId?token=...`, `/order/:tableId/status` | Nếu vào `/staff/*`, `/kitchen`, `/cashier`, `/admin/*` -> chặn và chuyển về `/login` |
| **`staff`** | Email / Password + `users/{uid}` | `/staff/tables`, `/login` | Nếu vào `/kitchen`, `/cashier`, `/admin/*` -> chuyển về `/staff/tables` |
| **`kitchen`** | Email / Password + `users/{uid}` | `/kitchen`, `/login` | Nếu vào `/staff/tables`, `/cashier`, `/admin/*` -> chuyển về `/kitchen` |
| **`cashier`** | Email / Password + `users/{uid}` | `/cashier`, `/login` | Nếu vào `/staff/tables`, `/kitchen`, `/admin/*` -> chuyển về `/cashier` |
| **`admin`** | Email / Password + `users/{uid}` | `/admin/dashboard`, `/admin/menu`, `/admin/tables`, `/admin/settings`, `/admin/users`, `/admin/promotions`, `/staff/tables`, `/kitchen`, `/cashier`, `/login` | Toàn quyền giám sát vận hành và quản trị |

**Cơ chế Auth Bootstrap & Thu hồi quyền tức thì (`FR-AUTH-01..03`):**
1. Khi khởi động ứng dụng, `authStore` đăng ký `onAuthStateChanged(auth, ...)`:
   - Nếu `user === null`:
     - Trên tuyến `/order/:tableId*`: gọi `signInAnonymously(auth)` để cấp `uid` ẩn danh cho khách trước khi đọc `tables/{tableId}` hoặc mở `sessions`.
     - Trên tuyến nội bộ: giữ trạng thái `unauthenticated`, `ProtectedRoute` chuyển hướng về `/login`.
   - Nếu `user.isAnonymous === true`: gắn vai trò `guest` ở tầng UI; không đọc `users/{uid}`.
   - Nếu `user.isAnonymous === false`: mở `onSnapshot(doc(db, 'users', user.uid))`:
     - Nếu document không tồn tại hoặc `isActive === false` ngay lúc đăng nhập hoặc bị Admin khóa giữa chừng -> gọi ngay `signOut(auth)`, dọn dẹp listener, hiển thị thông báo tài khoản bị vô hiệu hóa và điều hướng về `/login`.
     - Trong suốt thời gian chờ đọc profile ban đầu (`authStatus === 'initializing'`), `ProtectedRoute` hiển thị màn hình chờ (loading skeleton), không thực hiện redirect sớm.

**Cơ chế Admin tạo tài khoản nhân viên không làm rớt phiên (`FR-ADMIN-01`):**
Do không có Cloud Functions (Firebase Admin SDK), việc gọi `createUserWithEmailAndPassword` trên instance Auth chính sẽ tự động đăng nhập đè vào tài khoản vừa tạo và làm mất phiên Admin. Giải pháp chuẩn hóa trong `src/services/firebase.js`:
1. Khởi tạo Secondary Firebase App: `const workerApp = initializeApp(firebaseConfig, 'admin-worker-' + Date.now());`
2. Lấy `const workerAuth = getAuth(workerApp);` và gọi `const workerCred = await createUserWithEmailAndPassword(workerAuth, email, initialPassword)` -> nhận `newUid = workerCred.user.uid`.
3. Sử dụng **Primary Firestore instance** (đang mang token của Admin) ghi `setDoc(doc(db, 'users', newUid), { uid: newUid, email, displayName, role, isActive: true, createdAt: serverTimestamp(), updatedAt: serverTimestamp() })`.
4. **Dọn dẹp tài khoản Auth mồ côi nếu ghi Firestore lỗi:** Nếu bước 3 ném lỗi (mạng/Rules), khối `catch` gọi ngay `await deleteUser(workerCred.user)` trên `workerAuth` trước khi ném tiếp lỗi để không để lại tài khoản Auth thiếu hồ sơ `users/{uid}`.
5. Gọi `await signOut(workerAuth)` và `await deleteApp(workerApp)` trong khối `finally` để giải phóng tài nguyên mà phiên Admin hiện hành không hề bị gián đoạn.

### 4.2. Lớp 2 — Đặc tả Tham chiếu Firestore Security Rules v2

> **Ghi chú:** Khối đặc tả dưới đây là tài liệu thiết kế tham chiếu cho `firestore.rules`, bảo đảm tính hợp lệ cú pháp `rules_version = '2'` và giới hạn tối đa `10` lượt `get()/exists()` mỗi lần ghi.

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // ========================
    // 1. HELPER FUNCTIONS
    // ========================
    function isSignedIn() {
      return request.auth != null;
    }

    function isAnonymousUser() {
      return isSignedIn() && request.auth.token.firebase.sign_in_provider == 'anonymous';
    }

    function hasActiveStaffProfile() {
      return isSignedIn()
        && !isAnonymousUser()
        && exists(/databases/$(database)/documents/users/$(request.auth.uid))
        && get(/databases/$(database)/documents/users/$(request.auth.uid)).data.isActive == true;
    }

    function staffRole() {
      return get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role;
    }

    function isAdmin() {
      return hasActiveStaffProfile() && staffRole() == 'admin';
    }

    function hasAnyStaffRole(roles) {
      return hasActiveStaffProfile() && staffRole() in roles;
    }

    function matchesTableQr(tableId, token) {
      return token is string
        && token.size() >= 16
        && hashing.sha256(token.toUtf8()).toHexString().lower()
           == get(/databases/$(database)/documents/tables/$(tableId)).data.qrTokenHash;
    }

    function validateToppingAt(selectedToppings, menuToppings, idx) {
      return selectedToppings.size() <= idx
        || (selectedToppings[idx] is map
            && selectedToppings[idx] in menuToppings);
    }

    function toppingPriceAt(selectedToppings, idx) {
      return selectedToppings.size() > idx ? selectedToppings[idx].price : 0;
    }

    function sumToppingPrices(selectedToppings) {
      return toppingPriceAt(selectedToppings, 0)
        + toppingPriceAt(selectedToppings, 1)
        + toppingPriceAt(selectedToppings, 2)
        + toppingPriceAt(selectedToppings, 3)
        + toppingPriceAt(selectedToppings, 4);
    }

    function sizeDeltaForName(menuSizes, sizeName) {
      return menuSizes.size() == 0
        ? 0
        : (menuSizes.size() > 0 && menuSizes[0].name == sizeName ? menuSizes[0].priceDelta
          : (menuSizes.size() > 1 && menuSizes[1].name == sizeName ? menuSizes[1].priceDelta
            : (menuSizes.size() > 2 && menuSizes[2].name == sizeName ? menuSizes[2].priceDelta
              : (menuSizes.size() > 3 && menuSizes[3].name == sizeName ? menuSizes[3].priceDelta : -1))));
    }

    function validateOrderItemWithMenu(item, menuData) {
      return item is map
        && item.itemId is string
        && item.name == menuData.name
        && item.isCombo == menuData.isCombo
        && item.note is string
        && item.note.size() <= 200
        && item.toppings is list
        && item.toppings.size() <= 5
        && validateToppingAt(item.toppings, menuData.toppings, 0)
        && validateToppingAt(item.toppings, menuData.toppings, 1)
        && validateToppingAt(item.toppings, menuData.toppings, 2)
        && validateToppingAt(item.toppings, menuData.toppings, 3)
        && validateToppingAt(item.toppings, menuData.toppings, 4)
        && (menuData.sizes.size() == 0
            ? (item.size == null || item.size is string)
            : (item.size is string && sizeDeltaForName(menuData.sizes, item.size) >= 0))
        && item.quantity is int
        && item.quantity >= 1
        && item.quantity <= 50
        && item.unitPrice is int
        && item.lineTotal is int
        && menuData.isAvailable == true
        && item.unitPrice == menuData.basePrice
           + (menuData.sizes.size() == 0 ? 0 : sizeDeltaForName(menuData.sizes, item.size))
           + sumToppingPrices(item.toppings)
        && item.lineTotal == item.unitPrice * item.quantity;
    }

    function validateOrderItemAt(items, idx) {
      return items.size() <= idx
        || (items[idx].itemId is string
            && validateOrderItemWithMenu(
                 items[idx],
                 get(/databases/$(database)/documents/menu_items/$(items[idx].itemId)).data
               ));
    }

    function itemLineTotalAt(items, idx) {
      return items.size() > idx ? items[idx].lineTotal : 0;
    }

    function sumOrderLineTotals(items) {
      return itemLineTotalAt(items, 0)
        + itemLineTotalAt(items, 1)
        + itemLineTotalAt(items, 2)
        + itemLineTotalAt(items, 3)
        + itemLineTotalAt(items, 4);
    }

    // ========================
    // 2. USERS (NFR-03, FR-ADMIN-01)
    // ========================
    match /users/{uid} {
      // Guest bị chặn đọc/ghi hoàn toàn; nhân viên đọc được hồ sơ của chính mình; Admin đọc toàn bộ
      allow get: if isAdmin() || (isSignedIn() && !isAnonymousUser() && request.auth.uid == uid);
      allow list: if isAdmin();
      allow create: if isAdmin()
        && request.resource.data.uid == uid
        && request.resource.data.role in ['staff', 'kitchen', 'cashier', 'admin']
        && request.resource.data.isActive is bool;
      // Chặn Admin tự khóa hoặc tự hạ vai trò của chính mình
      allow update: if isAdmin()
        && request.resource.data.uid == uid
        && request.resource.data.role in ['staff', 'kitchen', 'cashier', 'admin']
        && request.resource.data.isActive is bool
        && (uid != request.auth.uid || (
             request.resource.data.isActive == true
             && request.resource.data.role == resource.data.role
           ));
      allow delete: if false; // Chỉ khóa tài khoản bằng isActive = false
    }

    // ========================
    // 3. STORE CONFIG (NFR-03, FR-ADMIN-04)
    // ========================
    match /store_config/{configId} {
      // Guest bị chặn hoàn toàn; chỉ nhân sự nội bộ đang hoạt động mới được đọc
      allow read: if hasAnyStaffRole(['staff', 'kitchen', 'cashier', 'admin']);
      allow write: if isAdmin();
    }

    // ========================
    // 4. TABLES & SECRETS/QR (FR-CUST-01, BR-06, BR-08, FR-ADMIN-03)
    // ========================
    match /tables/{tableId} {
      // Guest chỉ được get 1 bàn khi quét QR, không được list quét toàn bộ bàn
      allow get: if isSignedIn();
      allow list: if hasAnyStaffRole(['staff', 'kitchen', 'cashier', 'admin']);
      allow create: if isAdmin()
        && request.resource.data.status == 'empty'
        && request.resource.data.currentSessionId == null
        && request.resource.data.capacity is int
        && request.resource.data.capacity >= 1;

      // Xóa bàn chỉ hợp lệ khi bàn trống và không có phiên
      allow delete: if isAdmin()
        && resource.data.status == 'empty'
        && resource.data.currentSessionId == null;

      allow update: if hasAnyStaffRole(['staff', 'cashier', 'admin'])
        || (
          // Trường hợp A: Khách mở phiên đầu tiên trên bàn đang trống (trong runTransaction với sessions)
          isSignedIn()
          && resource.data.status == 'empty'
          && resource.data.currentSessionId == null
          && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['status', 'currentSessionId', 'updatedAt'])
          && request.resource.data.status == 'serving'
          && request.resource.data.currentSessionId is string
          && getAfter(/databases/$(database)/documents/sessions/$(request.resource.data.currentSessionId)).data.tableId == tableId
          && request.auth.uid in getAfter(/databases/$(database)/documents/sessions/$(request.resource.data.currentSessionId)).data.guestUids
          && matchesTableQr(
               tableId,
               getAfter(/databases/$(database)/documents/sessions/$(request.resource.data.currentSessionId)).data.qrToken
             )
        )
        || (
          // Trường hợp B: Khách bấm Gọi nhân viên / Yêu cầu thanh toán với Cooldown 60s (BR-06)
          isSignedIn()
          && resource.data.status in ['serving', 'calling_staff', 'request_payment']
          && resource.data.currentSessionId is string
          && request.auth.uid in get(/databases/$(database)/documents/sessions/$(resource.data.currentSessionId)).data.guestUids
          && request.resource.data.diff(resource.data).affectedKeys()
             .hasOnly(['status', 'lastServiceCallAt', 'lastServiceCallType', 'updatedAt'])
          && request.resource.data.status in ['calling_staff', 'request_payment']
          && request.resource.data.lastServiceCallType == request.resource.data.status
          && request.resource.data.lastServiceCallAt == request.time
          && (
               resource.data.lastServiceCallAt == null
               || request.time >= resource.data.lastServiceCallAt + duration.value(60, 's')
             )
        );

      match /secrets/{secretId} {
        allow read: if secretId == 'qr'
          && hasAnyStaffRole(['admin', 'staff', 'cashier']);
        allow create: if secretId == 'qr' && isAdmin();
        // Chặn Admin xoay vòng thủ công khi bàn đang phục vụ; chỉ cho phép khi bàn về 'empty'
        allow update: if secretId == 'qr'
          && (
               hasAnyStaffRole(['staff', 'cashier'])
               || (isAdmin() && getAfter(/databases/$(database)/documents/tables/$(tableId)).data.status == 'empty')
             );
        allow delete: if secretId == 'qr'
          && isAdmin()
          && get(/databases/$(database)/documents/tables/$(tableId)).data.status == 'empty'
          && get(/databases/$(database)/documents/tables/$(tableId)).data.currentSessionId == null;
      }
    }

    // ========================
    // 5. SESSIONS (BR-01, BR-02, BR-07, BR-08)
    // ========================
    match /sessions/{sessionId} {
      // Guest chỉ đọc phiên có UID của mình để bảo vệ redirectInfo khỏi người ngoài
      allow get: if hasAnyStaffRole(['staff', 'cashier', 'admin'])
        || (isSignedIn() && request.auth.uid in resource.data.guestUids);
      allow list: if hasAnyStaffRole(['staff', 'cashier', 'admin'])
        || (isSignedIn() && request.auth.uid in resource.data.guestUids);

      allow create: if hasAnyStaffRole(['staff', 'admin'])
        || (
          isSignedIn()
          && request.resource.data.id == sessionId
          && request.resource.data.status == 'active'
          && request.resource.data.isVerified == false
          && request.resource.data.currentRound == 0
          && request.resource.data.subtotal == 0
          && request.resource.data.discount == 0
          && request.resource.data.totalAmount == 0
          && request.resource.data.voucherCode == null
          && request.resource.data.appliedPromoId == null
          && request.resource.data.paymentMethod == null
          && request.resource.data.joinProof == null
          && request.resource.data.mergedIntoSessionId == null
          && request.resource.data.pendingMerge == null
          && request.resource.data.redirectInfo == null
          && request.resource.data.guestUids == [request.auth.uid]
          && matchesTableQr(request.resource.data.tableId, request.resource.data.qrToken)
          && get(/databases/$(database)/documents/tables/$(request.resource.data.tableId)).data.status == 'empty'
          && get(/databases/$(database)/documents/tables/$(request.resource.data.tableId)).data.currentSessionId == null
          && getAfter(/databases/$(database)/documents/tables/$(request.resource.data.tableId)).data.currentSessionId == sessionId
        );

      allow update: if hasAnyStaffRole(['staff', 'cashier', 'admin'])
        || (
          // Guest tham gia phiên đang mở: bắt buộc chứng minh token mới qua joinProof và chưa có trong guestUids (BR-01)
          isSignedIn()
          && resource.data.status == 'active'
          && resource.data.pendingMerge == null
          && !(request.auth.uid in resource.data.guestUids)
          && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['guestUids', 'joinProof', 'updatedAt'])
          && request.resource.data.joinProof is map
          && request.resource.data.joinProof.keys().hasOnly(['uid', 'token'])
          && request.resource.data.joinProof.uid == request.auth.uid
          && matchesTableQr(resource.data.tableId, request.resource.data.joinProof.token)
          && request.resource.data.guestUids.hasAll(resource.data.guestUids)
          && request.resource.data.guestUids.size() == resource.data.guestUids.size() + 1
          && request.auth.uid in request.resource.data.guestUids
        )
        || (
          // Guest tăng bộ đếm roundNumber nguyên tử khi chốt đơn
          isSignedIn()
          && resource.data.status == 'active'
          && resource.data.pendingMerge == null
          && request.auth.uid in resource.data.guestUids
          && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['currentRound', 'updatedAt'])
          && request.resource.data.currentRound == resource.data.currentRound + 1
        );

      allow delete: if false;
    }

    // ========================
    // 6. ORDERS (BR-02, BR-03, BR-05, NFR-03)
    // ========================
    match /orders/{orderId} {
      allow get, list: if hasAnyStaffRole(['staff', 'kitchen', 'cashier', 'admin'])
        || (isSignedIn()
            && exists(/databases/$(database)/documents/sessions/$(resource.data.sessionId))
            && request.auth.uid in get(/databases/$(database)/documents/sessions/$(resource.data.sessionId)).data.guestUids);

      // Tạo đơn: tối đa 8/10 lượt đọc (tables:1 + sessions get:1 + sessions getAfter:1 + tối đa 5 menu_items)
      allow create: if isSignedIn()
        && request.resource.data.createdByUid == request.auth.uid
        && request.resource.data.items is list
        && request.resource.data.items.size() >= 1
        && request.resource.data.items.size() <= 5
        && request.resource.data.roundNumber is int
        && request.resource.data.roundNumber >= 1
        && request.resource.data.roundNumber == getAfter(/databases/$(database)/documents/sessions/$(request.resource.data.sessionId)).data.currentRound
        && getAfter(/databases/$(database)/documents/sessions/$(request.resource.data.sessionId)).data.currentRound == get(/databases/$(database)/documents/sessions/$(request.resource.data.sessionId)).data.currentRound + 1
        && request.resource.data.orderTotal is int
        && request.resource.data.orderTotal == sumOrderLineTotals(request.resource.data.items)
        && request.resource.data.cancelReason == null
        && request.resource.data.createdAt == request.time
        && request.resource.data.updatedAt == request.time
        && matchesTableQr(request.resource.data.tableId, request.resource.data.qrToken)
        && get(/databases/$(database)/documents/tables/$(request.resource.data.tableId)).data.currentSessionId == request.resource.data.sessionId
        && request.resource.data.tableName == get(/databases/$(database)/documents/tables/$(request.resource.data.tableId)).data.name
        && get(/databases/$(database)/documents/sessions/$(request.resource.data.sessionId)).data.status == 'active'
        && get(/databases/$(database)/documents/sessions/$(request.resource.data.sessionId)).data.pendingMerge == null
        && get(/databases/$(database)/documents/sessions/$(request.resource.data.sessionId)).data.tableId == request.resource.data.tableId
        && request.auth.uid in get(/databases/$(database)/documents/sessions/$(request.resource.data.sessionId)).data.guestUids
        && (
             request.resource.data.status == 'PENDING'
             || (
                  request.resource.data.status == 'CONFIRMED'
                  && get(/databases/$(database)/documents/sessions/$(request.resource.data.sessionId)).data.isVerified == true
                )
           )
        && validateOrderItemAt(request.resource.data.items, 0)
        && validateOrderItemAt(request.resource.data.items, 1)
        && validateOrderItemAt(request.resource.data.items, 2)
        && validateOrderItemAt(request.resource.data.items, 3)
        && validateOrderItemAt(request.resource.data.items, 4);

      // Chuyển trạng thái theo vai trò nghiêm ngặt
      allow update: if (
          // Guest chỉ được tự hủy khi PENDING (BR-03)
          isSignedIn()
          && resource.data.status == 'PENDING'
          && request.resource.data.status == 'CANCELLED'
          && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['status', 'cancelReason', 'updatedAt'])
          && (
               resource.data.createdByUid == request.auth.uid
               || request.auth.uid in get(/databases/$(database)/documents/sessions/$(resource.data.sessionId)).data.guestUids
             )
        ) || (
          // Staff duyệt đơn đầu phiên, hủy đơn ảo, xác nhận READY -> SERVED, hoặc cập nhật liên kết khi chuyển/gộp bàn
          hasAnyStaffRole(['staff', 'admin'])
          && (
               (
                 request.resource.data.diff(resource.data).affectedKeys().hasOnly(['status', 'cancelReason', 'updatedAt'])
                 && (
                      (resource.data.status == 'PENDING' && request.resource.data.status in ['CONFIRMED', 'CANCELLED'])
                      || (resource.data.status == 'READY' && request.resource.data.status == 'SERVED')
                    )
               )
               || (
                    resource.data.status in ['PENDING', 'CONFIRMED', 'PREPARING', 'READY', 'SERVED']
                    && request.resource.data.diff(resource.data).affectedKeys()
                       .hasOnly(['tableId', 'tableName', 'sessionId', 'roundNumber', 'status', 'updatedAt'])
                    && (
                         request.resource.data.status == resource.data.status
                         || (resource.data.status == 'PENDING' && request.resource.data.status == 'CONFIRMED')
                       )
                  )
             )
        ) || (
          // Kitchen chỉ được CONFIRMED -> PREPARING -> READY (cấm tuyệt đối READY -> SERVED hoặc PAID)
          hasAnyStaffRole(['kitchen'])
          && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['status', 'updatedAt'])
          && (
               (resource.data.status == 'CONFIRMED' && request.resource.data.status == 'PREPARING')
               || (resource.data.status == 'PREPARING' && request.resource.data.status == 'READY')
             )
        ) || (
          // Cashier & Admin chuyển đơn hợp lệ -> PAID (Admin có quyền override bổ sung)
          hasAnyStaffRole(['cashier', 'admin'])
          && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['status', 'cancelReason', 'updatedAt'])
          && (
               (resource.data.status != 'CANCELLED' && request.resource.data.status == 'PAID')
               || isAdmin()
             )
        );

      allow delete: if false;
    }

    // ========================
    // 7. MENU ITEMS (BR-05, BR-09, FR-KDS-03, FR-ADMIN-02)
    // ========================
    match /menu_items/{itemId} {
      allow read: if isSignedIn();
      allow create: if isAdmin()
        && request.resource.data.sizes is list
        && request.resource.data.sizes.size() <= 4;
      allow delete: if isAdmin();
      allow update: if (isAdmin()
          && request.resource.data.sizes is list
          && request.resource.data.sizes.size() <= 4)
        || (
          // KDS chỉ được bật/tắt trạng thái hết món (FR-KDS-03)
          hasAnyStaffRole(['kitchen'])
          && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['isAvailable', 'updatedAt'])
          && request.resource.data.isAvailable is bool
        )
        || (
          // Guest chỉ được cập nhật điểm đánh giá ghép cặp nguyên tử với reviews/{reviewId} (BR-09)
          isSignedIn()
          && request.resource.data.diff(resource.data).affectedKeys()
             .hasOnly(['ratingAvg', 'ratingCount', 'ratingSum', 'lastReviewId', 'updatedAt'])
          && request.resource.data.updatedAt == request.time
          && request.resource.data.lastReviewId is string
          && !exists(/databases/$(database)/documents/reviews/$(request.resource.data.lastReviewId))
          && getAfter(/databases/$(database)/documents/reviews/$(request.resource.data.lastReviewId)).data.menuItemId == itemId
          && getAfter(/databases/$(database)/documents/reviews/$(request.resource.data.lastReviewId)).data.createdByUid == request.auth.uid
          && request.resource.data.ratingCount == resource.data.ratingCount + 1
          && request.resource.data.ratingSum == resource.data.ratingSum
             + getAfter(/databases/$(database)/documents/reviews/$(request.resource.data.lastReviewId)).data.rating
          && request.resource.data.ratingAvg >= (request.resource.data.ratingSum * 1.0 / request.resource.data.ratingCount) - 0.01
          && request.resource.data.ratingAvg <= (request.resource.data.ratingSum * 1.0 / request.resource.data.ratingCount) + 0.01
        );
    }

    // ========================
    // 8. PROMOTIONS (FR-ADMIN-06, FR-CASH-01)
    // ========================
    match /promotions/{promoId} {
      allow read: if hasAnyStaffRole(['cashier', 'admin', 'staff']);
      allow create, delete: if isAdmin();
      allow update: if isAdmin()
        || (
          hasAnyStaffRole(['cashier'])
          && resource.data.isActive == true
          && request.time >= resource.data.validFrom
          && request.time <= resource.data.validTo
          && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['usedCount', 'updatedAt'])
          && request.resource.data.usedCount == resource.data.usedCount + 1
          && (resource.data.usageLimit == null || request.resource.data.usedCount <= resource.data.usageLimit)
        );
    }

    // ========================
    // 9. REVIEWS (FR-CUST-07, BR-09)
    // ========================
    match /reviews/{reviewId} {
      allow read: if isSignedIn();
      allow create: if isSignedIn()
        && request.resource.data.createdByUid == request.auth.uid
        && reviewId == request.resource.data.sessionId + '_' + request.resource.data.menuItemId + '_' + request.auth.uid
        && request.resource.data.rating is int
        && request.resource.data.rating >= 1
        && request.resource.data.rating <= 5
        && request.resource.data.comment is string
        && request.resource.data.comment.size() <= 500
        && get(/databases/$(database)/documents/sessions/$(request.resource.data.sessionId)).data.status == 'closed'
        && get(/databases/$(database)/documents/sessions/$(request.resource.data.sessionId)).data.mergedIntoSessionId == null
        && get(/databases/$(database)/documents/sessions/$(request.resource.data.sessionId)).data.paymentMethod != null
        && request.auth.uid in get(/databases/$(database)/documents/sessions/$(request.resource.data.sessionId)).data.guestUids
        && getAfter(/databases/$(database)/documents/menu_items/$(request.resource.data.menuItemId)).data.lastReviewId == reviewId;
      allow update, delete: if false;
    }
  }
}
```

---

## 5. Kiến trúc Đồng bộ Real-time (`< 1s`), Offline Persistence & `BroadcastChannel` Fallback

### 5.1. Cơ chế Khoanh vùng Truy vấn `onSnapshot` (`FR-SYS-01`, `NFR-01`)
Để duy trì độ trễ đồng bộ `< 1 giây` và tối ưu hạn mức đọc Firestore:
- **Customer (`/order/:tableId*`):** Chỉ mở 4 listener tối thiểu: `doc(tables, tableId)`, `doc(sessions, currentSessionId)` (**chỉ gắn sau khi** thao tác tạo mới hoặc tham gia phiên `join` đã commit thành công với `request.auth.uid in guestUids`), `query(orders, where('sessionId', '==', currentSessionId), orderBy('roundNumber', 'asc'), orderBy('createdAt', 'asc'))` (gắn sau khi vào phiên) và `collection(menu_items)`.
- **Staff (`/staff/tables`):** Lắng nghe `query(tables, orderBy('area'), orderBy('name'))`, `query(sessions, where('status', '==', 'active'))`, và `query(orders, where('status', 'in', ['PENDING', 'READY']), orderBy('createdAt', 'asc'))`.
- **Kitchen KDS (`/kitchen`):** Lắng nghe `query(orders, where('status', 'in', ['CONFIRMED', 'PREPARING']), orderBy('createdAt', 'asc'))` và `collection(menu_items)` (để đồng bộ nút hết món).
- **Cashier POS (`/cashier`):** Lắng nghe `tables`, `query(sessions, where('status', '==', 'active'))`, `query(orders, where('sessionId', '==', selectedSessionId))`, `doc(store_config, 'default')`, và `query(promotions, where('isActive', '==', true))`.
- **Admin Dashboard (`/admin/dashboard`):** Không mở listener toàn bộ lịch sử `orders`; thực thi truy vấn **có cận ngày bắt buộc** (`where('closedAt', '>=', startDate), where('closedAt', '<=', endDate)` trên `sessions` và `where('createdAt', '>=', startDate), where('createdAt', '<=', endDate)` trên `orders`) theo bộ lọc ngày/tuần/tháng (`FR-ADMIN-05`).

### 5.2. Offline Persistence & Khôi phục Mất mạng (`NFR-05`)
- **Cấu hình bộ đệm:** Khởi tạo Firestore bằng `persistentLocalCache({ tabManager: persistentMultipleTabManager() })` để dữ liệu thực đơn, bàn và đơn hàng của phiên hiện tại được lưu trong IndexedDB và chia sẻ nhất quán giữa nhiều tab trên cùng trình duyệt.
- **Giám sát trạng thái kết nối:** Mọi callback `onSnapshot(q, { includeMetadataChanges: true }, ...)` đọc hai cờ:
  - `snapshot.metadata.fromCache`: `true` khi dữ liệu đang đọc từ cache cục bộ do mất kết nối tới server.
  - `snapshot.metadata.hasPendingWrites`: `true` khi thiết bị có ghi cục bộ chưa đẩy lên Firestore server.
- **Trạng thái giao diện & Tự động đồng bộ lại:**
  - Khi `fromCache === true` hoặc sự kiện `window` `offline` kích hoạt, giao diện hiển thị biểu ngữ nhỏ không chặn thao tác (*"Mất kết nối mạng — Dữ liệu sẽ tự đồng bộ lại khi có kết nối"*).
  - Các nút thao tác quan trọng cần xác thực thời gian server (ví dụ Đóng phiên của Thu ngân, Duyệt đơn đầu phiên của Phục vụ, hoặc giao dịch `runTransaction` gọi món của Khách) sẽ trả về lỗi kết nối (`unavailable`) khi ngoại tuyến; trong trường hợp này hệ thống không ghi mất dữ liệu mà giữ nguyên bộ đệm chờ ở `sessionStorage` và nhắc người dùng thử lại hoặc tự động đồng bộ ngay khi có mạng. Ngay khi mạng khôi phục, SDK Firestore tự động xả hàng đợi ghi cục bộ và phát sự kiện `onSnapshot` mới với `fromCache === false`.

### 5.3. Bộ chuyển đổi `BroadcastChannel` Fallback (`FR-SYS-02`)
Khi biến môi trường `VITE_REALTIME_MODE=mock` được bật (phát triển cục bộ / kiểm thử offline không cần cấu hình Firebase), `realtimeAdapter` định tuyến toàn bộ lệnh đọc/ghi và đăng ký sự kiện về `BroadcastChannel('udw_qr_order_realtime')` kết hợp `localStorage` để giữ trạng thái giữa các tab trình duyệt:

| Kênh / Sự kiện chuẩn hóa | Payload | Hành vi tương đương Firestore |
| :--- | :--- | :--- |
| `TABLE_UPDATED` | `{ table }` | Cập nhật `tables/{tableId}` trên `tableStore` & `customerSessionStore` |
| `SESSION_UPSERTED` | `{ session }` | Mở mới, tham gia, duyệt đầu phiên, tách bill hoặc đóng `sessions/{sessionId}` |
| `ORDER_CREATED` | `{ order }` | Thêm phiếu mới vào `orders` và phát âm báo trên KDS nếu `status === 'CONFIRMED'` |
| `ORDER_UPDATED` | `{ orderId, patch }` | Cập nhật trạng thái hoặc chuyển bàn/phiên cho `orders/{orderId}` |
| `MENU_UPDATED` | `{ item }` | Đồng bộ cờ `isAvailable` hoặc thông tin món trên `menuStore` |
| `PROMO_UPDATED` | `{ promo }` | Đồng bộ `usedCount` hoặc trạng thái voucher |

---

## 6. Vòng đời Đơn hàng, Xử lý Đồng thời & Tình huống Biên Vận hành

### 6.1. Sơ đồ Trạng thái Vòng đời Đơn hàng & Trạng thái Bàn

#### Vòng đời Đơn hàng (7 trạng thái chuẩn `docs/SRS.md` mục 4.1)

```mermaid
stateDiagram-v2
    [*] --> PENDING: Khách gửi món (hết 5s Undo) trên phiên chưa xác thực
    [*] --> CONFIRMED: Khách gửi món (hết 5s Undo) trên phiên đã xác thực
    PENDING --> CONFIRMED: Phục vụ duyệt đơn đầu phiên
    PENDING --> CANCELLED: Khách tự hủy (BR-03) hoặc Phục vụ từ chối đơn ảo
    CONFIRMED --> PREPARING: Bếp nhấn "Đang làm"
    PREPARING --> READY: Bếp nhấn "Đã xong"
    READY --> SERVED: Phục vụ xác nhận đã bưng ra bàn
    PENDING --> PAID: Thu ngân đóng phiên (thanh toán sớm)
    CONFIRMED --> PAID: Thu ngân đóng phiên (thanh toán sớm)
    PREPARING --> PAID: Thu ngân đóng phiên (thanh toán sớm)
    READY --> PAID: Thu ngân đóng phiên
    SERVED --> PAID: Thu ngân xác nhận thanh toán
    PAID --> [*]
    CANCELLED --> [*]
```

#### Vòng đời Trạng thái Bàn (4 trạng thái)

```mermaid
stateDiagram-v2
    [*] --> empty
    empty --> serving: Khách quét QR hợp lệ và tạo phiên mới
    serving --> calling_staff: Khách nhấn "Gọi nhân viên" (Cooldown 60s)
    serving --> request_payment: Khách nhấn "Yêu cầu thanh toán" (Cooldown 60s)
    calling_staff --> serving: Phục vụ xử lý xong yêu cầu hỗ trợ
    request_payment --> calling_staff: Khách chuyển sang gọi hỗ trợ (sau 60s)
    calling_staff --> request_payment: Khách yêu cầu thanh toán (sau 60s)
    serving --> empty: Thu ngân đóng phiên / Phục vụ chuyển bàn / Từ chối đơn đầu phiên
    calling_staff --> empty: Thu ngân đóng phiên / Từ chối đơn đầu phiên
    request_payment --> empty: Thu ngân đóng phiên + xoay vòng qrToken
```

### 6.2. Thiết kế Chi tiết 9 Luồng Đồng thời & Tình huống Biên Vận hành

#### 1. Gọi món trực tiếp, Undo 5 giây, Tải lại trang & Nhiều đợt (`FR-CUST-04`, `BR-04`)
- **Bộ đệm Undo bền vững (`sessionStorage`):**
  - Khi khách xác nhận gọi món từ Dish Customization Modal, client chưa ghi Firestore mà lưu đối tượng `pendingUndoBuffer` vào `sessionStorage` dưới một khóa thống nhất **`udw_undo_active`** gồm: `{ batchId, sessionId, tableId, items[], commitAt: Date.now() + 5000 }`. Việc dùng khóa cố định `udw_undo_active` bảo đảm bộ đệm không bị thất lạc khi chuyển đổi `sessionId`/`tableId` lúc Chuyển bàn hoặc Gộp bàn.
  - Thanh Undo cố định hiển thị đếm ngược `5s -> 0s` kèm nút **"Hoàn tác"**. Bấm Hoàn tác xóa `udw_undo_active` khỏi `sessionStorage` trước khi hết giờ — không phát sinh bất kỳ lượt ghi nào lên Firestore.
  - **Sống sót qua reload:** Khi tải lại trang hoặc quay lại tab, `customerSessionStore` kiểm tra `sessionStorage.getItem('udw_undo_active')`: nếu `Date.now() < commitAt`, bộ đếm tiếp tục chạy phần thời gian còn lại; nếu `Date.now() >= commitAt` và phiên vẫn `'active'`, hệ thống tự động kích hoạt commit ngay.
- **Xử lý biến động phiên trong cửa sổ 5 giây (Mid-5s Session Transition):**
  - Bộ đếm Undo luôn đối chiếu với bản chụp `session` trực tiếp từ `onSnapshot`:
    - Nếu `session.tableId` thay đổi (do Chuyển bàn) hoặc `session.mergedIntoSessionId != null` (do Gộp bàn) trong lúc đang đếm 5s: hệ thống tự động cập nhật đích `tableId`/`sessionId`/`qrToken` của `pendingUndoBuffer` (`udw_undo_active`) theo `redirectInfo` trước khi thực thi commit.
    - Nếu `session.status === 'closed' && session.mergedIntoSessionId == null` (Thu ngân đã đóng phiên): hủy bỏ `pendingUndoBuffer` ngay lập tức, xóa `udw_undo_active` và thông báo phiên đã thanh toán.
- **Tăng `roundNumber` nguyên tử, Chia lô & Xử lý lỗi Mạng khi Commit:**
  - Khi hết 5 giây, `orderService.commitOrderBatch()` chia `items[]` thành từng nhóm tối đa `5` phần tử (`chunkArray(items, 5)`), và gom tối đa **`2` document `orders` (`<= 10` món khác nhau)** vào một `runTransaction` (đọc `sessions/{sessionId}`, kiểm tra `status === 'active' && pendingMerge === null`, tăng `session.currentRound = nextRound`, ghi tối đa 2 `orders` docs với `roundNumber == nextRound` -> tổng lượt đọc phân biệt `13 <= 20` giới hạn transaction của Firestore, mỗi document chỉ dùng `8/10` lượt `get()`). Nếu đợt gọi có `> 10` món khác nhau, client thực thi tuần tự các transaction nối tiếp nhau.
  - **Xử lý mất mạng lúc hết 5 giây (`NFR-05`):** Do `runTransaction` của Firestore yêu cầu kết nối trực tiếp tới server (không chạy ngoại tuyến), nếu `commitOrderBatch()` nhận lỗi mạng/`unavailable`, client **giữ nguyên `udw_undo_active` trong `sessionStorage`**, hiển thị biểu ngữ *"Mất kết nối mạng — Đơn đang chờ sẽ được gửi khi bấm Thử lại hoặc khi có mạng trở lại"* và đăng ký sự kiện `window` `online` để tự động gửi lại nếu phiên vẫn còn `'active'`.

#### 2. Phiên bàn dùng chung đa thiết bị & Xác thực QR (`FR-CUST-01`, `BR-01`)
- **Xác thực Token bằng Web Crypto API:**
  - Khi truy cập `/order/:tableId?token=...`, client đọc `tables/{tableId}` (`getDoc`) và tính `tokenHash = sha256HexLower(token)` bằng Web Crypto API (`Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token)))).map((b) => b.toString(16).padStart(2, '0')).join('')` -> đúng 64 ký tự Hex viết thường, khớp 100% với `hashing.sha256(token.toUtf8()).toHexString().lower()` trong Firestore Rules).
  - Nếu `table` không tồn tại hoặc `tokenHash !== table.qrTokenHash`: khóa toàn bộ nút gọi món/hỗ trợ và hiển thị màn hình *"Mã QR không hợp lệ hoặc phiên đã kết thúc"*. Token hợp lệ được giữ trong `sessionStorage` theo `tableId` để phục vụ điều hướng qua lại `/order/:tableId/status`.
- **Quy trình Mở mới, Tham gia & Tái kết nối phiên (tránh deadlock `PERMISSION_DENIED` khi F5 / Chuyển bàn / Gộp bàn):**
  - Thiết bị Khách **không** gắn `onSnapshot(sessionRef)` trước khi xác nhận `uid` đã nằm trong `guestUids`.
  - **Khách 1 (khi `table.status === 'empty'`):** Chạy `runTransaction` chỉ đọc `tx.get(tableRef)`: nếu vẫn `'empty'`, tạo mới `sessions/{sessionId}` (`guestUids: [uid1]`, `joinProof: null`, `qrToken: token`) và cập nhật `tables/{tableId}` (`status: 'serving'`, `currentSessionId: sessionId`). Nếu lúc Transaction retry thấy `table.status !== 'empty'` (do một thiết bị khác vừa thắng cuộc đua tạo phiên), tự động rẽ nhánh sang luồng Tham gia / Tái kết nối phiên bên dưới.
  - **Khách quay lại hoặc Khách 2 (khi `table.status !== 'empty'` và `table.currentSessionId != null`):**
    1. Chỉ đọc `tables/{tableId}` xác thực `SHA-256(token) == table.qrTokenHash`.
    2. Thử đọc `await getDoc(doc(db, 'sessions', table.currentSessionId))`:
       - **Nếu `getDoc` thành công** (tức `uid` đã tồn tại trong `guestUids` do F5 tải lại trang, chuyển hướng sau Chuyển bàn hoặc Gộp bàn): giữ nguyên phiên và gắn ngay `onSnapshot(sessions/{sessionId})` + `onSnapshot(orders)` mà không gọi `updateDoc`.
       - **Nếu `getDoc` trả về lỗi `permission-denied`** (tức thiết bị mới chưa có trong `guestUids`): gọi `await updateDoc(doc(db, 'sessions', table.currentSessionId), { guestUids: arrayUnion(uid), joinProof: { uid, token }, updatedAt: serverTimestamp() })`, sau khi commit thành công mới gắn `onSnapshot(sessions/{sessionId})` và `onSnapshot(orders)`.

```mermaid
sequenceDiagram
    actor G1 as Thiết bị Khách 1
    actor G2 as Thiết bị Khách 2 / F5 Reload
    participant FS as Cloud Firestore

    G1->>FS: SignInAnonymously() -> uid1
    G1->>FS: getDoc(tables/T1) & verify SHA-256(token) == qrTokenHash
    G1->>FS: runTransaction: tx.get(T1) -> status == 'empty'
    FS-->>G1: Tạo sessions/S1 (guestUids:[uid1], joinProof:null) + T1.status='serving', currentSessionId='S1'
    G1->>FS: Gắn onSnapshot(sessions/S1) & onSnapshot(orders)
    G2->>FS: SignInAnonymously() -> uid2 (hoặc uid1 nếu F5)
    G2->>FS: getDoc(tables/T1) & verify SHA-256(token) == qrTokenHash
    G2->>FS: Thử getDoc(sessions/S1)
    alt uid đã có trong guestUids (F5 / Redirect)
        FS-->>G2: Trả về sessions/S1 -> Gắn onSnapshot trực tiếp
    else permission-denied (Thiết bị mới)
        G2->>FS: updateDoc(sessions/S1, { guestUids: arrayUnion(uid2), joinProof:{uid:uid2, token} })
        FS-->>G2: Join thành công -> Gắn onSnapshot(sessions/S1) & onSnapshot(orders)
    end
```

#### 3. Duyệt đơn đầu phiên chống đặt ảo (`BR-02`), Phiên trống 0 đơn & Khóa hủy món (`BR-03`)
- Đơn đầu tiên khi `session.isVerified === false` bắt buộc ghi với `status: 'PENDING'`, do đó **không xuất hiện** trong truy vấn KDS (`CONFIRMED`, `PREPARING`).
- Phục vụ thấy bàn có đơn `PENDING` nhấp nháy nổi bật trên `/staff/tables`. Sau khi kiểm tra thực tế có khách tại bàn:
  - **Trường hợp duyệt thật:** `staff` chạy `runTransaction` chuyển `session.isVerified = true` và tất cả đơn `PENDING` của phiên sang `CONFIRMED`. KDS nhận đơn ngay lập tức (`< 1s`) và nút hủy phía khách bị khóa hoàn toàn (`BR-03`).
  - **Trường hợp từ chối đơn ảo:** Khi `staff` hủy tất cả đơn `PENDING` (`-> CANCELLED`) trên một phiên chưa xác thực (`session.isVerified === false`) và không còn đơn nào khác hoạt động, Transaction tự động đóng phiên ảo (`session.status = 'closed'`, `closedAt = serverTimestamp()`, `paymentMethod = null`), trả bàn về `status: 'empty'`, `currentSessionId: null`, đồng thời xoay vòng `qrToken` mới trên `tables/{tableId}/secrets/qr` và `tables/{tableId}.qrTokenHash` để bàn không bị kẹt ở trạng thái `serving` và vô hiệu hóa link của kẻ phá hoại.
  - **Trường hợp phiên trống `0` đơn (Ghost `serving` table):** Nếu khách quét QR mở phiên (`status: 'serving'`, `isVerified: false`) rồi rời đi mà chưa kịp đặt món nào (hoặc tự hủy hết đơn `PENDING`), màn hình `/staff/tables` cung cấp thao tác **"Đóng phiên trống / Reset bàn"**: chạy `runTransaction` kiểm tra `isVerified === false` và không có đơn hoạt động, đóng phiên (`status: 'closed'`, `paymentMethod: null`), trả bàn về `'empty'` và xoay vòng `qrToken` mới.

#### 4. Điều phối Bếp (KDS): FIFO, Âm báo, Báo hết món tức thì & Gom mẻ (`FR-KDS-01..04`)
- **Truy vấn FIFO:** `where('status', 'in', ['CONFIRMED', 'PREPARING']).orderBy('createdAt', 'asc')` hiển thị thứ tự đến trước ở trên/trái, kèm bộ đếm thời gian chờ (tô cảnh báo cam/đỏ nếu vượt ngưỡng).
- **Âm báo an toàn chính sách Autoplay:** Header KDS cung cấp nút *"Bật âm thanh thông báo"* (unlock `AudioContext` / `HTMLAudioElement` qua user gesture đầu tiên). Khi `onSnapshot` trả về `snapshot.docChanges()` có phần tử `change.type === 'added'` với `status === 'CONFIRMED'` (bỏ qua đợt tải lần đầu `isInitialLoad`), hệ thống phát âm báo 1 lần.
- **Bật/tắt Hết món tức thì (`FR-KDS-03`, `BR-05`):** Bấm công tắc `isAvailable = false` cập nhật trực tiếp `menu_items/{itemId}`. Các thiết bị khách đồng bộ `< 1s`, làm mờ món và khóa nút chọn; các món đã có trong `orders` trước đó vẫn giữ nguyên tên và giá nhờ dữ liệu snapshot trên `OrderItem`.
- **Gom mẻ giờ cao điểm (Batching — `FR-KDS-04`):** Tính toán thuần trên client (`useMemo`) từ mảng phiếu đang hoạt động (`CONFIRMED`, `PREPARING`), nhóm theo khóa chuẩn hóa `${itemId}|${size}|${sugar}|${ice}|${sortedToppingsKey}` và cộng dồn tổng `quantity` kèm danh sách các bàn đang chờ món đó.

#### 5. Chuyển bàn & Gộp bàn Nguyên tử (`FR-STAFF-04`)

- **Chuyển bàn (`Bàn A -> Bàn B đang empty`):**
  1. `staff` truy vấn danh sách `orders` chưa kết thúc của `sessionA` kèm ghi nhận `expectedRound = sessionA.currentRound`.
  2. Mở `runTransaction` đọc `tables/A`, `tables/B`, `tables/B/secrets/qr` và `sessions/{sessionA}`:
     - Kiểm tra điều kiện tiên quyết: `tables/B.status === 'empty' && tables/B.currentSessionId === null`, `sessionA.status === 'active'`, và `sessionA.currentRound === expectedRound` (nếu có đơn khách vừa gửi xen ngang làm lệch `currentRound`, hủy transaction để đọc lại `orders` và thử lại, chống bỏ sót đơn chuyển bàn).
     - Sinh `newTokenA` ngẫu nhiên cho bàn A (`hashA = sha256HexLower(newTokenA)`).
     - Cập nhật `sessions/{sessionA}`: `tableId: B.id`, `tableName: B.name`, `qrToken: secretB.qrToken`, `redirectInfo: { targetTableId: B.id, targetToken: secretB.qrToken }`, `updatedAt: serverTimestamp()`.
     - Cập nhật `tables/B`: `status: tables/A.status`, `currentSessionId: sessionA.id`, `updatedAt: serverTimestamp()`.
     - Reset `tables/A`: `status: 'empty'`, `currentSessionId: null`, `qrTokenHash: hashA`, `lastServiceCallAt: null`, `lastServiceCallType: null`, `updatedAt: serverTimestamp()`.
     - Cập nhật `tables/A/secrets/qr`: `qrToken: newTokenA`, `rotatedAt: serverTimestamp()`.
     - Nếu tổng số `orders` + số doc bàn/phiên `<= 450`: cập nhật trực tiếp `tableId: B.id`, `tableName: B.name`, `updatedAt: serverTimestamp()` cho toàn bộ `orders` đang mở của `sessionA` **ngay trong cùng `runTransaction`** (trường hợp ngoại lệ `> 400` đơn mới tách sang `writeBatch` lô `450` ops).
  3. **Tự động chuyển hướng phía Khách:** Listener `sessions/{sessionA}` trên điện thoại khách đang ở URL `/order/A` phát hiện `session.tableId !== routeTableId && session.redirectInfo` -> tự động `navigate('/order/' + redirectInfo.targetTableId + '?token=' + redirectInfo.targetToken, { replace: true })`.

- **Gộp bàn (`Bàn B -> Bàn A`, cả hai đều đang có phiên `active`):**
  1. `staff` đọc danh sách `orders` chưa `CANCELLED` của `sessionB`, đồng thời (nếu `!sessionA.isVerified && sessionB.isVerified`) truy vấn danh sách đơn `PENDING` hiện có của `sessionA`; ghi nhận `expectedRoundA = sessionA.currentRound` và `expectedRoundB = sessionB.currentRound`.
  2. Trong `runTransaction` đọc `tables/A/secrets/qr`, `tables/B`, `sessions/{sessionA}`, `sessions/{sessionB}`:
     - Kiểm tra `sessionA.status === 'active' && sessionB.status === 'active'`, đồng thời `sessionA.currentRound === expectedRoundA && sessionB.currentRound === expectedRoundB` (tự động retry nếu có khách gọi xen ngang).
     - Tính `roundOffset = sessionA.currentRound` và `mergedVerified = sessionA.isVerified || sessionB.isVerified`.
     - Cập nhật `sessions/{sessionA}`:
       - `currentRound: sessionA.currentRound + sessionB.currentRound`
       - `isVerified: mergedVerified`
       - `guestUids`: hợp nhất không trùng lặp `sessionA.guestUids` và `sessionB.guestUids`
     - Đóng `sessions/{sessionB}`:
       - `status: 'closed'`, `closedAt: serverTimestamp()`
       - `mergedIntoSessionId: sessionA.id` (bắt buộc khác `null` để Security Rules và UI Khách biết đây là phiên bị gộp, **không kích hoạt màn hình Đánh giá món sau thanh toán**)
       - `redirectInfo: { targetTableId: A.id, targetToken: secretA.qrToken }`
     - Reset `tables/B` về `'empty'`, `currentSessionId: null`, xoay vòng `qrTokenHash` mới cho B và ghi `tables/B/secrets/qr`.
     - **Ngay trong cùng `runTransaction`** (khi tổng doc `<= 450`), chuyển toàn bộ `orders` chưa `CANCELLED` của `sessionB` sang `sessionA`: gán `sessionId: sessionA.id`, `tableId: A.id`, `tableName: A.name`, `roundNumber: order.roundNumber + roundOffset`, `updatedAt: serverTimestamp()`, đồng thời nếu `mergedVerified === true` và đơn đang ở `'PENDING'`, thăng cấp lên `'CONFIRMED'` để KDS nhận ngay (tương tự với các đơn `PENDING` của `sessionA` nếu `sessionB` vốn đã xác thực).
     - **Cơ chế Idempotent Two-Phase Resume khi vượt `> 400` documents (bảo đảm không mất nhất quán nếu lỗi giữa chừng):**
       1. **Pha 1 — Khóa phiên nguồn & Chuyển lô đơn idempotent:** Không đóng `sessions/{sessionB}` trước. Thay vào đó, `staff` ghi `pendingMerge: { targetSessionId: sessionA.id, targetTableId: A.id, targetTableName: A.name, roundOffset: sessionA.currentRound, mergedVerified }` lên `sessions/{sessionB}`. Nhờ điều kiện `pendingMerge == null` trong Security Rules, khách ở bàn B bị khóa tạo đơn mới ngay lập tức. Tiếp theo, client truy vấn các đơn còn lại thỏa `where('sessionId', '==', sessionB.id)` và chạy tuần tự các `writeBatch` (`<= 450` ops/lô) để chuyển `sessionId -> sessionA.id`, `tableId -> A.id`, `tableName -> A.name`, `roundNumber -> order.roundNumber + pendingMerge.roundOffset` (và nâng `PENDING -> CONFIRMED` nếu `mergedVerified`). Do mỗi đơn đã chuyển không còn khớp điều kiện `sessionId == sessionB.id`, việc chạy lại hoàn toàn **idempotent** và không bao giờ cộng trùng `roundOffset`.
       2. **Pha 2 — Chốt đóng phiên nguyên tử:** Chỉ khi truy vấn `where('sessionId', '==', sessionB.id)` (khác `CANCELLED`) trả về `0` bản ghi, client mới chạy `runTransaction` cuối cùng để cập nhật `sessions/{sessionA}`, đóng `sessions/{sessionB}` (`status: 'closed'`, `mergedIntoSessionId: sessionA.id`, `pendingMerge: null`, `redirectInfo`), và reset `tables/B` kèm xoay vòng `qrToken`.
       3. **Khôi phục trên giao diện `/staff/tables`:** Nếu mạng gián đoạn hoặc trình duyệt bị đóng giữa Pha 1, màn hình `/staff/tables` phát hiện `session.pendingMerge != null` và hiển thị cảnh báo *"Bàn đang gộp dở — Nhấn Tiếp tục gộp"* để chạy tiếp Pha 1 -> Pha 2 từ đúng điểm dừng mà không mất hoặc trùng đơn. (Cơ chế truy vấn theo điều kiện còn lại trước khi đóng phiên cũng được áp dụng tương tự cho chuyển bàn và đóng phiên vượt `> 400` đơn).
  3. **Tự động chuyển hướng phía Khách B:** Listener `sessions/{sessionB}` phát hiện `session.mergedIntoSessionId != null && session.redirectInfo != null` -> tự động chuyển hướng sang `/order/A?token={targetToken}` và nối vào `sessions/{sessionA}` mà không báo lỗi QR hết hạn và không hiện popup đánh giá nhầm.

#### 6. Tách hóa đơn (Split Bill), In hóa đơn, Thanh toán & Xoay vòng Token (`FR-CASH-01..05`, `BR-07`, `BR-08`)
- **Tính toán tổng tiền live (`BR-07`):**
  - `subtotal` = tổng `orderTotal` của mọi đơn thuộc `sessionId` có `status !== 'CANCELLED'`.
  - Áp dụng Voucher (`promotions`): kiểm tra `isActive === true`, `validFrom <= now <= validTo`, `subtotal >= minOrderAmount`, và `(usageLimit === null || usedCount < usageLimit)`.
  - Tính `discount`: nếu `'percent'` thì `Math.round(subtotal * value / 100)`, nếu `'fixed'` thì `value`; chặn trần `discount = Math.min(subtotal, discount)`.
  - `totalAmount = Math.max(0, subtotal - discount)`.
- **Tách hóa đơn động (Dynamic Split Bill — `FR-CASH-03`):**
  - Hỗ trợ 2 chế độ: **Chia đều theo N người** (phần dư lẻ đồng gán vào suất cuối cùng để tổng bằng chính xác `totalAmount`) và **Chọn từng món** (lọc theo item tham chiếu `orderId:itemIdx`).
  - Mỗi lần thu xong một phần tách, ghi nhận vào `sessions.splitPayments[]` kèm số tiền và phương thức (`'cash'` | `'vietqr'`).
  - **Xử lý khách gọi thêm món giữa lúc đang thanh toán:** Giao diện POS luôn tính `remainingBalance = liveTotalAmount - sum(splitPayments.amount)`. Nếu `orders` thay đổi trong lúc Thu ngân đang thu tách bill, POS hiển thị cảnh báo trực quan *"Có đợt món mới vừa phát sinh — Đã cập nhật số tiền còn lại"*, bắt buộc thu đủ phần chênh lệch mới cho phép bấm Đóng phiên.
- **Xem trước & In hóa đơn (`FR-CASH-04`):**
  - Nút *"Xem trước & In hóa đơn"* dựng một mẫu in chuyên biệt với CSS `@media print` (hỗ trợ khổ giấy nhiệt `80mm` và `A4`), lấy tiêu đề quán từ `store_config`, danh sách món cộng gộp/theo đợt, giảm giá, tổng cộng, tiền khách đưa/tiền thối và thời gian giao dịch; kích hoạt qua `window.print()`.
- **Đóng phiên & Xoay vòng Token (`FR-CASH-05`, `BR-08`):**
  - Trước khi đóng phiên, nếu vẫn còn đơn trạng thái `PENDING` hoặc `PREPARING`, POS hiển thị hộp thoại xác nhận cho Thu ngân quyết định chốt thanh toán hay chờ bếp.
  - Thu ngân ghi nhận `expectedRound = session.currentRound` và danh sách đơn hợp lệ hiện hành từ snapshot, rồi chạy `runTransaction` Đóng phiên thực hiện đồng bộ:
    1. Đọc `tx.get(sessionRef)` và kiểm tra `status === 'active' && currentRound === expectedRound` (nếu có khách vừa gửi đơn mới đồng thời, transaction tự động hủy và cảnh báo Thu ngân cập nhật lại tổng tiền trước khi thu).
    2. Chuyển toàn bộ đơn hợp lệ (`status !== 'CANCELLED'`) của phiên sang `status: 'PAID'` **ngay trong Transaction** (khi tổng doc `<= 450`; chia lô `writeBatch` chỉ khi `> 400` docs).
    3. Nếu có `appliedPromoId`, tăng `promotions/{appliedPromoId}.usedCount` thêm `1` (Rules kiểm tra `isActive`, `validFrom..validTo` và `usageLimit`).
    4. Cập nhật `sessions/{sessionId}`: `status: 'closed'`, `closedAt: serverTimestamp()`, `subtotal`, `discount`, `totalAmount`, `paymentMethod`, `cashReceived`, `changeAmount`, `redirectInfo: null`.
    5. Sinh `newQrToken` ngẫu nhiên, cập nhật `tables/{tableId}` về `status: 'empty'`, `currentSessionId: null`, `qrTokenHash: sha256HexLower(newQrToken)`, `lastServiceCallAt: null`, `lastServiceCallType: null`; ghi `tables/{tableId}/secrets/qr` với `qrToken: newQrToken`.
  - Mọi yêu cầu ghi muộn từ điện thoại khách sau thời điểm này bị chặn hoàn toàn bởi Firestore Security Rules (`session.status != 'active'`).

#### 7. Cooldown 60 giây khi Gọi hỗ trợ / Yêu cầu thanh toán (`FR-CUST-06`, `BR-06`)
- **Kiểm soát 2 lớp:**
  - **Client:** Khi khách bấm "Gọi nhân viên" hoặc "Yêu cầu thanh toán", lưu mốc `cooldownUntil = Date.now() + 60000` vào `localStorage` (`udw_cooldown_${tableId}`) và vô hiệu hóa cả hai nút kèm bộ đếm ngược trên UI.
  - **Firestore Rules:** Ghi `lastServiceCallAt: serverTimestamp()` trên `tables/{tableId}`; Security Rules từ chối mọi yêu cầu mới nếu `request.time < resource.data.lastServiceCallAt + duration.value(60, 's')`. Do đó ngay cả khi khách mở nhiều tab ẩn danh hoặc xóa `localStorage`, thao tác spam vẫn bị chặn tại CSDL.

#### 8. Đánh giá món sau thanh toán & Cộng dồn điểm đánh giá (`FR-CUST-07`, `BR-09`)
- **Điều kiện kích hoạt:** Chỉ hiển thị giao diện đánh giá (1–5 sao + nhận xét `<= 500` ký tự) trên máy khách khi `session.status === 'closed' && session.mergedIntoSessionId === null && session.paymentMethod !== null`.
- **Ghi nguyên tử (Atomic Rating Coupling):** Với mỗi món được khách gửi đánh giá, `reviewService` thực thi `runTransaction` với `reviewId = ${sessionId}_${menuItemId}_${uid}`:
  1. Đọc `menu_items/{menuItemId}` lấy `ratingCount`, `ratingSum` hiện hành.
  2. Kiểm tra chưa tồn tại `reviews/${reviewId}`.
  3. Trong Transaction: ghi mới `reviews/${reviewId}` và cập nhật đồng thời `menu_items/{menuItemId}` (`ratingCount + 1`, `ratingSum + rating`, `ratingAvg = round2((ratingSum + rating) / (ratingCount + 1))`, `lastReviewId: reviewId`, `updatedAt: serverTimestamp()`).
  - Bảo đảm chống đánh giá trùng (`!exists(...)` + deterministic ID) và chống giả mạo điểm trung bình (`getAfter` hai chiều trong Security Rules).

#### 9. Hàng rào bảo vệ Admin & Truy vấn Phân tích Giới hạn (`FR-ADMIN-01`, `FR-ADMIN-03`, `FR-ADMIN-05`)
- **Chống tự khóa Admin:** Giao diện `/admin/users` ẩn nút khóa hoặc đổi vai trò ở dòng có `user.uid === currentUser.uid`, đồng thời Firestore Rules chặn cập nhật nếu `uid == request.auth.uid` mà thay đổi `role` hoặc đặt `isActive == false`.
- **Chống xóa bàn đang phục vụ & Chống xoay QR khi bàn đang mở:**
  - Giao diện `/admin/tables` vô hiệu hóa nút xóa và nút xoay vòng QR thủ công nếu `table.status !== 'empty' || table.currentSessionId !== null`.
  - Security Rules từ chối lệnh `delete` trên `tables/{tableId}` và `tables/{tableId}/secrets/qr` nếu không thỏa điều kiện bàn trống, đồng thời từ chối cập nhật `tables/{tableId}/secrets/qr` bởi `admin` nếu `getAfter(tables/{tableId}).data.status != 'empty'`.
  - Khi Admin xóa bàn trống, thao tác chạy `writeBatch` xóa đồng thời `tables/{tableId}` và `tables/{tableId}/secrets/qr` để không để lại document bí mật mồ côi.
- **Truy vấn thống kê giới hạn (`FR-ADMIN-05`):** Màn hình `/admin/dashboard` bắt buộc chọn phạm vi thời gian (`Hôm nay`, `7 ngày qua`, `30 ngày qua`, hoặc `startDate`–`endDate` tối đa `90` ngày) để tạo điều kiện `where('closedAt', '>=', start), where('closedAt', '<=', end)` trên `sessions` (`status == 'closed'`) và `where('createdAt', '>=', start), where('createdAt', '<=', end)` trên `orders`, tránh quét toàn bộ collection gây tăng chi phí đọc và chậm trình duyệt.

---

## 7. Hợp đồng Tích hợp Ngoài & Cơ chế Fallback

### 7.1. Hợp đồng Serverless AI Proxy & Rule-Based Fallback (`FR-CUST-08`, `NFR-04`, `NFR-06`)

Mọi yêu cầu gợi ý món ăn từ Trợ lý AI đi qua duy nhất 1 endpoint serverless không trạng thái (`POST /api/ai-assistant` trên Vercel hoặc `POST /.netlify/functions/ai-assistant` trên Netlify), giữ hoàn toàn `AI_API_KEY` trong biến môi trường phía server.

#### Request Contract (`Client -> Serverless AI Proxy`)
```json
{
  "tableId": "1",
  "sessionId": "sess_abc123",
  "preferences": {
    "taste": "ít ngọt, thanh mát",
    "allergies": ["sữa bò", "đậu phộng"],
    "maxBudget": 60000
  },
  "currentSessionItems": [
    { "itemId": "m4", "name": "Khoai Tây Chiên", "category": "food", "quantity": 1 }
  ],
  "availableMenu": [
    {
      "id": "m3",
      "name": "Trà Đào Cam Sả",
      "category": "tea",
      "basePrice": 45000,
      "isBestSeller": true,
      "ratingAvg": 4.8,
      "description": "Trà đen ủ lạnh cùng đào miếng giòn ngọt và hương sả."
    }
  ]
}
```
*(Ghi chú: Client chỉ gửi tập con món có `isAvailable === true` với tối đa 60 mục rút gọn để tiết kiệm token và bảo đảm AI không gợi ý món hết hàng).*

#### Response Contract (`Serverless AI Proxy -> Client`)
```json
{
  "source": "ai",
  "recommendations": [
    {
      "itemId": "m3",
      "reason": "Thanh mát, phù hợp khẩu vị ít ngọt, không chứa sữa bò và vừa tầm ngân sách 60.000đ."
    }
  ],
  "upsell": [
    {
      "itemId": "m5",
      "reason": "Phù hợp dùng kèm đồ ăn nhẹ hiện có trong bàn."
    }
  ]
}
```

#### Cơ chế An toàn, Hậu kiểm & Fallback (`NFR-04`, `NFR-06`)
1. **Bảo mật khóa & CORS:** `AI_API_KEY` (và `AI_MODEL`, `AI_PROVIDER_URL`) chỉ đọc từ `process.env`; kiểm tra `Origin` khớp domain triển khai (`ALLOWED_ORIGIN`).
2. **Chống Prompt Injection & Giới hạn kích thước đầu vào:**
   - Giới hạn cứng kích thước request: `preferences.taste` (`<= 200` ký tự), `preferences.allergies` (tối đa `10` phần tử, mỗi phần tử `<= 50` ký tự), `currentSessionItems` (tối đa `30` phần tử), `availableMenu` (tối đa `60` món với `name <= 100` ký tự và `description <= 250` ký tự).
   - Toàn bộ chuỗi người dùng và dữ liệu thực đơn (`name`, `description`) được loại bỏ ký tự điều khiển và ký tự phân tách markdown/prompt trước khi đưa vào khối JSON có cấu trúc tách biệt khỏi System Prompt.
3. **Timeout & Giới hạn chi phí:**
   - Phía Serverless Function đặt `AbortController` timeout tối đa `7000ms` và tham số `max_tokens: 450` khi gọi nhà cung cấp LLM.
   - **Giới hạn tần suất phân tán (Distributed Rate Limit):** Sử dụng **Upstash Redis** (`@upstash/ratelimit` với thuật toán sliding window tối đa `15` requests/phút/IP qua REST API, tương thích cả Vercel Functions và Netlify Functions) để trạng thái giới hạn không bị đặt lại khi serverless cold start hoặc mở rộng nhiều instance song song; giới hạn kích thước payload `<= 32KB`. Ở môi trường phát triển cục bộ khi chưa cấu hình `UPSTASH_REDIS_REST_URL`/`UPSTASH_REDIS_REST_TOKEN`, tự động fallback về bộ đếm in-memory best-effort và ghi log cảnh báo.
   - Phía Client (`aiService.js`) đặt `AbortController` timeout cứng **`8000ms`**.
4. **Hậu kiểm tất định kết quả AI (Deterministic Post-Validation):**
   - Mọi phản hồi `"source": "ai"` phải đi qua bước hậu kiểm tất định tại proxy và client: loại bỏ mọi `itemId` không tồn tại trong `availableMenu` (`isAvailable === true`), chứa từ khóa dị ứng trong `allergies`, hoặc có `basePrice > maxBudget` (khi `maxBudget > 0`).
   - Nếu sau bước hậu kiểm có `0` món hợp lệ trong `recommendations`, hệ thống tự động chuyển sang bộ máy `rule_fallback` bên dưới.
5. **Deterministic Rule-Based Fallback (`NFR-06`) & Trạng thái Rỗng ngân sách:**
   - Kích hoạt tự động nếu Serverless Proxy trả về lỗi HTTP `4xx`/`5xx`, quá `8000ms`, lỗi mạng, JSON sai cấu trúc hoặc kết quả AI bị loại hết ở bước hậu kiểm:
     1. Lọc `menu_items` có `isAvailable === true`.
     2. Loại bỏ các món có `name` hoặc `description` chứa từ khóa dị ứng trong `allergies`.
     3. Nếu `maxBudget > 0`, lọc `basePrice <= maxBudget`.
     4. Chấm điểm xếp hạng tất định: `+3` nếu khớp từ khóa `taste` (ví dụ `"cà phê"`, `"trà"`, `"ngọt"`, `"bánh"`), `+2` nếu `isBestSeller === true`, `+1 * ratingAvg`; lấy tối đa `3` món chính.
     5. Sinh gợi ý Upsell theo luật bổ trợ danh mục: nếu phiên hiện tại có món thuộc `'coffee'`/`'tea'` nhưng chưa có `'food'`/`'dessert'` -> gợi ý top món `'food'`/`'dessert'` còn hàng (cùng bộ lọc dị ứng/ngân sách); và ngược lại.
   - Nếu ngay cả `rule_fallback` trả về `0` món (ví dụ `maxBudget` thấp hơn mọi món đang bán hoặc dị ứng loại trừ toàn bộ món), trả về `"source": "rule_fallback"`, `"recommendations": []` và hiển thị thông báo trạng thái rỗng rõ ràng (*"Không tìm thấy món phù hợp trong tầm ngân sách/khẩu vị — Vui lòng tăng ngân sách hoặc xem toàn bộ thực đơn"*), tuyệt đối không gợi ý món vượt ngân sách và không làm gián đoạn luồng đặt món chính.

### 7.2. Hợp đồng VietQR Động & Fallback Cục bộ (`FR-CASH-02`, `FR-ADMIN-04`)

- **Dữ liệu đầu vào từ `store_config/default`:** `bankBin`, `bankAccountNo`, `bankAccountName`, `vietQrTemplate`.
- **Xử lý trường hợp đơn `0đ` (Giảm giá 100%):** Nếu `totalAmount === 0` sau khi áp dụng voucher, POS bỏ qua luồng tạo mã VietQR và xác nhận tất toán trực tiếp (`0đ`).
- **Chuẩn hóa nội dung chuyển khoản (Transfer Memo):**
  - Hàm `normalizeAscii(str)` bắt buộc chuyển đổi riêng chữ **`Đ -> D` và `đ -> d` trước** khi chạy `.normalize('NFD').replace(/[\u0300-\u036f]/g, '')`, loại bỏ ký tự không phải `[A-Z0-9-]`, cắt gọn phần mã bàn tối đa **`14` ký tự trước** khi ghép hậu tố phiên:
    `BAN${normalizeAscii(tableId).slice(0, 14)}-${sessionId.slice(-6).toUpperCase()}` (tối đa `3 + 14 + 1 + 6 = 24 <= 25` ký tự chuẩn ngân hàng, luôn bảo toàn nguyên vẹn 6 ký tự nhận diện phiên ở cuối).
- **Endpoint ảnh QR chính (VietQR Quick Link API):**
  ```text
  https://img.vietqr.io/image/{bankBin}-{bankAccountNo}-{vietQrTemplate}.png?amount={totalAmount}&addInfo={encodeURIComponent(memo)}&accountName={encodeURIComponent(bankAccountName)}
  ```
- **Cơ chế Kiểm tra Cấu hình & Fallback (`vietqrService.js`):**
  1. **Kiểm tra cấu hình thiếu:** Nếu `bankBin` hoặc `bankAccountNo` rỗng/không hợp lệ trước khi mở modal VietQR, POS khóa tùy chọn VietQR, hiển thị thông báo rõ ràng hướng dẫn Admin cấu hình tại `/admin/settings` và cho phép Thu ngân thu Tiền mặt bình thường.
  2. **Fallback tải ảnh lỗi (`onError`) & Timeout `3500ms`:** Component ảnh VietQR gắn đồng thời bộ đếm timeout **`3500ms`** và sự kiện `onError`. Nếu dịch vụ `img.vietqr.io` không phản hồi trong `3.5s` hoặc trả lỗi HTTP/mạng, giao diện tự động chuyển ngay sang render mã QR cục bộ bằng `qrcode.react` (`QRCodeSVG`) chứa chuỗi payload chuẩn **EMVCo VietQR (CRC-16/CCITT-FALSE, đa thức `0x1021`, giá trị khởi tạo `0xFFFF`, không reflect)** tự dựng từ `bankBin`, `bankAccountNo`, `totalAmount` và `memo` ngay trên trình duyệt, kèm hiển thị thông tin số tài khoản/số tiền/nội dung để khách chuyển khoản thủ công hoặc quét trực tiếp không bị gián đoạn thanh toán.
  3. **Kiểm chứng bắt buộc đối với bộ sinh EMVCo CRC-16:** Do sai lệch dù chỉ 1 byte độ dài TLV hoặc sai mã kiểm tra CRC-16 sẽ khiến ứng dụng ngân hàng từ chối quét, hàm dựng chuỗi EMVCo và tính `CRC-16/CCITT-FALSE` trong `vietqrService.js` **bắt buộc có bộ Unit Test đối chiếu với dữ liệu mẫu (test vector) chuẩn Napas / VietQR** (so khớp từng trường TLV và 4 ký tự mã CRC cuối) và được kiểm thử quét thực tế trên tối thiểu 2 ứng dụng ngân hàng trước khi triển khai production (xem Mục 9.1 & 9.2).

---

## 8. Ma trận Truy vết Toàn diện (`docs/SRS.md`)

### 8.1. Truy vết 19/19 Hạng mục Master Plan (`docs/SRS.md` Mục 7)

| GĐ | STT | Hạng mục trong Master Plan (`SRS.md`) | Mã SRS tương ứng | Mục thiết kế tương ứng trong `ARCHITECTURE.md` |
| :-: | :-: | :--- | :--- | :--- |
| **GĐ 1** | 1 | Khởi tạo dự án, Cấu trúc & Tài liệu chuẩn | Mục 2.1, NFR-08 | Mục 1.1, 1.2, 1.3, Mục 2.1–2.2, Mục 9.2 |
| **GĐ 1** | 2 | Backend Firebase, CSDL & Vòng đời đơn hàng | Mục 4, Mục 5, NFR-03 | Mục 3.1–3.2, Mục 4.2, Mục 6.1 |
| **GĐ 1** | 3 | Quản lý tài khoản & Phân quyền 5 Vai trò | FR-AUTH-01..03, FR-ADMIN-01 | Mục 2.2, Mục 3.1 (`users`), Mục 4.1–4.2, Mục 6.2 (#9) |
| **GĐ 1** | 4 | Quản lý thực đơn (CRUD) & Bật/tắt hết món | FR-ADMIN-02, BR-05 | Mục 3.1 (`menu_items`), Mục 4.2, Mục 6.2 (#4) |
| **GĐ 1** | 5 | Quét QR & Phiên bàn (Table Session) | FR-CUST-01, BR-01, BR-02 | Mục 3.1 (`tables`, `secrets/qr`, `sessions`), Mục 4.2, Mục 6.2 (#2, #3) |
| **GĐ 1** | 6 | Trang chủ, Khám phá thực đơn & Tùy chỉnh món | FR-CUST-02, FR-CUST-03 | Mục 2.2 (`menuStore`), Mục 2.3, Mục 3.1 (`menu_items`, `OrderItem`), Mục 3.2 |
| **GĐ 1** | 7 | Gọi món trực tiếp (Undo 5s) & Gọi thêm đợt | FR-CUST-04, BR-04 | Mục 2.2 (`customerSessionStore`), Mục 3.1 (`orders`), Mục 6.2 (#1) |
| **GĐ 2** | 8 | Đồng bộ Real-time đa thiết bị (Firestore) | FR-SYS-01, FR-SYS-02, NFR-01 | Mục 2.2 (`realtimeAdapter`), Mục 5.1, Mục 5.2, Mục 5.3 |
| **GĐ 2** | 9 | Quản lý bàn, Sinh mã QR & Cấu hình quán | FR-ADMIN-03, FR-ADMIN-04 | Mục 3.1 (`tables`, `secrets/qr`, `store_config`), Mục 4.2, Mục 6.2 (#9) |
| **GĐ 2** | 10 | Theo dõi đơn live, Hủy món & Gọi hỗ trợ/Tính tiền | FR-CUST-05, FR-CUST-06, BR-03, BR-06 | Mục 3.2 (#1), Mục 4.2 (`orders`, `tables`), Mục 6.2 (#3, #7) |
| **GĐ 2** | 11 | Sơ đồ bàn (Table Map) & Xử lý yêu cầu | FR-STAFF-01..04 | Mục 2.2–2.3, Mục 3.2 (#3, #4, #11), Mục 4.2, Mục 6.2 (#3, #5) |
| **GĐ 2** | 12 | Màn hình điều phối bếp (KDS) & Gom mẻ | FR-KDS-01..04 | Mục 2.2–2.3, Mục 3.2 (#2), Mục 4.2, Mục 6.2 (#4) |
| **GĐ 2** | 13 | Màn hình Thu ngân, Thanh toán VietQR & Đóng phiên | FR-CASH-01..05, BR-07, BR-08 | Mục 3.1 (`sessions`, `store_config`), Mục 6.2 (#6), Mục 7.2 |
| **GĐ 3** | 14 | Báo cáo doanh thu & Thống kê vận hành | FR-ADMIN-05 | Mục 3.2 (#2, #5), Mục 5.1, Mục 6.2 (#9) |
| **GĐ 3** | 15 | Khuyến mãi, Voucher & Combo ưu đãi | FR-ADMIN-06, FR-CASH-01 | Mục 3.1 (`promotions`, `menu_items.isCombo`), Mục 3.2 (#8, #9), Mục 4.2, Mục 6.2 (#6) |
| **GĐ 3** | 16 | Đánh giá món sau thanh toán (1–5 sao) | FR-CUST-07, BR-09 | Mục 3.1 (`reviews`, `menu_items`), Mục 3.2 (#10), Mục 4.2, Mục 6.2 (#8) |
| **GĐ 3** | 17 | Trợ lý AI gợi ý món & Upsell theo khẩu vị | FR-CUST-08, NFR-04, NFR-06 | Mục 1.2, Mục 2.2 (`aiService`), Mục 7.1 |
| **GĐ 3** | 18 | Kiểm thử E2E đa thiết bị & Xử lý ngoại lệ | NFR-05, NFR-07, NFR-08 | Mục 2.3, Mục 5.2, Mục 6.2, Mục 9.1, Mục 9.2 |
| **GĐ 3** | 19 | Triển khai Production (Deploy) & Chuẩn bị Demo | Mục 2.1 | Mục 1.2, Mục 9.3 |

### 8.2. Truy vết Yêu cầu Chức năng (`FR-*`), Quy tắc Nghiệp vụ (`BR-*`) & Phi chức năng (`NFR-*`)

| Nhóm mã | Mã cụ thể | Thiết kế kiến trúc đáp ứng |
| :--- | :--- | :--- |
| **`FR-AUTH`** | `FR-AUTH-01`, `FR-AUTH-02`, `FR-AUTH-03` | Mục 2.2 (`authStore`), Mục 3.1 (`users`), Mục 4.1 (ma trận 5 vai trò, `onAuthStateChanged`, Anonymous Auth, Secondary App), Mục 4.2 |
| **`FR-CUST`** | `FR-CUST-01` .. `FR-CUST-08` | Mục 2.2 (`customerSessionStore`, `menuStore`, `aiService`), Mục 2.3 (Mobile-first), Mục 3.1 (`tables`, `sessions`, `orders`, `menu_items`, `reviews`), Mục 6.2 (#1, #2, #3, #7, #8), Mục 7.1 |
| **`FR-STAFF`** | `FR-STAFF-01` .. `FR-STAFF-04` | Mục 2.2 (`tableStore`), Mục 3.1 (`tables`, `sessions`, `orders`), Mục 4.2 (quyền Staff chuyển/gộp bàn & `READY -> SERVED`), Mục 6.2 (#3, #5) |
| **`FR-KDS`** | `FR-KDS-01` .. `FR-KDS-04` | Mục 2.2 (`kdsStore`), Mục 3.2 (#2 FIFO), Mục 4.2 (chặn `READY -> SERVED`), Mục 6.2 (#4 FIFO, autoplay audio, `isAvailable`, Batching) |
| **`FR-CASH`** | `FR-CASH-01` .. `FR-CASH-05` | Mục 2.2 (`cashierStore`, `vietqrService`), Mục 3.1 (`sessions`, `promotions`, `store_config`), Mục 4.2, Mục 6.2 (#6 Split Bill động, `@media print`, đóng phiên & xoay `qrToken`), Mục 7.2 |
| **`FR-ADMIN`** | `FR-ADMIN-01` .. `FR-ADMIN-06` | Mục 3.1 (`users`, `menu_items`, `tables`, `store_config`, `promotions`), Mục 3.2 (#5, #9), Mục 4.1 (Secondary App), Mục 4.2 (chặn tự khóa & xóa bàn đang mở), Mục 5.1 & 6.2 (#9 truy vấn có cận ngày) |
| **`FR-SYS`** | `FR-SYS-01`, `FR-SYS-02` | Mục 2.2 (`realtimeAdapter`), Mục 5.1 (`onSnapshot` scoped), Mục 5.2 (Offline cache), Mục 5.3 (`BroadcastChannel`) |
| **`BR-01`..`BR-10`** | `BR-01` (chung phiên), `BR-02` (duyệt đầu phiên), `BR-03` (khóa hủy), `BR-04` (Undo 5s), `BR-05` (hết món), `BR-06` (cooldown 60s), `BR-07` (tổng tiền), `BR-08` (đóng phiên + đổi token), `BR-09` (đánh giá sau thanh toán), `BR-10` (bảo mật 2 lớp) | Lần lượt thiết kế cứng tại: Mục 6.2 (#2), Mục 6.2 (#3) + Mục 4.2, Mục 4.2 (`orders`) + Mục 6.2 (#3), Mục 6.2 (#1), Mục 3.1 (`OrderItem`) + Mục 6.2 (#4), Mục 4.2 (`tables`) + Mục 6.2 (#7), Mục 6.2 (#6), Mục 6.2 (#6) + Mục 4.2, Mục 4.2 (`reviews`, `menu_items`) + Mục 6.2 (#8), Mục 4.1 + Mục 4.2 |
| **`NFR-01`..`NFR-08`** | `NFR-01` (`< 1s`), `NFR-02` (UI mượt), `NFR-03` (Rules 5 role), `NFR-04` (giấu AI key), `NFR-05` (khôi phục mạng), `NFR-06` (AI fallback), `NFR-07` (Responsive), `NFR-08` (Lint/Build & `AGENTS.md`) | Lần lượt tại: Mục 5.1, Mục 2.2 (`menuStore` lọc client), Mục 4.2, Mục 7.1, Mục 5.2, Mục 7.1, Mục 2.3, Mục 2.1–2.2 & Mục 9.2 |

---

## 9. Chiến lược Kiểm thử E2E, Triển khai Production & Danh mục Vận hành

### 9.1. Ma trận Kiểm thử E2E Đa thiết bị & Tình huống Biên

| Mã Test | Kịch bản kiểm thử | Thiết bị / Vai trò tham gia | Điều kiện xác nhận đạt (Pass Criteria) |
| :--- | :--- | :--- | :--- |
| **E2E-01** | Quét QR mở phiên & tham gia chung phiên | 2 điện thoại (`guest1`, `guest2`) | Cả 2 cùng thuộc 1 `sessionId`, `guestUids` chứa đủ 2 UID, gọi món cộng dồn hóa đơn; URL sai `?token=` bị khóa hoàn toàn |
| **E2E-02** | Undo 5s & tải lại trang giữa chừng | `guest1`, `kitchen` | Bấm Hoàn tác trong 5s không ghi lên Firestore; F5 ở giây thứ 2 tiếp tục đếm 3s còn lại rồi mới ghi đơn |
| **E2E-03** | Duyệt đơn đầu phiên & Từ chối đơn ảo | `guest1`, `staff`, `kitchen` | Đơn 1 ở `PENDING` không xuất hiện trên KDS; Staff duyệt -> KDS nhận `< 1s` và khóa hủy; Staff từ chối khi chưa duyệt -> phiên đóng, bàn về `empty`, `qrToken` xoay vòng |
| **E2E-04** | Bếp đổi trạng thái, Báo hết món & Batching | `kitchen`, `staff`, `guest1` | Bấm `CONFIRMED -> PREPARING -> READY` `< 1s`; KDS không có nút `READY -> SERVED` (chỉ Staff có); tắt `isAvailable` làm mờ món trên máy khách `< 1s` |
| **E2E-05** | Chuyển bàn & Gộp bàn trong lúc khách đang dùng | `staff`, `guest1` (Bàn A), `guest2` (Bàn B) | Chuyển A -> C: khách A tự chuyển URL `/order/C?token=...`, token A cũ bị vô hiệu. Gộp B -> A: đơn B nối vào `sessionA` với `roundNumber` cộng nối, khách B chuyển sang A và không hiện popup đánh giá nhầm |
| **E2E-06** | Tách bill động khi khách gọi thêm đợt muộn + VietQR + Print | `cashier`, `guest1` | Thu ngân đang tách bill gặp đơn mới -> POS cập nhật `remainingBalance`; VietQR sinh đúng số tiền & memo; `@media print` hiển thị đúng; Đóng phiên chuyển `PAID`, bàn `empty`, quét QR cũ bị chặn |
| **E2E-07** | Cooldown 60s & Đánh giá sau thanh toán | `guest1`, `staff` | Bấm Gọi nhân viên lần 2 trong `< 60s` bị chặn cả ở UI và Firestore Rules; Đánh giá chỉ mở sau `PAID` & không bị gộp, cập nhật đúng `ratingAvg` |
| **E2E-08** | Xâm nhập Security Rules trái phép (`NFR-03`) | `guest1` (Firebase client SDK) | Thử sửa `unitPrice`, `status: 'PAID'`, đọc `users`, đọc `store_config`, đọc `tables/{id}/secrets/qr` -> tất cả trả về `PERMISSION_DENIED` |
| **E2E-09** | Trợ lý AI fallback, Rate Limit phân tán & Mất mạng cục bộ | `guest1`, `kitchen` | Chặn endpoint `/api/ai-assistant` hoặc timeout > 8s -> AI Fallback trả gợi ý hợp lệ không treo đặt món; gửi quá `15` req/phút/IP (kể cả qua cold start) trả `429` từ Upstash Redis; ngắt mạng -> hiện banner offline, có mạng lại tự đồng bộ |
| **EMU-01** | Kiểm thử Firestore Rules biên 10 lượt `get()` & SHA-256 Hex trên Emulator | Firestore Emulator (`@firebase/rules-unit-testing`) | Tạo đơn `orders` với tối đa `5` món khác nhau thành công (không vượt giới hạn 10 lượt đọc của engine), gửi `6` món bị từ chối; xác nhận `sha256HexLower(token)` từ Web Crypto khớp tuyệt đối với `hashing.sha256(token.toUtf8()).toHexString().lower()` trên Rules |
| **UNIT-01** | Kiểm thử EMVCo VietQR TLV & CRC-16/CCITT-FALSE | Unit Test Runner (Vitest / Node test) + 2 App Ngân hàng | Toàn bộ test vector chuẩn Napas/VietQR (nhiều `bankBin`, có/không có `amount`, `memo` tiếng Việt đã chuẩn hóa ASCII) khớp chính xác chuỗi payload và 4 ký tự mã CRC-16; quét QR fallback thành công trên ít nhất 2 app ngân hàng |

### 9.2. Cổng Kiểm soát Chất lượng Mã nguồn & CI/CD (`NFR-08`)
Trước khi hợp nhất mã nguồn vào nhánh `dev` hoặc `main` (chạy cục bộ và tự động hóa qua GitHub Actions CI khi mở PR), mọi thay đổi phải vượt qua đầy đủ các bước kiểm soát sau:
1. Kiểm tra tuân thủ cấu trúc phân hệ trong `AGENTS.md` (không xung đột file chéo phân hệ).
2. Chạy kiểm tra tĩnh `oxlint`:
   ```bash
   npm run lint
   ```
   Yêu cầu: `0` errors, `0` warnings.
3. Chạy bộ Unit Test (`UNIT-01` cho EMVCo VietQR CRC-16, chuẩn hóa ASCII, tính giá/split bill) và kiểm thử Firestore Rules trên **Firestore Emulator** (`EMU-01`, `E2E-08`) khi có thay đổi liên quan đến `vietqrService`, `firestore.rules` hoặc logic tính tiền.
4. Chạy đóng gói production Vite:
   ```bash
   npm run build
   ```
   Yêu cầu: Build thành công không lỗi, không chứa `AI_API_KEY` hay `UPSTASH_REDIS_REST_TOKEN` trong thư mục `dist/`.
5. **Triển khai tự động (CD):** Kết nối GitHub với Vercel/Netlify để tự động tạo Preview Deployment cho mỗi PR vào `dev` và triển khai Production khi hợp nhất vào `main`.

### 9.3. Danh mục Sẵn sàng Triển khai Production (Deployment Checklist)

| Hạng mục | Cấu hình / Thao tác bắt buộc | Môi trường |
| :--- | :--- | :--- |
| **1. Biến môi trường Client (`VITE_*`)** | `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`, `VITE_REALTIME_MODE=firestore`, `VITE_AI_PROXY_URL=/api/ai-assistant`, `VITE_STORE_NAME` *(lưu ý vận hành: `guest` không đọc `store_config`, nên khi Admin đổi tên quán ở `/admin/settings`, cần cập nhật lại `VITE_STORE_NAME` và redeploy để phía Khách hiển thị tên quán mới)* | Vercel / Netlify Project Settings |
| **2. Biến môi trường Server (Bí mật)** | `AI_API_KEY`, `AI_MODEL`, `AI_PROVIDER_URL`, `ALLOWED_ORIGIN=https://<production-domain>`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` (**tuyệt đối không có tiền tố `VITE_`**) | Vercel / Netlify Environment Variables (Server-side only) |
| **3. Firebase Authentication** | Bật đồng thời nhà cung cấp **Email/Password** (cho nhân sự) và **Anonymous** (cho khách hàng quét QR); thêm domain production vào *Authorized domains* | Firebase Console |
| **4. Firestore Security Rules & Indexes** | Triển khai `firestore.rules` (khớp Mục 4.2) và `firestore.indexes.json` (khớp Mục 3.2); xác minh trạng thái `Enabled` cho tất cả 11 composite indexes trước khi mở vận hành | Firebase CLI (`firebase deploy --only firestore`) |
| **5. Dữ liệu khởi tạo (Seed Production)** | Tạo tài khoản `admin` đầu tiên qua Firebase Auth + `users/{uid}` (`role: 'admin', isActive: true`); cấu hình `store_config/default` (thông tin quán & VietQR); tạo danh sách `tables` kèm `secrets/qr` và `menu_items` | Firebase Console / Trang `/admin/*` |
| **6. Kiểm tra HTTPS & Print** | Xác minh Web Crypto (`crypto.subtle`) hoạt động trên HTTPS production (lưu ý `crypto.subtle` yêu cầu Secure Context HTTPS hoặc `localhost`); kiểm tra mẫu in hóa đơn `@media print` trên trình duyệt Chrome/Edge | Production URL |
