# Quy tắc nghiệp vụ (Business Rules)

> **LƯU Ý:** Tài liệu này hiện tại chỉ là bản **demo / nháp khung**, chưa chính thức và không phải nội dung thật của dự án.

## 1. Quy tắc Phiên bàn & Gọi món (Customer)
- **BR-01:** Khách hàng truy cập trực tiếp qua đường dẫn `/order/:tableId` từ mã QR tại bàn mà không cần đăng nhập tài khoản.
- **BR-02:** Mỗi đơn hàng được gắn với `tableId` cụ thể và khởi tạo ở trạng thái `pending`.
- **BR-03:** Khách hàng có thể gọi thêm nhiều lượt món trong cùng một phiên ngồi tại bàn; mỗi lượt gửi tạo một đơn hàng mới gắn với bàn đó.

## 2. Quy tắc Bếp / Pha chế (Kitchen KDS)
- **BR-04:** Luồng chuyển trạng thái hợp lệ tại bếp:
  `pending` (Chờ xác nhận) → `preparing` (Đang pha chế) → `ready` (Sẵn sàng phục vụ) → `served` (Đã lên món).
- **BR-05:** Màn hình KDS chỉ hiển thị các đơn chưa hoàn tất phục vụ (`pending`, `preparing`, `ready`).

## 3. Quy tắc Thu ngân & Thanh toán (Staff POS)
- **BR-06:** Tổng tiền thanh toán của một bàn là tổng giá trị tất cả các đơn hàng thuộc bàn đó chưa ở trạng thái `paid` hoặc `cancelled`.
- **BR-07:** Khi Thu ngân xác nhận thanh toán, toàn bộ đơn hàng đang mở của bàn chuyển sang `paid`.

## 4. Quy tắc Phân quyền (Authorization)
- **BR-08:** `admin` có quyền truy cập toàn bộ các phân hệ (`/admin`, `/staff`, `/kitchen`).
- **BR-09:** `staff` chỉ truy cập được `/staff`.
- **BR-10:** `kitchen` chỉ truy cập được `/kitchen`.

