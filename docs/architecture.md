# MediCare Architecture (Phase 1)

## Layered Backend Structure

Every backend module follows a strict four-layer flow:

```text
routes -> controllers -> services -> prisma
```

- **Routes (`src/routes/`)**: Define HTTP endpoints, apply `authenticate`, `authorize(...roles)`, and `validate(...)` middleware.
- **Controllers (`src/controllers/`)**: Extract validated request data (`params`, `query`, `body`, `user`), invoke services, and send JSON responses.
- **Services (`src/services/`)**: Own all business rules, role-scoped queries, `prisma.$transaction(...)` blocks, and throw `AppError` for domain failures.
- **Prisma (`src/config/prisma.js`)**: Shared Prisma Client instance connected to PostgreSQL.

## Error Contract

All error responses are formatted by `src/middleware/errorHandler.js`:

```json
{
  "message": "Human-readable error description",
  "status": 400,
  "timestamp": "2026-12-05T17:10:00.000Z"
}
```

Status mapping:
- `400` — Validation error (Zod or malformed input)
- `401` — Missing, expired, or invalid JWT
- `403` — Authenticated user lacks required role
- `404` — Resource or route not found
- `409` — Unique constraint or state conflict

## Pagination & Search

List endpoints parse `page` (default `1`), `limit` (default `10`, max `100`), and `search` (case-insensitive partial match) using `src/utils/pagination.js`.

## Soft Deletes

Users, doctors, and medicines are deactivated via `is_active = false` rather than deleted from PostgreSQL so historical appointments, prescriptions, and invoices remain intact.
