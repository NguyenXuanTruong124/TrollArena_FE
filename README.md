# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.


## Server Control from a local FE

Run `npm ci`, then `npm run dev:vm` and open the URL printed by Vite
(normally `http://localhost:5173`). Sign in with an **admin account on the VM**
and open `/admin/server-control`.

This mode sends login and all API requests to `https://api-capstone-mini.kaelvercula.me`.
Existing `.env` settings pointing to a local BE do not affect this mode.
After switching from a local BE, sign out and sign in again: a local BE token may
not identify an administrator on the VM.

`npm run dev` still supports application development against a local BE using
`DEV_API_TARGET=http://localhost:3000`. Management requests under
`/api/admin/server-manager` use the VM separately; they require a session accepted
by the VM. Use `dev:vm` for the complete VM admin workflow.

Optional server-side Vite settings:

- `DEV_SERVER_MANAGER_API_TARGET`: management API origin in normal dev mode.
- `DEV_VM_API_TARGET`: origin for **all** API requests in `dev:vm` mode.

Restart Vite after changing these settings. Production builds continue to use
`VITE_API_BASE_URL`; these dev settings do not change production or the VM agent.
No browser request should target `127.0.0.1:8787` or the VM's private LAN address.

The VM gateway/agent must be running. Authentication and admin authorization remain
on the VM. No deployment files or server credentials are stored in the local FE.
See [server-runtime/README.md](server-runtime/README.md) for VM installation.
Run `npm test` and `npm run build` to verify changes.
