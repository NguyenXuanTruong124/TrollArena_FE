# React + Vite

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

To test a local BE instead, run `npm run dev` with
`DEV_API_TARGET=http://localhost:3000`. Login and management will both use that BE.
That BE needs the new management module and access to its private agent. The old
`DEV_SERVER_MANAGER_API_TARGET` setting is no longer used, to avoid mixing users
or sessions from different backends.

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
