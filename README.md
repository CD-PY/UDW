# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.


## Cài đặt Firebase & Tạo tài khoản ADMIN đầu tiên (Issue #2)

1. Sao chép `.env.example` thành `.env` và điền đầy đủ thông tin Firebase Project (`VITE_FIREBASE_*`).
2. Chạy script đẩy dữ liệu mẫu (6 bàn, 12 món, `store_config/public` & `store_config/private`):
   ```bash
   node scripts/seed.js
   ```
3. **Tạo tài khoản `ADMIN` đầu tiên:**
   - Vào **Firebase Console → Authentication → Users → Add user**, tạo tài khoản với email & mật khẩu (lấy `User UID`).
   - Vào **Firestore Database → `users`**, tạo document có **Document ID = `User UID`** vừa tạo với các trường:
     ```json
     {
       "name": "Quản trị viên",
       "email": "admin@totale.vn",
       "role": "ADMIN",
       "isActive": true
     }
     ```
