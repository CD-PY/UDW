# Software Requirements Specification (SRS)
# Hệ Thống Ứng Dụng Web Đặt Món Ăn Tại Bàn Qua Mã QR (UDW)

| Thông tin tài liệu | Chi tiết |
| :--- | :--- |
| **Tên dự án** | Hệ thống Gọi món qua mã QR tại bàn cho Quán Cà phê / Nhà hàng |
| **Mã dự án / Repo** | `UDW` — `https://github.com/CD-PY/UDW` |
| **Phiên bản tài liệu** | `1.0` (Bản đặc tả chính thức theo Master Plan 2026) |
| **Ngày cập nhật** | `2026-12-11` |
| **Nguồn đối chiếu** | Google Sheet `MASTER PLAN DỰ ÁN - 2026` (`gid=2096665839`) |

---

## 1. Giới thiệu (Introduction)

### 1.1. Mục đích tài liệu
Tài liệu Đặc tả Yêu cầu Phần mềm (SRS) này mô tả đầy đủ các yêu cầu chức năng, yêu cầu phi chức năng, vai trò người dùng, quy tắc nghiệp vụ, vòng đời đơn hàng và mô hình dữ liệu của **Hệ thống Ứng dụng Web Đặt món ăn tại bàn qua mã QR**. Tài liệu là cơ sở thống nhất cho toàn bộ nhóm phát triển (3 thành viên), kiểm thử E2E đa thiết bị và nghiệm thu/bảo vệ đồ án.

### 1.2. Phạm vi sản phẩm (Scope)
Hệ thống là một ứng dụng web (Single Page Application) kết nối thời gian thực đa thiết bị, số hóa toàn bộ quy trình phục vụ tại bàn của quán cà phê / nhà hàng:
- **Khách hàng:** Quét mã QR đặt trên bàn bằng điện thoại, vào chung phiên bàn mà không cần đăng nhập tài khoản, duyệt thực đơn, tùy chỉnh món (size, đường, đá, topping, ghi chú), gọi món trực tiếp kèm cơ chế hoàn tác nhanh **Undo 5 giây**, gọi thêm nhiều đợt, theo dõi tiến độ món live, gọi nhân viên/tính tiền, đánh giá món sau thanh toán và nhận gợi ý từ trợ lý AI.
- **Phục vụ:** Quan sát sơ đồ bàn 4 trạng thái, xác thực đơn đầu phiên để chống đặt ảo từ xa, tiếp nhận yêu cầu hỗ trợ, xác nhận lên món và chuyển/gộp bàn.
- **Bếp / Pha chế (KDS):** Nhận phiếu món theo thứ tự FIFO kèm âm báo, cập nhật tiến độ 1 chạm, báo hết món tức thì và xem bảng tổng hợp gom mẻ giờ cao điểm.
- **Thu ngân (POS):** Xem tổng hóa đơn phiên bàn, áp dụng voucher/combo, thanh toán Tiền mặt hoặc mã **VietQR động**, tách bill theo người/món, in hóa đơn và đóng phiên (tự động reset bàn + đổi mã token QR mới).
- **Quản lý / Admin:** Quản trị tài khoản nhân viên (phân quyền 5 vai trò), CRUD thực đơn & trạng thái hết món, CRUD bàn & sinh/in mã QR hàng loạt, cấu hình thông tin quán/ngân hàng VietQR, quản lý khuyến mãi/combo và xem báo cáo doanh thu/vận hành.

### 1.3. Thuật ngữ và từ viết tắt
| Thuật ngữ | Giải thích |
| :--- | :--- |
| **Table Session (Phiên bàn)** | Một lượt ngồi của một bàn (có thể gồm nhiều điện thoại cùng tham gia), chứa toàn bộ các đợt gọi món từ lúc bắt đầu đến khi Thu ngân đóng phiên. |
| **QR Token (`qrToken`)** | Mã xác thực gắn trong URL QR (`/order/:tableId?token=...`), tự động xoay vòng (đổi mới) mỗi khi Thu ngân đóng phiên để vô hiệu hóa link cũ. |
| **Gọi món trực tiếp (Undo 5s)** | Luồng đặt món không dùng giỏ hàng truyền thống: chọn món xong sẽ gửi thẳng vào Phiên bàn kèm thanh hủy nhanh trong 5 giây để tránh xung đột giỏ hàng giữa nhiều người cùng bàn và hạn chế bấm nhầm. |
| **KDS** | Kitchen Display System — Màn hình điều phối phiếu món tại khu vực Bếp / Quầy pha chế. |
| **FIFO** | First-In, First-Out — Nguyên tắc hiển thị và ưu tiên chế biến đơn đến trước làm trước tại KDS. |
| **Gom mẻ (Batching)** | Bảng tổng hợp tự động cộng dồn số lượng các món giống nhau đang chờ làm từ nhiều bàn để bếp chế biến gộp giờ cao điểm. |
| **VietQR động** | Mã QR chuyển khoản ngân hàng chuẩn Napas/VietQR được sinh tự động theo cấu hình STK quán, điền sẵn đúng số tiền và nội dung mã bàn/phiên. |
| **Cooldown 60s** | Thời gian chờ bắt buộc 60 giây giữa hai lần bấm "Gọi nhân viên" hoặc "Yêu cầu thanh toán" để chống spam. |

---

## 2. Mô tả tổng quan (Overall Description)

### 2.1. Kiến trúc công nghệ
- **Frontend:** Vite + ReactJS (JavaScript ES6+), Tailwind CSS v4, React Router DOM, Zustand, Lucide React, `qrcode.react`, `recharts`, `react-hot-toast`.
- **Backend & CSDL:** **Firebase (Cloud Firestore + Firebase Authentication)** làm nguồn dữ liệu dùng chung và xác thực tập trung.
- **Đồng bộ Real-time:** Firestore `onSnapshot` cho đồng bộ đa thiết bị độ trễ `< 1 giây`; giữ `BroadcastChannel` làm chế độ fallback khi phát triển cục bộ / offline.
- **Serverless AI Proxy:** Hàm serverless (Vercel/Netlify Functions) gọi API mô hình AI để bảo mật API key, kèm cơ chế fallback an toàn theo luật (rule-based) khi mất kết nối hoặc vượt hạn mức.
- **Triển khai (Deployment):** Frontend triển khai HTTPS trên Vercel hoặc Netlify, kết nối Firebase Production.

### 2.2. Các vai trò người dùng (Actors) & Ma trận phân quyền (RBAC)
Hệ thống tách biệt chặt chẽ **5 vai trò**:

| Vai trò | Mã role | Hình thức xác thực | Màn hình / Route được truy cập | Nhiệm vụ chính |
| :--- | :--- | :--- | :--- | :--- |
| **Khách công khai** | `guest` | Firebase Anonymous Auth (tự động khi quét QR) | `/order/:tableId?token=...`<br>`/order/:tableId/status` | Xem menu, tùy chỉnh & gọi món (Undo 5s), theo dõi đơn, hủy món `PENDING`, gọi hỗ trợ/tính tiền, đánh giá món, dùng trợ lý AI |
| **Phục vụ** | `staff` | Email / Mật khẩu (`/login`) | `/staff/tables` | Xem sơ đồ bàn 4 màu, duyệt đơn đầu phiên chống đơn ảo, xử lý gọi hỗ trợ, đánh dấu Đã phục vụ, chuyển/gộp bàn |
| **Bếp / Pha chế** | `kitchen` | Email / Mật khẩu (`/login`) | `/kitchen` | Xem phiếu FIFO + âm báo, đổi trạng thái 1 chạm, bật/tắt nhanh Hết món, xem bảng gom mẻ |
| **Thu ngân** | `cashier` | Email / Mật khẩu (`/login`) | `/cashier` | Xem hóa đơn tổng phiên, áp dụng voucher/combo, thu Tiền mặt / tạo VietQR động, tách bill, in hóa đơn, đóng phiên & đổi token bàn |
| **Quản lý / Admin** | `admin` | Email / Mật khẩu (`/login`) | `/admin/dashboard`, `/admin/menu`, `/admin/tables`, `/admin/settings`, `/admin/users`, `/admin/promotions` (+ quyền giám sát vận hành) | Quản lý nhân viên, thực đơn, bàn & QR, cấu hình quán/VietQR, khuyến mãi/combo, xem báo cáo doanh thu |

### 2.3. Ràng buộc thiết kế & Phạm vi loại trừ
- **Không dùng OTP SMS/SĐT:** Đăng nhập nội bộ chỉ sử dụng Email/Mật khẩu (Firebase Auth); khách không cần đăng nhập tài khoản (dùng Anonymous Auth) để tối ưu chi phí và thời gian triển khai.
- **Không dùng giỏ hàng truyền thống cho khách:** Áp dụng luồng gọi món trực tiếp vào Phiên bàn kèm thanh hoàn tác Undo 5 giây.
- **Mobile-first cho Khách hàng:** Toàn bộ giao diện khách hàng phải thao tác thuận tiện bằng một tay trên màn hình điện thoại (360px–430px).
- **Tablet / Desktop cho Nội bộ:** Giao diện Phục vụ, Bếp (KDS), Thu ngân và Admin tối ưu cho màn hình lớn và cảm ứng một chạm.
- **Bảo vệ API Key:** Tuyệt đối không đặt API key của dịch vụ AI ở phía client; mọi yêu cầu AI phải đi qua serverless function.

---

## 3. Yêu cầu chức năng (Functional Requirements)

### 3.1. Xác thực & Phân quyền (`FR-AUTH`)
- **FR-AUTH-01 — Đăng nhập nhân sự nội bộ:** Trang `/login` cho phép nhân viên (Phục vụ, Bếp, Thu ngân, Quản lý) đăng nhập bằng Email và Mật khẩu qua Firebase Auth. Sau khi đăng nhập thành công, hệ thống tự động điều hướng về màn hình tương ứng với vai trò.
- **FR-AUTH-02 — Bảo vệ tuyến đường (`ProtectedRoute`):** Chặn mọi truy cập trái phép hoặc truy cập chéo giữa các vai trò (ví dụ: `kitchen` không vào được `/cashier` hoặc `/admin/*`; khách chưa đăng nhập không vào được các trang vận hành).
- **FR-AUTH-03 — Xác thực ẩn danh cho Khách:** Khi khách quét mã QR hợp lệ, hệ thống tự động khởi tạo định danh ẩn danh (Firebase Anonymous Auth) để ghi nhận `createdByUid` của từng món gọi và tuân thủ Firestore Security Rules mà không yêu cầu nhập thông tin cá nhân.

### 3.2. Phân hệ Khách hàng (`FR-CUST`)
- **FR-CUST-01 — Quét QR & Quản lý Phiên bàn (`/order/:tableId?token=...`):**
  - Kiểm tra sự tồn tại của `tableId` và tính hợp lệ của `token` so với `qrToken` hiện hành trong Firestore.
  - Nếu hợp lệ: tự động mở `session` mới nếu bàn đang trống, hoặc cho phép tham gia chung `session` đang mở (nhiều khách cùng bàn dùng chung 1 hóa đơn).
  - Nếu `token` sai, hết hạn hoặc phiên đã đóng: hiển thị thông báo phiên không hợp lệ và khóa thao tác gọi món.
- **FR-CUST-02 — Trang chủ & Khám phá thực đơn:**
  - Hiển thị danh mục món ăn, thanh tìm kiếm theo từ khóa, bộ lọc theo **Bán chạy**, **Món mới**, **Khoảng giá** và danh sách **Combo ưu đãi**.
  - Hiển thị điểm đánh giá trung bình (1–5 sao) trên thẻ món.
  - Tự động làm mờ và khóa nút chọn đối với món có `isAvailable = false` (Hết hàng) theo thời gian thực.
- **FR-CUST-03 — Tùy chỉnh món ăn (Dish Customization Modal):**
  - Cho phép chọn kích cỡ (**Size S / M / L**), mức **Đường / Đá**, chọn nhiều **Topping** và nhập **Ghi chú riêng cho bếp**.
  - Tự động cộng dồn giá gốc + phụ phí size + phụ phí topping và hiển thị đơn giá/tổng tiền tức thì.
- **FR-CUST-04 — Gọi món trực tiếp (Undo 5 giây) & Gọi thêm đợt:**
  - Khi khách xác nhận gọi món, hệ thống hiển thị thanh/thông báo đếm ngược **Undo 5 giây** cho phép hủy tức thì trước khi chốt đơn xuống bếp.
  - Hết 5 giây (nếu không bấm Hoàn tác), đơn được ghi trực tiếp vào Firestore `orders` gắn với `sessionId` hiện tại.
  - Cho phép khách gọi thêm nhiều đợt (`roundNumber = 1, 2, ...`) cộng dồn vào cùng hóa đơn tổng của phiên bàn; dữ liệu không bị mất khi tải lại trang hoặc tắt trình duyệt.
- **FR-CUST-05 — Theo dõi trạng thái đơn live & Hủy món (`/order/:tableId/status`):**
  - Hiển thị lịch sử các đợt gọi món và tiến độ từng món theo thời gian thực (`PENDING → CONFIRMED → PREPARING → READY → SERVED`).
  - Cho phép khách tự hủy món khi trạng thái vẫn còn `PENDING`; tự động khóa nút hủy ngay khi đơn đã chuyển sang `CONFIRMED` hoặc `PREPARING`.
- **FR-CUST-06 — Gọi hỗ trợ & Yêu cầu thanh toán (Cooldown 60s):**
  - Cung cấp 2 nút thao tác nhanh: **Gọi nhân viên** và **Yêu cầu thanh toán**.
  - Cập nhật trạng thái bàn tức thì lên sơ đồ bàn của Phục vụ/Thu ngân.
  - Áp dụng bộ đếm khóa **cooldown 60 giây** sau mỗi lần bấm để chống spam.
- **FR-CUST-07 — Đánh giá món sau thanh toán (1–5 sao):**
  - Khi phiên bàn chuyển sang trạng thái đã thanh toán (`closed`/`PAID`), hiển thị giao diện mời khách chấm điểm 1–5 sao và viết nhận xét ngắn cho các món đã thưởng thức.
  - Tự động cập nhật điểm đánh giá trung bình và số lượt đánh giá lên thẻ món.
- **FR-CUST-08 — Trợ lý AI gợi ý món & Upsell:**
  - Cho phép khách nhập khẩu vị, dị ứng hoặc ngân sách để nhận gợi ý món phù hợp từ thực đơn còn hàng.
  - Gợi ý món ăn kèm (upsell) dựa trên các món đang có trong phiên bàn hiện tại.
  - Gọi AI thông qua serverless function bảo mật API key; có cơ chế fallback an toàn nếu dịch vụ AI gặp sự cố để không làm gián đoạn luồng đặt món cốt lõi.

### 3.3. Phân hệ Phục vụ (`FR-STAFF`)
- **FR-STAFF-01 — Sơ đồ bàn 4 màu (`/staff/tables`):**
  - Hiển thị danh sách bàn phân nhóm theo khu vực với 4 màu trạng thái trực quan: **Trống**, **Đang phục vụ**, **Gọi hỗ trợ**, **Chờ thanh toán**.
- **FR-STAFF-02 — Duyệt đơn đầu phiên chống đặt từ xa:**
  - Làm nổi bật bàn có đơn đầu phiên đang ở trạng thái `PENDING`.
  - Phục vụ kiểm tra thực tế tại bàn và bấm **Xác nhận đơn (`PENDING → CONFIRMED`)** để kích hoạt phiên và đẩy đơn sang màn hình Bếp, hoặc **Từ chối/Hủy (`CANCELLED`)** nếu là đơn ảo.
- **FR-STAFF-03 — Xử lý yêu cầu hỗ trợ & Xác nhận lên món:**
  - Tiếp nhận và đánh dấu đã xử lý khi khách bấm "Gọi nhân viên" (đưa bàn về lại trạng thái Đang phục vụ).
  - Xem các món Bếp đã báo `READY` và bấm **Đã phục vụ (`READY → SERVED`)** khi mang món ra bàn.
- **FR-STAFF-04 — Chuyển bàn & Gộp bàn:**
  - Hỗ trợ **Chuyển bàn** (di chuyển phiên bàn đang mở sang một bàn trống khác) và **Gộp bàn** (hợp nhất đơn hàng của 2 phiên đang hoạt động vào 1 phiên thanh toán chung) đảm bảo nhất quán dữ liệu.

### 3.4. Phân hệ Bếp / Pha chế — KDS (`FR-KDS`)
- **FR-KDS-01 — Hiển thị phiếu món FIFO & Âm báo (`/kitchen`):**
  - Tự động nhận các phiếu món đã được xác nhận theo thứ tự **FIFO** (đến trước xếp trước), hiển thị rõ: số bàn, thời gian chờ, tên món, size, mức đường/đá, topping và ghi chú đặc biệt.
  - Phát âm thanh thông báo khi có phiếu món mới xuất hiện.
- **FR-KDS-02 — Cập nhật trạng thái 1 chạm:**
  - Hỗ trợ chuyển trạng thái nhanh bằng một chạm: **Bếp nhận (`CONFIRMED`) → Đang làm (`PREPARING`) → Đã xong (`READY`)**.
- **FR-KDS-03 — Bật/tắt nhanh trạng thái Hết món:**
  - Cho phép bếp tắt nhanh trạng thái còn hàng (`isAvailable = false`) của món hết nguyên liệu ngay trên màn hình KDS; thay đổi đồng bộ tức thì sang máy khách.
- **FR-KDS-04 — Bảng tổng hợp Gom mẻ (Batching):**
  - Hiển thị panel tổng hợp tự động đếm số lượng các món giống nhau đang ở hàng chờ (`CONFIRMED`/`PREPARING`) từ nhiều bàn để bếp nấu/pha gộp mẻ giờ cao điểm bằng logic tổng hợp thuần.

### 3.5. Phân hệ Thu ngân — POS (`FR-CASH`)
- **FR-CASH-01 — Xem tổng hóa đơn & Áp dụng ưu đãi (`/cashier`):**
  - Hiển thị danh sách bàn đang mở / chờ thanh toán và chi tiết toàn bộ các đợt món trong phiên (loại trừ món đã `CANCELLED`).
  - Hỗ trợ kiểm tra và áp dụng mã giảm giá (Voucher) hoặc Combo tiết kiệm, tự động tính `subtotal`, `discount` và `totalAmount`.
- **FR-CASH-02 — Thanh toán Tiền mặt & VietQR động:**
  - Hỗ trợ 2 phương thức thanh toán: **Tiền mặt** (hỗ trợ nhập tiền khách đưa, tính tiền thối) và **Chuyển khoản VietQR động** (tự động sinh mã QR theo thông tin ngân hàng trong `store_config`, khớp chính xác số tiền thanh toán và nội dung mã bàn/phiên).
- **FR-CASH-03 — Tách hóa đơn (Split Bill):**
  - Cho phép tách hóa đơn của phiên bàn theo **số người chia đều** hoặc **chọn từng món riêng lẻ** cho nhóm khách thanh toán riêng.
- **FR-CASH-04 — Xem trước & In hóa đơn:**
  - Hiển thị mẫu hóa đơn rõ ràng (tên quán, số bàn, thời gian, danh sách món, giảm giá, tổng tiền) và hỗ trợ in hóa đơn qua trình duyệt.
- **FR-CASH-05 — Xác nhận thu tiền, Đóng phiên & Xoay vòng Token:**
  - Khi Thu ngân xác nhận đã thu đủ tiền: chuyển toàn bộ đơn hợp lệ của phiên sang `PAID`, đóng `session` (`status = closed`), cập nhật trạng thái bàn về **Trống**, đồng thời **sinh `qrToken` mới** cho bàn để vô hiệu hóa mọi link phiên cũ.

### 3.6. Phân hệ Quản lý / Admin (`FR-ADMIN`)
- **FR-ADMIN-01 — Quản lý tài khoản nhân viên (`/admin/users`):**
  - Tạo mới tài khoản nhân viên (Email, mật khẩu khởi tạo, họ tên, vai trò: `staff`, `kitchen`, `cashier`, `admin`), chỉnh sửa vai trò và khóa/mở khóa tài khoản (`isActive`).
- **FR-ADMIN-02 — Quản lý thực đơn (CRUD) & Hết món (`/admin/menu`):**
  - Thêm, sửa, xóa danh mục và món ăn (tên, giá gốc, mô tả, hình ảnh, tùy chọn Size, danh sách Topping, cờ Bán chạy/Món mới).
  - Nút gạt bật/tắt trạng thái Hết hàng (`isAvailable`) đồng bộ tức thì sang thiết bị khách.
- **FR-ADMIN-03 — Quản lý bàn & Sinh mã QR hàng loạt (`/admin/tables`):**
  - Thêm, sửa, xóa bàn ăn theo khu vực và sức chứa.
  - Tự động sinh mã QR chứa đường dẫn `/order/:tableId?token=...` bằng `qrcode.react`; hỗ trợ tải ảnh QR từng bàn hoặc in mã QR hàng loạt.
- **FR-ADMIN-04 — Cấu hình thông tin quán & VietQR (`/admin/settings`):**
  - Cấu hình tên quán, địa chỉ, số điện thoại, ngân hàng (Bank BIN), số tài khoản và tên chủ tài khoản nhận tiền VietQR mà không cần sửa mã nguồn.
- **FR-ADMIN-05 — Báo cáo doanh thu & Thống kê vận hành (`/admin/dashboard`):**
  - Sử dụng `recharts` trực quan hóa dữ liệu thật từ Firestore: doanh thu theo **ngày / tuần / tháng**, **top món bán chạy**, **tỷ trọng phương thức thanh toán** (Tiền mặt vs VietQR) và **tỷ lệ hủy món**.
- **FR-ADMIN-06 — Quản lý Khuyến mãi, Voucher & Combo (`/admin/promotions`):**
  - Tạo, sửa, bật/tắt mã giảm giá (giảm theo `%` hoặc số tiền cố định, giá trị đơn tối thiểu, thời gian hiệu lực, giới hạn lượt dùng) và thiết lập Combo ưu đãi.

### 3.7. Đồng bộ Real-time & Khả năng dự phòng (`FR-SYS`)
- **FR-SYS-01 — Lớp dịch vụ Real-time Firestore:** Sử dụng `onSnapshot` lắng nghe thay đổi của các collection `tables`, `sessions`, `orders`, `menu_items` và cập nhật giao diện trên mọi thiết bị đang kết nối trong dưới 1 giây mà không cần tải lại trang.
- **FR-SYS-02 — Chế độ Fallback Offline (Development):** Duy trì `BroadcastChannel` làm cơ chế dự phòng cho phép kiểm thử đồng bộ đa tab khi phát triển cục bộ chưa kết nối mạng/Firebase.

---

## 4. Quy tắc nghiệp vụ & Vòng đời dữ liệu (Business Rules)

### 4.1. Vòng đời đơn hàng (Order Lifecycle)
```mermaid
stateDiagram-v2
    [*] --> PENDING: Khách gửi món (hết 5s Undo)
    PENDING --> CONFIRMED: Phục vụ duyệt đơn đầu phiên\n(đợt sau tự động xác nhận)
    PENDING --> CANCELLED: Khách tự hủy / Phục vụ từ chối
    CONFIRMED --> PREPARING: Bếp nhấn "Đang làm"
    PREPARING --> READY: Bếp nhấn "Đã xong"
    READY --> SERVED: Phục vụ mang ra bàn
    SERVED --> PAID: Thu ngân xác nhận thanh toán
```

### 4.2. Các quy tắc nghiệp vụ cốt lõi
| Mã | Quy tắc nghiệp vụ |
| :--- | :--- |
| **BR-01** | Nhiều điện thoại quét cùng một mã QR bàn hợp lệ sẽ tự động tham gia chung một `session` và cộng dồn vào cùng một hóa đơn tổng. |
| **BR-02** | Đơn hàng đầu tiên của một `session` bắt buộc có trạng thái `PENDING` và cần Phục vụ duyệt (`CONFIRMED`) để chống đặt món ảo từ xa. |
| **BR-03** | Khách chỉ được tự hủy món khi trạng thái là `PENDING`; khi đơn đã chuyển sang `CONFIRMED` hoặc `PREPARING`, nút hủy bị khóa hoàn toàn. |
| **BR-04** | Mỗi thao tác gọi món của khách đi qua thanh hoàn tác **Undo 5 giây** trước khi chốt vào đơn của phiên bàn. |
| **BR-05** | Món có `isAvailable = false` bị khóa chọn ngay lập tức trên mọi thiết bị khách, nhưng không làm mất các món đã gọi trước đó trong phiên. |
| **BR-06** | Nút "Gọi nhân viên" và "Yêu cầu thanh toán" bị khóa tối thiểu **60 giây** sau mỗi lần kích hoạt để chống spam. |
| **BR-07** | Tổng tiền thanh toán của phiên bàn bằng tổng giá trị các đơn không ở trạng thái `CANCELLED`, trừ đi giá trị khuyến mãi/voucher hợp lệ. |
| **BR-08** | Khi Thu ngân đóng phiên: tất cả đơn hợp lệ chuyển `PAID`, phiên chuyển `closed`, bàn chuyển về **Trống** và hệ thống bắt buộc đổi `qrToken` mới cho bàn đó. |
| **BR-09** | Đánh giá món (1–5 sao) chỉ mở sau khi phiên bàn đã hoàn tất thanh toán. |
| **BR-10** | Phân quyền phải được kiểm soát ở cả 2 lớp: giao diện (`ProtectedRoute`) và cơ sở dữ liệu (**Firestore Security Rules**). |

---

## 5. Mô hình dữ liệu logic (Firestore Collections)

Hệ thống chuẩn hóa **6 collection cốt lõi** (Giai đoạn 1–2) và **2 collection mở rộng** (Giai đoạn 3):

1. **`tables`**: Thông tin bàn ăn (`id`, `name`, `area`, `capacity`, `status`: `empty | serving | calling_staff | request_payment`, `currentSessionId`, `qrToken`, `updatedAt`).
2. **`sessions`**: Phiên ngồi tại bàn (`id`, `tableId`, `tableName`, `status`: `active | closed`, `isVerified`, `startedAt`, `closedAt`, `subtotal`, `discount`, `totalAmount`, `voucherCode`, `paymentMethod`, `guestUids`).
3. **`orders`**: Các đợt gọi món thuộc phiên (`id`, `sessionId`, `tableId`, `tableName`, `roundNumber`, `status`: `PENDING | CONFIRMED | PREPARING | READY | SERVED | PAID | CANCELLED`, `items[]` gồm `itemId`, `name`, `size`, `sugar`, `ice`, `toppings[]`, `note`, `unitPrice`, `quantity`, `createdByUid`, `createdAt`, `updatedAt`).
4. **`menu_items`**: Thực đơn quán (`id`, `name`, `category`, `basePrice`, `sizes[]`, `toppings[]`, `imageUrl`, `description`, `isAvailable`, `isBestSeller`, `isNew`, `ratingAvg`, `ratingCount`, `isCombo`, `comboItems[]`).
5. **`users`**: Hồ sơ & vai trò nhân viên (`uid`, `email`, `displayName`, `role`: `staff | kitchen | cashier | admin`, `isActive`, `createdAt`).
6. **`store_config`**: Cấu hình quán & thanh toán (`storeName`, `address`, `phone`, `bankBin`, `bankAccountNo`, `bankAccountName`, `vietQrTemplate`, `serviceCooldownSeconds`).
7. **`promotions`** *(GĐ3)*: Khuyến mãi & Voucher (`id`, `code`, `type`: `percent | fixed`, `value`, `minOrderAmount`, `validFrom`, `validTo`, `isActive`, `usageLimit`, `usedCount`).
8. **`reviews`** *(GĐ3)*: Đánh giá sau thanh toán (`id`, `sessionId`, `menuItemId`, `rating`, `comment`, `createdAt`).

---

## 6. Yêu cầu phi chức năng (Non-Functional Requirements)

| Nhóm | Mã | Yêu cầu cụ thể |
| :--- | :--- | :--- |
| **Hiệu năng** | **NFR-01** | Thời gian đồng bộ dữ liệu real-time giữa Khách hàng, Phục vụ, Bếp và Thu ngân qua Firestore `onSnapshot` đạt **< 1 giây** trong điều kiện mạng ổn định. |
| **Hiệu năng** | **NFR-02** | Giao diện khách hàng trên di động phản hồi mượt mà, thao tác tìm kiếm/lọc thực đơn tức thì không giật lag. |
| **Bảo mật** | **NFR-03** | Thiết lập **Firestore Security Rules** chặt chẽ theo 5 vai trò: khách không thể sửa giá món, không thể tự đổi trạng thái đơn sang `PAID` hay đọc/sửa dữ liệu cấu hình quán và tài khoản nhân viên. |
| **Bảo mật** | **NFR-04** | API key của Trợ lý AI được lưu hoàn toàn ở biến môi trường phía server (Serverless Function), không lộ trong bundle frontend. |
| **Độ tin cậy** | **NFR-05** | Khi thiết bị mất kết nối mạng tạm thời, ứng dụng tự động đồng bộ lại trạng thái phiên bàn và đơn hàng ngay khi có mạng trở lại. |
| **Độ tin cậy** | **NFR-06** | Trợ lý AI có cơ chế fallback an toàn khi timeout/lỗi API, tuyệt đối không làm treo hay gián đoạn luồng gọi món chính. |
| **Khả dụng (UX)** | **NFR-07** | Giao diện responsive: Mobile-first (1 tay) cho Khách hàng; bố cục nhiều cột trực quan cho KDS, Table Map, Thu ngân và Admin trên Tablet/Desktop. |
| **Chất lượng mã** | **NFR-08** | Mã nguồn tuân thủ cấu trúc phân hệ trong `AGENTS.md`, vượt qua `npm run lint` (`oxlint`) và `npm run build` (`vite build`) không lỗi trước khi merge vào `dev`/`main`. |

---

## 7. Ma trận truy vết theo Master Plan 2026 (Traceability Matrix)

| Giai đoạn | STT | Phân hệ | Hạng mục trong Master Plan | Mã SRS tương ứng |
| :---: | :-: | :--- | :--- | :--- |
| **GĐ 1** | 1 | Hệ thống chung | Khởi tạo dự án, Cấu trúc & Tài liệu chuẩn | Mục 2.1, NFR-08 |
| **GĐ 1** | 2 | Hệ thống chung | Backend Firebase, CSDL & Vòng đời đơn hàng | Mục 4, Mục 5, NFR-03 |
| **GĐ 1** | 3 | Quản lý / Admin | Quản lý tài khoản & Phân quyền 5 Vai trò | FR-AUTH-01..03, FR-ADMIN-01 |
| **GĐ 1** | 4 | Quản lý / Admin | Quản lý thực đơn (CRUD) & Bật/tắt hết món | FR-ADMIN-02, BR-05 |
| **GĐ 1** | 5 | Khách hàng | Quét QR & Phiên bàn (Table Session) | FR-CUST-01, BR-01, BR-02 |
| **GĐ 1** | 6 | Khách hàng | Trang chủ, Khám phá thực đơn & Tùy chỉnh món | FR-CUST-02, FR-CUST-03 |
| **GĐ 1** | 7 | Khách hàng | Gọi món trực tiếp (Undo 5s) & Gọi thêm đợt | FR-CUST-04, BR-04 |
| **GĐ 2** | 8 | Hệ thống chung | Đồng bộ Real-time đa thiết bị (Firestore) | FR-SYS-01, FR-SYS-02, NFR-01 |
| **GĐ 2** | 9 | Quản lý / Admin | Quản lý bàn, Sinh mã QR & Cấu hình quán | FR-ADMIN-03, FR-ADMIN-04 |
| **GĐ 2** | 10 | Khách hàng | Theo dõi đơn live, Hủy món & Gọi hỗ trợ/Tính tiền | FR-CUST-05, FR-CUST-06, BR-03, BR-06 |
| **GĐ 2** | 11 | Phục vụ | Sơ đồ bàn (Table Map) & Xử lý yêu cầu | FR-STAFF-01..04 |
| **GĐ 2** | 12 | Bếp | Màn hình điều phối bếp (KDS) & Gom mẻ | FR-KDS-01..04 |
| **GĐ 2** | 13 | Thu ngân | Màn hình Thu ngân, Thanh toán VietQR & Đóng phiên | FR-CASH-01..05, BR-07, BR-08 |
| **GĐ 3** | 14 | Quản lý / Admin | Báo cáo doanh thu & Thống kê vận hành | FR-ADMIN-05 |
| **GĐ 3** | 15 | Quản lý / Admin | Khuyến mãi, Voucher & Combo ưu đãi | FR-ADMIN-06, FR-CASH-01 |
| **GĐ 3** | 16 | Khách hàng | Đánh giá món sau thanh toán (1–5 sao) | FR-CUST-07, BR-09 |
| **GĐ 3** | 17 | Khách hàng | Trợ lý AI gợi ý món & Upsell theo khẩu vị | FR-CUST-08, NFR-04, NFR-06 |
| **GĐ 3** | 18 | Hệ thống chung | Kiểm thử E2E đa thiết bị & Xử lý ngoại lệ | NFR-05, NFR-07, NFR-08 |
| **GĐ 3** | 19 | Hệ thống chung | Triển khai Production (Deploy) & Chuẩn bị Demo | Mục 2.1 |
