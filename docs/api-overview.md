# MediCare API Overview

Base URL: `/api`

## Phase 1 Endpoints

### `GET /api/health`

Public health check verifying API process uptime and live PostgreSQL connectivity via Prisma.

**Response (`200 OK`)**

```json
{
  "status": "ok",
  "service": "medicare-api",
  "database": "connected",
  "uptimeSeconds": 12,
  "timestamp": "2026-12-05T17:10:00.000Z"
}
```

If PostgreSQL is unreachable, returns `503 Service Unavailable` with the standard error shape `{ message, status, timestamp }`.
