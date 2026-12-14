# Deployment Guide

This guide describes environment configuration, build commands, database provisioning, and runtime startup for the **School Learning Platform** (`backend/` + `frontend/`).

> **Deployment Status Note:** Live cloud deployment has **not** been executed in this workspace. All procedures below reflect the verified local Node.js, Vite, and MySQL 8.4 setup tested on Windows.

---

## 1. Prerequisites

- **Node.js** (ES Modules support; Express 5 + React 19 / Vite 6)
- **MySQL 8.4** (`InnoDB` storage engine)
- **npm** (lockfiles present in `backend/` and `frontend/`)

---

## 2. Environment Variables

Never commit `.env` files containing real database passwords or JWT secrets. Configure environment variables from the repository examples:

### 2.1 Backend ([`backend/.env.example`](file:///E:/School_Learning_platform/backend/.env.example), validated by [`backend/src/config/env.js`](file:///E:/School_Learning_platform/backend/src/config/env.js))

| Variable | Required | Default | Description |
|---|---:|---|---|
| `NODE_ENV` | No | `development` | One of `development`, `production`, `test` |
| `PORT` | No | `5000` | HTTP + WebSocket listen port (`1`–`65535`) |
| `CORS_ORIGINS` | No | `http://localhost:3000` | Comma-separated allowed browser `Origin` URLs (include Vite `http://localhost:5173` locally or production SPA domain) |
| `DB_HOST` | Yes | — | MySQL server hostname |
| `DB_PORT` | No | `3306` | MySQL server port |
| `DB_USER` | Yes | — | MySQL username |
| `DB_PASSWORD` | Yes | — | MySQL password (can be empty string only for non-prod local setups if MySQL permits) |
| `DB_NAME` | Yes | — | Target MySQL schema (e.g. `school_learning_platform`) |
| `JWT_SECRET` | Yes | — | Minimum **32 characters** (`z.string().min(32)`) HMAC signing secret |
| `JWT_EXPIRES_IN` | No | `15m` | Access JWT TTL passed to `jsonwebtoken` |

If any required variable fails validation, [`backend/src/config/env.js`](file:///E:/School_Learning_platform/backend/src/config/env.js) logs field errors and exits immediately with status `1`.

### 2.2 Frontend ([`frontend/.env.example`](file:///E:/School_Learning_platform/frontend/.env.example) & [`frontend/vite.config.ts`](file:///E:/School_Learning_platform/frontend/vite.config.ts))

| Variable | Usage | Description |
|---|---|---|
| `VITE_API_BASE_URL` | Client bundle build/dev | Leave empty when same-origin reverse proxy or Vite dev proxy serves `/api`, `/health`, and `/ws`. Set explicitly (e.g. `https://api.example.com`) when frontend and backend use separate origins. |
| `VITE_BACKEND_PROXY_TARGET` | Vite dev server only | Proxy destination used in [`vite.config.ts`](file:///E:/School_Learning_platform/frontend/vite.config.ts); defaults to `http://127.0.0.1:5000`. |

---

## 3. Database Setup & Migrations

1. Create the MySQL 8.4 database (`CREATE DATABASE school_learning_platform CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`) and grant privileges to `DB_USER`.
2. From `backend/`, install dependencies and verify connectivity:
   ```powershell
   cd backend
   npm ci
   npm run db:check
   ```
3. Run all versioned SQL migrations (`001`–`011`):
   ```powershell
   npm run migrate
   ```
4. Optionally seed pilot school demo data (`PILOT-001` + `PILOT-002` — recommended for staging/local QA only, not customer production):
   ```powershell
   npm run seed
   ```
5. Verify cross-tenant repository isolation:
   ```powershell
   npm run test:tenant
   ```

---

## 4. Backend Startup & Runtime Behavior

Start the API + WebSocket server:

```powershell
cd backend
npm start
# Runs: node src/server.js
```

Runtime behaviors implemented in [`backend/src/app.js`](file:///E:/School_Learning_platform/backend/src/app.js) and [`backend/src/server.js`](file:///E:/School_Learning_platform/backend/src/server.js):
- **Security Headers & Payload Limits:** `helmet()` enabled; JSON and URL-encoded bodies capped at `1mb`.
- **CORS:** Restricted to exact origins in `CORS_ORIGINS` (requests without an `Origin` header, such as server-to-server health probes, are permitted); allowed methods `GET`, `POST`, `PUT`, `PATCH`, `DELETE`; allowed headers `Content-Type`, `Authorization`, `X-Request-ID`, `Idempotency-Key`, `X-Edit-Lock-Token`.
- **WebSockets:** [`websocketGateway.attach(server)`](file:///E:/School_Learning_platform/backend/src/core/realtime/websocket-gateway.js) handles upgrades on `/ws/notifications` and `/ws/live-classroom` on the same HTTP server port.
- **Graceful Shutdown:** Handles `SIGTERM` and `SIGINT` by closing active WebSocket clients, stopping the HTTP listener, and draining the MySQL connection pool.

---

## 5. Frontend Build & Serving

### Local Development

```powershell
cd frontend
npm ci
npm run dev
# Runs Vite on http://localhost:5173 (strictPort) proxying /api, /health, /ws -> http://127.0.0.1:5000
```

### Production Bundle

```powershell
cd frontend
npm run typecheck
npm run lint
npm run build
```

This runs `tsc --noEmit` followed by `vite build`, emitting optimized static assets and lazy-loaded route chunks into `frontend/dist/`. Serve `frontend/dist/` via Nginx, Caddy, Cloudflare, or any static CDN configured with SPA history fallback to `index.html`.

### Reverse Proxy Requirements (Same-Origin Production Setup)

When hosting the SPA and API behind a single domain:
1. Serve static files from `frontend/dist/` with fallback to `/index.html` for React Router paths (`/teacher/*`, `/student/*`, `/login`).
2. Proxy `/api/*` and `/health` over HTTP/1.1 to the backend Node process (`http://127.0.0.1:5000`).
3. Proxy `/ws/notifications` and `/ws/live-classroom` with WebSocket upgrade headers (`Upgrade`, `Connection: Upgrade`, `Host`) so real-time notifications and live classroom rooms remain connected.

---

## 6. Health Checks & Post-Start Verification

- `GET /health` — Application process liveness (`200 { success: true, data: { service: "school-learning-platform", status: "healthy" } }`).
- `GET /api/v1/health` (and `?detailed=true`) — Verifies live MySQL pool connectivity via `pool.getConnection().ping()`; returns `200` when connected or `503 DATABASE_UNAVAILABLE` if MySQL cannot be reached.

---

## 7. Production Checklist

- [ ] Strong random `JWT_SECRET` (32+ chars) stored outside Git
- [ ] `NODE_ENV=production` and HTTPS/TLS terminated in front of Express & WebSocket endpoints
- [ ] `CORS_ORIGINS` restricted strictly to production frontend domain(s)
- [ ] `npm run migrate` executed against production MySQL 8.4 before traffic cutover (do **not** run pilot `npm run seed` in customer production)
- [ ] `GET /api/v1/health` monitored by load balancer / uptime probe
- [ ] Reverse proxy forwards `Upgrade` / `Connection` headers for `/ws/*`
