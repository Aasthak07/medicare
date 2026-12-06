# MediCare — Smart Hospital & Pharmacy Management System

Hospital, outpatient consultation, and pharmacy operations platform built with React, Express, Prisma, and PostgreSQL.

## Stack

- **Frontend (`frontend/`)**: React 18, Vite, Tailwind CSS, React Router, Axios, React Hook Form, Recharts, `date-fns`, Lucide icons
- **Backend (`backend/`)**: Node.js, Express, Prisma ORM, PostgreSQL, JWT, `bcrypt`, Zod
- **Database (`database/`)**: PostgreSQL (`medicare` database on `localhost:5432`)
- **Documentation (`docs/`)**: Architecture notes and API reference

## Project Structure

```text
medicare/
├── frontend/     # React 18 + Vite client
├── backend/      # Express + Prisma API server
├── database/     # Database setup notes & SQL references
├── docs/         # Architecture & API documentation
├── .gitignore
└── README.md
```

## Local Setup

### 1. Configure environment variables

Ensure `backend/.env` exists (copy from `backend/.env.example` and set your PostgreSQL password and JWT secret):

```env
PORT=5000
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/medicare?schema=public"
JWT_SECRET="replace-with-a-long-random-secret"
JWT_EXPIRES_IN="7d"
CLIENT_URL="http://localhost:5173"
```

Optionally create `frontend/.env` from `frontend/.env.example`:

```env
VITE_API_URL=http://localhost:5000/api
```

### 2. Install dependencies

```powershell
cd backend
npm install

cd ..\frontend
npm install
```

### 3. Generate Prisma client and push schema

```powershell
cd backend
npx prisma generate
npx prisma db push
```

### 4. Run development servers

Backend (Terminal 1):

```powershell
cd backend
npm run dev
```

Frontend (Terminal 2):

```powershell
cd frontend
npm run dev
```

- API health check: `http://localhost:5000/api/health`
- Frontend app: `http://localhost:5173`
