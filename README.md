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

Trang /admin/server-control có các tab Tổng quan, GameServer, Game Client, Backend, Frontend và .env. Chỉ tài khoản admin được truy cập. FE gọi API trên server; build, cấu hình và log được giữ ở VM.

Phần server và hướng dẫn cài đặt nằm ở [server-runtime/README.md](server-runtime/README.md). Chạy npm test để kiểm tra quyền truy cập và cầu nối API; npm run build để kiểm tra bản FE.
