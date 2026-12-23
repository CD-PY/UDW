# Quy tắc nghiệp vụ (Business Rules — SRS V1.1)

**Nguồn chuẩn:** Hợp nhất theo `UDW_SRS_V1_1.docx` (Chương 7)

---

## 1. Danh sách Quy tắc nghiệp vụ (`BR-01` → `BR-10`)

- **BR-01 (Phiên bàn & Chống đơn ảo):**
  - Mỗi bàn có `tableId` và `currentToken` riêng trong URL QR. Nhiều khách cùng bàn dùng chung một `session`.
  - Đợt gọi đầu tiên của phiên ở trạng thái `PENDING` cho đến khi `STAFF` hoặc `ADMIN` xác nhận (món chuyển `CONFIRMED`, đặt `isFirstOrderConfirmed = true`) hoặc từ chối kèm lý do (`CANCELLED`).
  - Sau khi `isFirstOrderConfirmed = true`, các đợt gọi tiếp theo đi thẳng vào `CONFIRMED`.

- **BR-02 (Gọi món trực tiếp & Undo 5 giây):**
  - Không dùng giỏ hàng truyền thống. Nhấn **"Gọi món"** hiển thị thanh **Undo 5 giây**; nếu bấm Undo hoặc đóng/tải lại trang trong 5 giây thì không ghi dữ liệu lên máy chủ.
  - Hết 5 giây mới tạo đợt (`orders`) với `batchNumber` tăng dần trong transaction.
  - `unitPrice` là giá một phần (đã gồm size và topping) được chốt tại thời điểm gửi; đổi giá menu sau đó không ảnh hưởng đơn cũ.

- **BR-03 (Vòng đời món):**
  - `PENDING` → `CONFIRMED` → `PREPARING` → `READY` → `SERVED` → `PAID`, hoặc `CANCELLED` (khi bật chế độ KDS 1 chạm `touchMode = ONE_TAP`, có thể đi thẳng `CONFIRMED` → `READY`).
  - Ngoại lệ hoàn tác duy nhất: `KITCHEN` hoặc `ADMIN` được kéo món ở mục **Vừa xong** từ `READY` về `PREPARING` (hoặc `CONFIRMED` ở chế độ `ONE_TAP`) khi Phục vụ chưa đánh dấu `SERVED`.
  - Ngoài ngoại lệ trên, không chuyển ngược trạng thái; trường hợp sửa sai do `ADMIN` thực hiện bằng cách hủy và gọi lại.

- **BR-04 (Chính sách hủy món):**
  - `CUSTOMER` chỉ tự hủy món của chính mình (`createdByUid`) khi còn `PENDING`.
  - `STAFF` / `ADMIN` có thể từ chối món `PENDING` (bắt buộc lý do).
  - Từ `CONFIRMED` đến `READY`, chỉ `KITCHEN` hoặc `ADMIN` được hủy, bắt buộc có `cancelReason`, khách nhìn thấy lý do.
  - Từ `SERVED` trở đi không được hủy.

- **BR-05 (Hết món & Chống spam):**
  - `isAvailable = false` khóa ngay nút chọn món trên mọi máy khách; món đã nằm trong đơn không bị tự hủy.
  - Nút **Gọi nhân viên** (`CALL_STAFF`) và **Yêu cầu thanh toán** (`REQUEST_PAYMENT`) có cooldown `serviceCooldownSeconds` (mặc định 60 giây) tính riêng từng nút, lưu ở `tables` (`lastCallStaffAt`, `lastPaymentRequestAt`) và được Firestore Rules kiểm tra để F5 hoặc đổi thiết bị không vượt qua được.

- **BR-06 (Đóng phiên & Khóa mã cũ):**
  - Khi Nhân viên (`STAFF`) hoặc `ADMIN` xác nhận thanh toán: `session.status = CLOSED`, `table.status = AVAILABLE`, sinh mới `currentToken`, các món `SERVED` → `PAID`.
  - Khách còn mở trang chỉ xem được ở chế độ chỉ đọc và thấy màn hình cảm ơn.

- **BR-07 (Chuyển bàn & Gộp bàn):**
  - **Chuyển bàn X → Y** (Y phải `AVAILABLE`): phiên đổi `tableId`/`tableName`, Y nhận trạng thái và `activeSessionId` của X, X về `AVAILABLE` và xoay `currentToken`, `tableName` của các đợt được cập nhật.
  - **Gộp bàn B vào A:** B đặt `mergedIntoTableId = A` và `activeSessionId = phiên của A`; quét QR của B vào thẳng phiên A. Chỉ gộp khi B đang `AVAILABLE` hoặc đã chuyển hết đơn sang phiên A. Khi A đóng phiên thì B tự về `AVAILABLE`, xóa `mergedIntoTableId`, xoay token.

- **BR-08 (Thanh toán & Tách bill):**
  - Tổng các phần tách (`payments[]`) phải bằng `totalAmount` của phiên. Mỗi phần ghi rõ `method` (`CASH` hoặc `VIETQR`).
  - Món `CANCELLED` không tính tiền.
  - Chỉ được đóng phiên khi mọi món đang ở `SERVED` hoặc `CANCELLED`; `ADMIN` có quyền ép đóng, khi đó các món còn lại bị hủy với lý do `"Đóng phiên cưỡng bức"`.
  - VietQR chỉ sinh mã động; Thu ngân phải xác nhận đã nhận tiền thủ công.

- **BR-09 (Voucher — Should):**
  - Mỗi phiên áp dụng tối đa 1 mã. Hợp lệ khi `isActive = true`, chưa quá `expiresAt` và `subtotal >= minOrder`.
  - `discountType`: `PERCENT` (0–100) hoặc `AMOUNT`; `discountAmount <= subtotal`; số tiền là số nguyên VND, làm tròn xuống; `totalAmount = subtotal - discountAmount >= 0`.

- **BR-10 (Phiên không hoạt động):**
  - `lastActivityAt` cập nhật khi có đợt mới, đổi trạng thái hoặc yêu cầu hỗ trợ.
  - Sau `idleWarningMinutes` (mặc định 120 phút), sơ đồ bàn hiển thị cảnh báo phiên treo; không tự đóng, Nhân viên (`STAFF`) hoặc `ADMIN` đóng thủ công.

---

## 2. Quy tắc ưu tiên trạng thái bàn (`TableStatus`)
Trạng thái bàn luôn được tính lại từ mảng `pendingRequests`:
1. Có `REQUEST_PAYMENT` → `PAYMENT_REQUESTED`.
2. Không có `REQUEST_PAYMENT`, có `CALL_STAFF` → `ASSISTANCE`.
3. `pendingRequests` rỗng và có `activeSessionId` → `OCCUPIED`.
4. Ngược lại → `AVAILABLE`.
