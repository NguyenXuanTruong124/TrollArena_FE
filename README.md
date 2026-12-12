# React + Vite

Use Node supported by the installed Vite version: `^20.19.0 || >=22.12.0`.
Both the local BE and FE must be running; this branch's `npm run dev` targets BE local.

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.


## Server Control through the native BE API

This FE branch uses the NestJS API added by BE `fix/api-server` (merged into BE
`develop` at `fd12671`). All management routes use the **same API origin and
session as login**. No agent URL or independent management origin is sent by FE.

For a local FE connected to the existing VM:

```sh
npm ci
npm run dev:vm
```

Open the Vite URL (normally `http://localhost:5173`), sign out of any old local
session, then sign in with a **VM admin account** and open `/admin/server-control`.
`dev:vm` sends all APIs to `https://api-capstone-mini.kaelvercula.me`, ignoring
stale local BE settings. Optional `DEV_VM_API_TARGET` changes that origin.

On this branch `npm run dev` (also `npm run dev:local`) runs against local BE.
It sends all APIs to `http://127.0.0.1:3000` (optional `DEV_LOCAL_API_TARGET`
overrides the port). The local BE must use its `fix/local-BE-FE` branch and set
`SERVER_MANAGER_REMOTE_URL`, `SERVER_MANAGER_REMOTE_USERNAME`, and
`SERVER_MANAGER_REMOTE_PASSWORD` in its private environment. Use a VM admin
account for those server-side settings and a local admin account in the browser.
The two BE JWT secrets/databases can differ. Never put the VM password in FE.

The local BE authenticates the local admin, then makes a separate authenticated
management request through the public VM BE. Agent 8787 stays private. Other
business APIs stay on the local BE. Overview displays the remote VM destination;
build/deploy actions affect that VM even when FE runs on localhost.
See BE `docs/LOCAL-BE-FE.md` for setup and troubleshooting.

To select another local BE port, set `DEV_LOCAL_API_TARGET=http://127.0.0.1:3001`
and restart FE. Login and management will both use that BE.
That BE needs a local agent or the optional remote management settings. The old
`DEV_SERVER_MANAGER_API_TARGET` setting is no longer used, to avoid mixing users
or sessions from different backends.

The local proxy preserves the browser's Origin. The local BE must allow
`http://localhost:5173` and/or `http://127.0.0.1:5173` in `FRONTEND_URL`.
The BE port itself is not a frontend origin. No wildcard CORS is required.
Use `npm run dev:vm` explicitly when only FE is local and all APIs should use VM.

Production builds use `VITE_API_BASE_URL` for both login and management.
Set it to the public BE origin without `/api`, then rebuild FE.
Never use the FE website URL, agent port 8787 or a private VM IP as the public API.

## BE deployment prerequisite

Merging BE code does not update the VM. Build/deploy the updated BE, confirm
`/api/admin/server-manager/*` appears in BE Swagger, then migrate the existing
public gateway from its legacy interception to normal BE forwarding. The old
VM gateway remains compatible during migration, but a successful public request
through it alone does not prove the new NestJS controller was deployed.
See the BE repository's `docs/server-manager-api.md` for deployment/routing steps.
The `server-runtime` folder in this FE repository is legacy compatibility tooling;
it is not needed in a new deployment of the native BE API.

Run `npm test` and `npm run build` to verify the FE contract and dev routing.
