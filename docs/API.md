# Tài liệu API (API Contract)

> **LƯU Ý:** Tài liệu này hiện tại chỉ là bản **demo / nháp khung**, chưa chính thức và không phải nội dung thật của dự án.

> Hiện tại dự án đang sử dụng **Mock Data + `BroadcastChannel`** tại `src/api/client.js`. Tài liệu này định nghĩa các endpoint chuẩn để tích hợp Backend sau này.

## Base URL
- Development: `VITE_API_URL` (cấu hình trong `.env`)

## 1. Authentication
- `POST /api/auth/login` — Đăng nhập (`username`, `password`) -> Trả về `user` (`id`, `name`, `role`) & `token`.
- `POST /api/auth/logout` — Đăng xuất.

## 2. Menu & Categories
- `GET /api/categories` — Lấy danh sách danh mục món.
- `GET /api/menu` — Lấy danh sách món ăn/đồ uống (hỗ trợ query `?category=...`).
- `POST /api/menu` — Thêm món mới *(Admin)*.
- `PATCH /api/menu/:id` — Cập nhật thông tin / trạng thái còn món *(Admin)*.
- `DELETE /api/menu/:id` — Xóa món *(Admin)*.

## 3. Tables & QR
- `GET /api/tables` — Lấy danh sách bàn và trạng thái hiện tại.
- `POST /api/tables` — Tạo bàn mới *(Admin)*.
- `PATCH /api/tables/:id` — Cập nhật thông tin hoặc trạng thái bàn *(Staff / Admin)*.

## 4. Orders
- `GET /api/orders` — Lấy danh sách đơn hàng (lọc theo `tableId` hoặc `status`).
- `POST /api/orders` — Khách hàng gửi đơn mới từ bàn.
- `PATCH /api/orders/:id/status` — Cập nhật trạng thái đơn hàng (`pending` | `preparing` | `ready` | `served` | `paid` | `cancelled`).

## 5. Realtime Events (`BroadcastChannel` / WebSocket)
| Event | Payload | Mô tả |
| :--- | :--- | :--- |
| `ORDER_CREATED` | `Order` object | Phát khi khách gửi đơn mới xuống bếp |
| `ORDER_UPDATED` | `{ orderId, status }` | Phát khi Bếp hoặc Thu ngân đổi trạng thái đơn |

