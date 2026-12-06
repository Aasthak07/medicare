# MediCare Database

PostgreSQL 18 is the backing store, using the `medicare` database on `localhost:5432` (user `postgres`).

## Schema Management

The Prisma schema in `../backend/prisma/schema.prisma` is the source of truth for tables, enums, indexes, and relations.

Common commands (run from `backend/`):

```powershell
npx prisma generate
npx prisma db push
npx prisma migrate dev --name init
npx prisma studio
```

## Conventions

- All tables use snake_case column names via `@map` / `@@map`.
- Primary entities (`users`, `doctors`, `medicines`) support soft deletion through `is_active` (`isActive` in Prisma) instead of hard deletes.
- Multi-write operations (e.g., prescription dispensing with stock deduction, billing with payment allocation) execute inside `prisma.$transaction(...)`.
