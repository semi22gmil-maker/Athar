# ATHAR أثر

ATHAR is an Arabic-first, RTL missing-person report platform for Yemen.

## Run & Operate

- Development: start the `artifacts/api-server: API Server` and `artifacts/athar: web` workflows.
- `pnpm run typecheck` — check shared libraries, frontend, backend, and remaining workspace packages.
- `pnpm run build` — typecheck and build the NestJS service plus the React frontend.
- `pnpm --filter @workspace/athar-backend exec prisma migrate deploy` — apply committed Prisma migrations.
- `pnpm --filter @workspace/athar-backend run db:seed` — insert the documented fictional demo records.
- Required environment: `DATABASE_URL`; authentication uses `JWT_SECRET` or the existing `SESSION_SECRET`.

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite in `frontend/`
- Backend: NestJS REST API in `backend/`
- Database: PostgreSQL + Prisma schema and migrations in `backend/prisma/`
- Auth: JWT, bcryptjs cost 12, NestJS role guards and ownership checks
- Maps: Leaflet + OpenStreetMap

## Where things live

- `frontend/` — feature-based Arabic RTL React application.
- `backend/` — NestJS modules, controllers, services, guards, DTOs, and error handling.
- `lib/api-spec/openapi.yaml` — REST contract used to generate typed React Query hooks.
- `backend/prisma/schema.prisma` and `backend/prisma/migrations/` — data model and schema history.
- `docs/architecture.md` and `docs/erd.md` — architecture and ERD descriptions.
- `.github/workflows/ci.yml` — frontend/backend checks and builds on `dev` and `production`.

## Architecture decisions

- The development preview uses separate Vite and NestJS workflows; Vite proxies `/api` to NestJS.
- Production uses one NestJS service to serve the built frontend and `/api` from the same origin.
- Report history is append-only; reports and user accounts are archived instead of hard-deleted.
- Public report selects omit reporter contact fields; internal API access is role- and ownership-checked.
- Smart matching is deterministic decision support and never changes report status automatically.

## Product

ATHAR supports public search of approved missing/found reports, reporter submissions and follow-up, authority review and status management, rule-based match review, secure messages, notifications, dashboards, user administration, map locations, and print summaries.

## User preferences

- Build ATHAR as a solo project. Do not invent teammates, commits, reviews, or collaboration evidence.
- Keep fictional seed data clearly labeled and never use demo credentials for real reports.

## Gotchas

- Replit artifact production settings live in each `.replit-artifact/artifact.toml`; `.replit` is not the artifact production run configuration.
- The production server must use the `PORT` provided by Replit and bind `0.0.0.0`.
- Demo seeding is an explicit command; production startup applies Prisma migrations but does not create demo accounts.
- Keep production uploads in App Storage, not on the ephemeral local filesystem.
