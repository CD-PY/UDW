# Quy trình Làm việc Nhóm (Team Workflow)

> **Mục tiêu:** Đơn giản, dễ nhớ, không giẫm chân nhau, giúp cả 3 thành viên (**Châu Tuấn Kiệt**, **Nguyễn Văn Hiếu**, **Trần Nhật Tân**) luôn biết chính xác mình cần làm gì tiếp theo và merge code nhanh chóng.

---

## 1. Luồng tổng thể (Issue → Code → PR → Merge)

```mermaid
flowchart LR
    A[1. Nhận Issue] --> B[2. Kéo dev & Tách nhánh feat/*]
    B --> C[3. Code đúng phạm vi file]
    C --> D[4. Chạy lint & build]
    D --> E[5. Mở PR vào dev]
    E --> F[6. Review nhanh & Merge]
    F --> G[Cuối giai đoạn: Merge dev -> main]
```

---

## 2. Quy trình 6 bước cho mỗi Task / Issue

### Bước 1: Nhận Issue trên GitHub
- Vào mục **Issues** trên `https://github.com/CD-PY/UDW/issues`, chọn Issue được giao có trạng thái chưa làm (ưu tiên Issue không bị chặn phụ thuộc).
- Đọc nhanh 3 mục trong Issue trước khi đụng vào code:
  1. **Checklist triển khai** (làm những gì).
  2. **Phạm vi file được sửa** (để không đụng file người khác).
  3. **Tiêu chí hoàn thành (DoD)** (test gì trước khi báo xong).

### Bước 2: Cập nhật `dev` và tách nhánh riêng
Luôn tách nhánh từ `dev` mới nhất để tránh xung đột:
```bash
git checkout dev
git pull origin dev
git checkout -b feat/<ten-ngan-theo-issue>
```
*(Ví dụ: `feat/auth-roles`, `feat/customer-menu`, `feat/admin-menu-crud`)*

### Bước 3: Code đúng chuẩn dự án
- Tuân thủ tuyệt đối tên trường và enum `UPPER_SNAKE` trong `docs/DATA_CONTRACT.md` và quy tắc trong `docs/BUSINESS_RULES.md`.
- Nếu cần dùng AI Agent hỗ trợ, trỏ thẳng tới Issue tương ứng và nhắc bám theo `AGENTS.md`.
- **Không ngồi chờ nhau:** Nếu phần Firestore chưa xong, dựng giao diện trước bằng `src/data/mockData.js`, sau đó nối dữ liệu thật ở Issue tiếp theo.

### Bước 4: Kiểm tra bắt buộc trước khi Commit
Chạy 2 lệnh sau và đảm bảo **0 lỗi, 0 cảnh báo**:
```bash
npm run lint
npm run build
```
Kiểm tra lại từng dòng trong mục **DoD** của Issue trên trình duyệt (đặc biệt bật DevTools Mobile `375px` nếu làm phân hệ Khách hàng).

### Bước 5: Commit gọn & Push lên GitHub
Dùng tiền tố ngắn gọn để dễ tra lịch sử:
- `feat:` thêm tính năng mới
- `fix:` sửa lỗi
- `docs:` cập nhật tài liệu
- `chore:` cấu hình, cài thư viện

```bash
git add <cac-file-da-sua>
git commit -m "feat: add dish customization modal with live price calculation"
git push -u origin feat/<ten-ngan-theo-issue>
```

### Bước 6: Mở Pull Request (PR) vào `dev` & Merge
1. Tạo PR từ nhánh `feat/*` → **`dev`** (tuyệt đối **không** mở thẳng vào `main`).
2. Trong mô tả PR ghi `Closes #<số-issue>` để GitHub tự đóng Issue khi merge.
3. Nhắn lên nhóm để **1 thành viên khác review nhanh (≤ 5 phút)** các ý sau:
   - Không sửa nhầm file phân hệ của người khác.
   - Đúng enum/schema `docs/DATA_CONTRACT.md`.
   - Build & lint sạch.
4. **Merge (Squash and merge)** vào `dev` và xóa nhánh `feat/*` sau khi merge.

---

## 3. Bốn quy tắc vàng để KHÔNG bị Conflict Git

1. **Khóa nhánh `main` và `dev`:** Không code trực tiếp trên `main` hay `dev`. Mọi thay đổi đều đi qua nhánh `feat/*` + PR.
2. **Ai giữ thư mục nào, chỉ sửa thư mục đó:**
   - `src/pages/customer/` & `src/pages/staff/` (gộp Phục vụ & Thu ngân) → Trần Nhật Tân
   - `src/pages/auth/`, `src/pages/kitchen/`, `src/pages/admin/MenuManagerPage.jsx`, `UserManagerPage.jsx` → Nguyễn Văn Hiếu
   - `src/config/firebase.js`, `firestore.rules`, `src/pages/admin/QRTableManagerPage.jsx`, `AdminDashboardPage.jsx`, `SettingsPage.jsx`, `PromotionsPage.jsx` → Châu Tuấn Kiệt
3. **File dùng chung (`src/api/*`, `src/data/*`, `src/store/*`, `src/routes/*`, `src/components/*`):** Báo 1 câu trên nhóm trước khi sửa, làm PR nhỏ và merge vào `dev` sớm trong ngày để mọi người `git pull origin dev`.
4. **Không đẩy file bí mật / file Office:** Tuyệt đối không push `.env`, API key, hay các file `.xlsx` / `.docx` (đã chặn sẵn trong `.gitignore`).

---

## 4. Nhịp đồng bộ nhanh của nhóm

- **Hằng ngày (nhắn 3 dòng trên nhóm chat, mất 1 phút):**
  - *Hôm nay làm Issue nào:* `#...`
  - *Đã xong / sắp merge PR nào:* `#...`
  - *Có đang bị kẹt chỗ nào không:* `Không / Cần ...`
- **Cuối mỗi Giai đoạn (Mốc M1 → M2 → M3):**
  - Cả nhóm chạy test nhanh các luồng chính trên `dev`.
  - Khi `dev` chạy ổn định không lỗi → Merge `dev` sang `main` để chốt bản chạy demo an toàn.

---

## 5. Mẫu mô tả Pull Request (Copy-paste nhanh)

```markdown
Closes #<số-issue>

### Đã làm
- [ ] ...
- [ ] ...

### Kiểm tra trước khi merge
- [ ] `npm run lint` — 0 lỗi
- [ ] `npm run build` — thành công
- [ ] Đã test tay theo đúng DoD trong Issue
```

