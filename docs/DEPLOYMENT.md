# Deployment checklist
1. Provision MongoDB Atlas, restrict network access, create least-privilege app user, and enable backups.
2. Deploy API from `apps/api` (or monorepo root with workspace-aware build); set `NODE_ENV=production`, `PORT`, `MONGODB_URI`, `JWT_ACCESS_SECRET`, `WEB_ORIGIN`.
3. Deploy web from `apps/web`; set `NEXT_PUBLIC_API_URL` to the public API base URL including `/api/v1`.
4. Set exact CORS origins; never use `*` with credentials.
5. Add TLS, domain DNS, health check `/api/v1/health`, structured logs and uptime alerts.
6. Add CI: install, typecheck, lint, test, build.
7. Rotate any secrets that may have been exposed; do not commit `.env` files.
8. Before launch: implement refresh rotation, password reset/email verification, brute-force protections, admin audit trail, content review and legal disclaimer.
