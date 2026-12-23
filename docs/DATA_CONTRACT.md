# Hợp đồng dữ liệu (Data Contract — SRS V1.1)

**Nguồn chuẩn:** Hợp nhất theo `UDW_SRS_V1_1.docx` (Chương 10 & Chương 11)  
**CSDL:** Firebase Firestore (6 collection lõi + `reviews` cho tính năng Could)

---

## 1. Enum Constants (`UPPER_SNAKE`)

```js
export const ROLES = {
  CUSTOMER: 'CUSTOMER', // Vai trò logic (Anonymous Auth), không lưu trong users
  STAFF: 'STAFF',       // Nhân viên (gộp Phục vụ & Thu ngân)
  KITCHEN: 'KITCHEN',
  ADMIN: 'ADMIN',
};

export const TABLE_STATUS = {
  AVAILABLE: 'AVAILABLE',
  OCCUPIED: 'OCCUPIED',
  ASSISTANCE: 'ASSISTANCE',
  PAYMENT_REQUESTED: 'PAYMENT_REQUESTED',
};

export const SERVICE_REQUEST = {
  CALL_STAFF: 'CALL_STAFF',
  REQUEST_PAYMENT: 'REQUEST_PAYMENT',
};

export const SESSION_STATUS = {
  OPEN: 'OPEN',
  CLOSED: 'CLOSED',
};

export const ITEM_STATUS = {
  PENDING: 'PENDING',
  CONFIRMED: 'CONFIRMED',
  PREPARING: 'PREPARING',
  READY: 'READY',
  SERVED: 'SERVED',
  PAID: 'PAID',
  CANCELLED: 'CANCELLED',
};

export const PAYMENT_METHOD = {
  CASH: 'CASH',
  VIETQR: 'VIETQR',
  MIXED: 'MIXED',
};

export const DISCOUNT_TYPE = {
  PERCENT: 'PERCENT',
  AMOUNT: 'AMOUNT',
};

export const KDS_TOUCH_MODE = {
  ONE_TAP: 'ONE_TAP',
  TWO_TAP: 'TWO_TAP',
};

export const KITCHEN_STATION = {
  DRINK: 'DRINK',
  KITCHEN: 'KITCHEN',
};
```

---

## 2. Schemas 6 Collection lõi (Firestore)

### 2.1. `tables/{tableId}`
| Trường | Kiểu | Ghi chú |
| :--- | :--- | :--- |
| `id` (khóa) | `string` | Mã bàn (VD: `T01`) |
| `name`, `area` | `string` | Tên bàn, khu vực |
| `capacity` | `number` | Số chỗ ngồi |
| `status` | `TableStatus` | Tính lại từ `pendingRequests` |
| `activeSessionId` | `string \| null` | Phiên đang mở |
| `currentToken` | `string` | Token trong URL QR; xoay mới khi đóng phiên |
| `mergedIntoTableId` | `string \| null` | Có giá trị khi bàn bị gộp vào bàn chính |
| `pendingRequests` | `ServiceRequest[]` | `CALL_STAFF`, `REQUEST_PAYMENT` |
| `lastCallStaffAt`, `lastPaymentRequestAt` | `timestamp \| null` | Dùng kiểm tra cooldown 60s |
| `updatedAt` | `timestamp` | Thời điểm cập nhật |

### 2.2. `sessions/{sessionId}`
| Trường | Kiểu | Ghi chú |
| :--- | :--- | :--- |
| `id` (khóa), `tableId`, `tableName` | `string` | `tableName` lưu kèm để hiển thị/in hóa đơn |
| `token` | `string` | Token của bàn lúc mở phiên |
| `status` | `SessionStatus` | `OPEN` \| `CLOSED` |
| `openedAt`, `closedAt`, `lastActivityAt` | `timestamp` | `lastActivityAt` phục vụ `BR-10` |
| `guestUids` | `string[]` | UID ẩn danh của khách trong phiên |
| `isFirstOrderConfirmed` | `boolean` | Theo `BR-01` |
| `batchCounter` | `number` | Tăng trong transaction để `batchNumber` không trùng |
| `subtotal`, `discountAmount`, `totalAmount` | `number` | `totalAmount = subtotal - discountAmount` |
| `voucherCode` | `string \| null` | Mã giảm giá đã áp dụng |
| `paymentMethod` | `PaymentMethod \| null` | `CASH` \| `VIETQR` \| `MIXED` \| `null` |
| `payments` | `Array<{ label, amount, method }>` | Chi tiết từng phần tách bill |
| `closedByUid` | `string \| null` | UID người đóng phiên |

### 2.3. `orders/{orderId}`
| Trường | Kiểu | Ghi chú |
| :--- | :--- | :--- |
| `id` (khóa), `sessionId`, `tableId`, `tableName` | `string` | Định danh đợt gọi món |
| `batchNumber` | `number` | Thứ tự đợt trong phiên |
| `createdByUid` | `string` | UID khách tạo đợt (Rules cho phép tự hủy `PENDING`) |
| `items` | `Array<OrderItem>` | `{ itemKey (uuid), menuItemId, name, unitPrice, size, sugar, ice, toppings: [{name, price}], note, qty, status (ItemStatus), cancelReason }` |
| `activeStatuses` | `ItemStatus[]` | Tập trạng thái đang hoạt động (`PENDING`, `CONFIRMED`, `PREPARING`, `READY`) để KDS/Staff truy vấn |
| `createdAt`, `updatedAt` | `timestamp` | `createdAt` dùng sắp xếp FIFO |

### 2.4. `menu_items/{menuItemId}`
| Trường | Kiểu | Ghi chú |
| :--- | :--- | :--- |
| `id` (khóa), `categoryId`, `name`, `description`, `image` | `string` | `image` là URL |
| `station` | `KitchenStation` | `DRINK` \| `KITCHEN`; dùng khi bật lọc trạm KDS (bỏ trống sẽ suy ra từ danh mục) |
| `price` | `number` | Giá gốc; size cộng thêm qua `sizes[].extraPrice` |
| `isAvailable`, `isBestSeller`, `isNew`, `isCombo` | `boolean` | `isAvailable` khóa/mở món real-time |
| `sizes` | `Array<{ name, extraPrice }>` | Tùy chọn kích cỡ |
| `toppings` | `Array<{ name, price }>` | Tùy chọn topping |
| `comboItems` | `Array<{ menuItemId, qty }>` | Chỉ dùng khi `isCombo = true` |
| `ratingAvg`, `ratingCount` | `number` | Cập nhật bởi `ADMIN` (`FR-12.3`) |

### 2.5. `users/{uid}`
| Trường | Kiểu | Ghi chú |
| :--- | :--- | :--- |
| `uid` (khóa) | `string` | Firebase Auth UID |
| `email`, `displayName` | `string` | Thông tin nhân viên |
| `role` | `Role` | `STAFF`, `KITCHEN`, `ADMIN` |
| `isActive` | `boolean` | Rules và `ProtectedRoute` đều kiểm tra |
| `createdAt` | `timestamp` | Ngày tạo |

### 2.6. `store_config` (2 tài liệu: `public` và `private`)
- **`store_config/public`** *(đọc: mọi người; ghi: `ADMIN`)*: `storeName`, `address`, `phone`, `categories: [{ id, name, sortOrder }]`, `serviceCooldownSeconds` (mặc định `60`), `idleWarningMinutes` (mặc định `120`), `kitchenConfig: { touchMode: 'TWO_TAP' | 'ONE_TAP', enableStations: boolean, enableBatching: boolean, warnMinutes: 5, criticalMinutes: 7 }`.
- **`store_config/private`** *(đọc: `STAFF`, `ADMIN`; ghi: `ADMIN`)*: `bankId`, `accountNo`, `accountName`, `vietQrTemplate`, `vouchers: [{ code, discountType, discountValue, minOrder, expiresAt, isActive }]`.
