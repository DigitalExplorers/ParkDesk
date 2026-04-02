# Parking Software

[![Live Production](https://img.shields.io/badge/Live-Production-brightgreen)](https://parkdesk.app)

Open-source monorepo for managing parking operations: tenants, spots, reservations, billing, and reporting. The stack is a **GraphQL API** (Node.js, Express, Apollo, Prisma, PostgreSQL) and a **React** SPA (Vite, TypeScript, shadcn/ui).

Licensed under the [MIT License](LICENSE).

## Contributing

- [CONTRIBUTING.md](CONTRIBUTING.md) — workflow, branches, and PR expectations  
- [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)  
- [SECURITY.md](SECURITY.md) — please report vulnerabilities privately  

## Repository layout

| Path        | Description                                      |
| ----------- | ------------------------------------------------ |
| `backend/`  | GraphQL API, Prisma schema, migrations, seeds    |
| `frontend/` | Vite + React app                                 |

## Prerequisites

- **Node.js** `>= 20.19.0` and **npm** `>= 10` (see root `package.json` `engines`). With [nvm](https://github.com/nvm-sh/nvm): `nvm use` (uses `.nvmrc`).
- **Docker** (recommended) to run PostgreSQL locally, or your own Postgres 16+ reachable at the URL in `backend/.env`.

## Local setup (simple)

Run everything from the **repository root**:

1) Install dependencies  
2) Copy env templates  
3) Start Postgres (Docker)  
4) Run DB migrations (Prisma)  
5) Start backend + frontend  

```sh
# 1) Install dependencies (workspaces)
npm install

# 2) Create env files (edit backend/.env secrets before first run)
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env

# 3) Start PostgreSQL (matches DATABASE_URL in backend/.env.example)
docker compose up -d

# 4) Apply migrations and generate Prisma client (waits for port 5432)
npm -w parking-backend run db:dev

# 5) Run API + UI together
npm run dev
```

Then open:

- **App:** [http://localhost:8080](http://localhost:8080) (Vite is pinned to port 8080 in `frontend/vite.config.ts`)
- **GraphQL:** [http://localhost:4000/graphql](http://localhost:4000/graphql)
- **Health:** [http://localhost:4000/health](http://localhost:4000/health)

On first API startup, the backend seeds a system tenant, default operational tenant, and users from `backend/.env` (see [Environment variables](#environment-variables)).

### CORS

If the browser reports a CORS error, add your exact frontend origin to `ALLOWED_ORIGINS` in `backend/.env` (comma-separated, no spaces required). The default in `.env.example` already includes `http://localhost:8080`. Restart the backend after changes.

### Postgres without the root `docker compose`

If you already run Postgres locally, point `DATABASE_URL` in `backend/.env` at your instance and skip `docker compose up -d`.

Alternatively, from `backend/` you can use the bundled compose file:

```sh
npm -w parking-backend run compose:up
```

Use the same `DATABASE_URL` credentials as in `backend/.env.example` if you did not change the compose env vars.

## Environment variables

| Location            | Purpose |
| ------------------- | ------- |
| `backend/.env.example` | Database, JWT, CORS, seeded tenant names, super-admin and tenant admin credentials |
| `frontend/.env.example` | GraphQL URL and optional UI title (`VITE_APP_NAME`) |

Copy to `backend/.env` and `frontend/.env` and adjust values. **Do not commit real secrets.**

### Default logins (after first successful API start)

Values come from `backend/.env` (defaults shown in `backend/.env.example`):

- **Super admin** (system tenant): `SUPER_ADMIN_USERNAME` / `SUPER_ADMIN_PASSWORD`
- **Tenant admin** (operational tenant): `ADMIN_USERNAME` / `ADMIN_PASSWORD` — sign in with tenant registration code `DEFAULT_TENANT_CODE` (default `default`)

Change passwords in `.env` before any shared or production use.

## Useful npm scripts (repo root)

| Script              | What it runs |
| ------------------- | ------------ |
| `npm run dev`       | Backend + frontend in watch mode |
| `npm run dev:backend` | API only |
| `npm run dev:frontend` | UI only |
| `npm run build`     | Production build for both workspaces |
| `npm run start`     | Start built API (`parking-backend`) |
| `npm run lint`      | Frontend ESLint |
| `npm run typecheck` | Backend TypeScript check (+ Prisma generate) |

Backend-only scripts (e.g. `db:reset`, `compose:down`) are defined in `backend/package.json`.

## Verify before opening a PR

From the repo root:

```sh
npm run lint
npm run typecheck
npm run build
```

This mirrors the checks in [`.github/workflows/ci.yml`](.github/workflows/ci.yml).

## Production builds (overview)

```sh
npm -w parking-backend run build
npm -w vite_react_shadcn_ts run build
```

Serve the frontend static assets with your host of choice; run the API with `npm -w parking-backend run start` (or your process manager) and set production `DATABASE_URL`, `JWT_SECRET`, and `ALLOWED_ORIGINS`.

## Troubleshooting

- **`Cannot find module @rollup/rollup-darwin-arm64` (or similar):** clean install from the repo root:
  ```sh
  rm -rf node_modules frontend/node_modules backend/node_modules package-lock.json
  npm install
  ```
- **Port already in use:** change Vite’s port in `frontend/vite.config.ts` and add that origin to `ALLOWED_ORIGINS` in `backend/.env`.
- **Database connection errors:** ensure Postgres is up and `DATABASE_URL` matches user, password, host, port, and database name.

## Security

Never commit `.env` files or real credentials. Use the committed `*.env.example` files as templates only.
