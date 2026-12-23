# Known Issues & Scope Boundaries

1. **Official School Attendance (`DOQ-012`):** Intentionally excluded from automated attendance calculation; both Teacher and Student portals render explicit `UnavailableNotice` states (`OFFICIAL_ATTENDANCE_OUT_OF_SCOPE`).
2. **Student Direct Messaging (`SE-DEC-07`):** Deliberately blocked pending school safeguarding policy approval; no fabricated message threads exist.
3. **Cloud Infrastructure & External Media Storage:** Current runtime uses local private HMAC-signed storage (`LOCAL_PRIVATE`) and local MySQL 8.4. Production cloud deployment (S3/GCS storage adapter, managed MySQL TLS, reverse proxy HTTPS/WSS) must be configured per environment.
4. **Headless Browser E2E:** Backend API/DB/WebSocket integration suites (`141/141`), frontend Vitest component/integration tests (`26/26`), live port `5000`/`5173` HTTP & WS probes, and Vite production bundling all passed; full Playwright/Cypress browser visual E2E against a deployed environment was not executed in this run.
5. **Pre-existing Root `.docx`/`.pdf` Files & Lock File:** Original planning documents (including Office lock file `~$HOOL LEARNING PLATFORM.docx`) in the repo root were left untouched.
