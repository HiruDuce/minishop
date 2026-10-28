# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project state

**MiniShop**: a small e-commerce site whose real focus is order processing that stays correct under concurrency (no overselling, no duplicate orders, strict status transitions, auto-cancel of unpaid orders with stock returned).

The repo starts nearly empty. `backend/` and `frontend/` are built task by task from `.handoff/PLAN.md`. Before assuming a file or script exists, check which tasks in that plan are already `- [x]`.

Key docs (in Vietnamese):
- `.handoff/PLAN.md`: the source of truth. It covers scope, architecture, flows, the Prisma data model, API specs and the ordered task list (T1…). It is gitignored, so it exists only locally.
- `KHUON_MAU_DU_AN.md`: the generic architecture template taken from the reference project ITJobs (NestJS + Mongoose + React/Antd). **Where the PLAN differs from it (Postgres + Prisma, integer IDs, no soft-delete plugin), follow the PLAN.**
- Reference project: `C:\Users\PC\OneDrive\Desktop\Study\job recruitment` (ITJobs). You may read it, but never modify it. When porting code from it, change `_id` → `id` and Mongoose → Prisma.

## Team workflow (AGENTS.md, `.claude/commands/check-code.md`)

Two agents work in this repo:
- **Claude = tech lead**: plans and writes tasks into `.handoff/PLAN.md`, and reviews code. **Claude does not write the application code.**
- **Antigravity = dev**: implements one task at a time, then calls `claude -p --dangerously-skip-permissions "/check-code T<n>"`. It fixes issues until `VERDICT: PASS` (at most 3 rounds), marks the task `[x]` and commits `T<n>: <task name>`.

`/check-code T<n>` reviews only the diff (`git diff HEAD` plus new untracked files) against that task's criteria and the PLAN's "Kiến trúc" and "Quy ước code" sections. The first line of output must be `VERDICT: PASS` or `VERDICT: FAIL`, followed by `- file:line — problem — fix`. Only FAIL for real problems: plan deviation, bugs, build failures, security holes or clear over-engineering.

Both agents follow the "ponytail / lazy senior dev" rules in AGENTS.md: YAGNI, reuse before writing, no new deps or abstractions, shortest correct diff, and `// ponytail:` comments on deliberate shortcuts.

## Commands

Infrastructure (from the repo root): `docker compose up -d` starts Postgres 17 on host port **5433**, Redis 7 and Mailpit (SMTP 1025, UI http://localhost:8025).

Backend (`backend/`, NestJS 11, runs on :8000, Swagger at `/swagger`):
- `npm run start:dev`: SWC watch mode
- `npm run build`
- `npm test`: unit tests (`*.spec.ts`). Single file: `npx jest src/orders/order-status.spec.ts`
- `npm run test:db`: concurrency tests against a real Postgres (`*.db-spec.ts`, `test/jest-db.json`, `--runInBand`). They reset and migrate the `minishop_test` DB and need `docker compose up -d postgres`.
- Prisma: `npx prisma migrate dev`, `npx prisma migrate status`. Migrations are committed. The init migration has hand-appended `CHECK` constraints (e.g. `stock >= 0`).

Frontend (`frontend/`, Vite + React 19, runs on :5173): `npm run dev`, `npm run build`. Vite proxies `/api` and `/images` to the backend, so the `httpOnly` refresh cookie works without CORS.

## Architecture essentials (details in PLAN §3–§6)

- **Backend modules**: `core/` (global `PrismaService`, `REDIS` provider, `PrismaExceptionFilter`, `TransformInterceptor`, `paginate.ts`), `decorator/customize.ts` (`@Public`, `@SkipPermission`, `@ResponseMessage`, `@User`), `auth/` (global JWT guard + dynamic RBAC from `(method, apiPath)` permissions), plus CRUD modules (`permissions`, `roles`, `users`, `categories`, `products`, `addresses`), `orders/`, `files/`, `mail/` (BullMQ + Handlebars) and `databases/` (seeds when `SHOULD_INIT=true` and the DB is empty).
- **CRUD module shape**: `<name>.module/controller/service.ts` + `dto/<name>.dto.ts` (Create/Update/Query in one file). There is no `schemas/` folder because all models live in `prisma/schema.prisma`.
- **Order correctness rules** (the core of the project):
  - Every stock decrement and status change is a **conditional update**: `updateMany` with the condition in `where`, then check `count`. Never read-then-write.
  - `POST /orders` requires an `Idempotency-Key` header and enforces unique `(userId, idempotencyKey)`. It is the only place a service catches P2002. Stock is decremented in `productId` ascending order inside one transaction, and totals are recomputed from DB prices.
  - Status transitions live in `orders/order-status.ts` (`canTransition`). Expiry uses a BullMQ delayed job (no cron, no `@nestjs/schedule`).
  - Mail or Redis failures must never break the main flow (log only). The exception is the expiry queue, which does need Redis.
- **Conventions**:
  - IDs are auto-increment ints (`ParseIntPipe`, JWT `sub` read with `Number()`).
  - Money is integer VND.
  - Only `Product` is soft-deleted (`deletedAt`). Users are deactivated, never deleted. Orders are never deleted.
  - "My data" endpoints use `@SkipPermission()` and always filter by `user.id`.
  - Responses use the shape `{ statusCode, message, data }`. Lists return `{ meta: { current, pageSize, pages, total }, result }`.
  - User-facing messages are in Vietnamese.
  - Declare `me`/`manage` routes before `:id`.
  - Never read `process.env` at file level; use `ConfigService`.
- **Frontend**: Antd v5 + ProComponents (admin pages use ProTable + DrawerForm). Redux holds only the account and the cart (the cart persists to localStorage). `config/axios-customize.ts` retries once on 401 after refreshing, guarded by `async-mutex`. All API calls go in `config/api.ts`. Product HTML must be sanitized with `dompurify` before rendering.
- **Banned deps** (PLAN §2): mongoose, typeorm, dotenv, `@nestjs/schedule`, `@nestjs-modules/mailer`, `ms`, `@types/bcryptjs`, react-quill (use react-quill-new), uuid, lodash, `@types/react-router-dom`. Prisma stays on v6 and antd on v5.
