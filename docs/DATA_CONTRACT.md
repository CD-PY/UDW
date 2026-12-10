# Hợp đồng dữ liệu (Data Contract)

> **LƯU Ý:** Tài liệu này hiện tại chỉ là bản **demo / nháp khung**, chưa chính thức và không phải nội dung thật của dự án.

Tài liệu này mô tả cấu trúc dữ liệu dùng chung trong `src/data/mockData.js` và `src/store/`.

## 1. Enum Constants
- **`ROLES`**: `'admin' | 'staff' | 'kitchen'`
- **`ORDER_STATUS`**: `'pending' | 'preparing' | 'ready' | 'served' | 'paid' | 'cancelled'`
- **`TABLE_STATUS`**: `'available' | 'occupied' | 'reserved'`

## 2. Entity Schemas

### User
```json
{
  "id": "u1",
  "username": "admin",
  "name": "Quản trị viên",
  "role": "admin"
}
```

### MenuItem
```json
{
  "id": "m1",
  "name": "Cà phê Sữa Đá",
  "category": "coffee",
  "price": 29000,
  "available": true,
  "image": "https://...",
  "description": "Mô tả ngắn"
}
```

### Table
```json
{
  "id": "1",
  "name": "Bàn 01",
  "capacity": 2,
  "area": "Tầng 1",
  "status": "occupied"
}
```

### Order & OrderItem
```json
{
  "id": "ORD-1001",
  "tableId": "1",
  "tableName": "Bàn 01",
  "status": "preparing",
  "createdAt": "2026-12-10T01:00:00.000Z",
  "items": [
    {
      "id": "m1",
      "name": "Cà phê Sữa Đá",
      "price": 29000,
      "quantity": 2,
      "note": "Ít đá"
    }
  ]
}
```

