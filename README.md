# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.


## Điều khiển server trong VM

Chạy local: npm ci, sao chép .env.example thành .env, rồi npm run dev.
Mở URL Vite hiển thị (localhost hoặc 127.0.0.1 đều dùng được).
Vite chuyển tiếp /api tới VITE_API_BASE_URL; nếu chưa cấu hình thì dùng BE public
https://api-capstone-mini.kaelvercula.me. Muốn dùng BE trên máy dev, đặt
DEV_API_TARGET=http://localhost:3000 trong .env rồi khởi động lại npm run dev.
DEV_API_TARGET chỉ áp dụng khi chạy local; bản production vẫn dùng VITE_API_BASE_URL.
Trang điều khiển VM yêu cầu API trên VM đã có server-runtime và tài khoản admin;
BE local chưa cài phần này vẫn đăng nhập/gọi API thường được nhưng không điều khiển VM.

Trang /admin/server-control có các tab Tổng quan, GameServer, Game Client, Backend, Frontend và .env. Chỉ tài khoản admin được truy cập. FE gọi API trên server; build, cấu hình và log được giữ ở VM.

Phần server và hướng dẫn cài đặt nằm ở [server-runtime/README.md](server-runtime/README.md). Chạy npm test để kiểm tra quyền truy cập và cầu nối API; npm run build để kiểm tra bản FE.
