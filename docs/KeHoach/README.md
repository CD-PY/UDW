# Mẫu Kế Hoạch Tính Năng (Plan Template)

Trước khi code tính năng mới, tạo file `docs/KeHoach/<ten-tinh-nang>.md` theo mẫu sau:

```markdown
# Kế hoạch: <Tên tính năng>

- **Người thực hiện:** <Tên thành viên>
- **Nhánh Git:** `feat/<ten-nhanh>`
- **Vai trò liên quan:** Khách hàng / Phục vụ / Bếp / Thu ngân / Admin

## 1. Mục tiêu
Mô tả ngắn gọn tính năng giải quyết vấn đề gì.

## 2. Các file dự kiến sửa / tạo
- `src/pages/...`
- `src/store/...`

## 3. Tiêu chí kiểm tra (Verify)
- [ ] Giao diện hiển thị đúng trên Mobile & Desktop
- [ ] `npm run build` thành công không lỗi
```
