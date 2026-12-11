# MaSanté — Medical Appointment Platform

MaSanté is a full-stack medical appointment booking and clinic management platform built with **React**, **Node.js / Express**, **Prisma**, and **PostgreSQL (Supabase)**.

## Features

- **Patients**: Search and filter verified doctors (by specialty, city, availability date, fee, rating), view doctor profiles and real profile pictures, book/reschedule/cancel appointments, submit evaluations after completed consultations, manage favorite doctors, and receive persistent notifications.
- **Doctors**: Register with medical license details, upload/replace/remove profile pictures, manage cabinet information, configure weekly availability schedules and unavailability periods, confirm/complete/cancel appointments, record consultation notes, and manage subscriptions.
- **Administrators**: Verify/suspend doctors, manage patients and users, manage specialties and subscription plans, monitor appointments/subscriptions/payments, and view platform statistics.

## Technology Stack

- **Frontend**: React 19, Vite, React Router, React Hook Form, Zod, Lucide React, Recharts (`front-end/`)
- **Backend**: Node.js, Express 5, Prisma ORM 6, PostgreSQL (Supabase), JWT, bcryptjs, Zod, Multer (`back-end/`)

## Architecture & Documentation

- [System Architecture](docs/architecture.md)
- [SOLID Principles](docs/solid-principles.md)
- [Design Patterns](docs/design-patterns.md)
- [Doctor Image Upload Flow](docs/doctor-image-upload.md)

## Setup & Installation

### 1. Backend Configuration

```bash
cd back-end
npm install
cp .env.example .env
```

Configure `back-end/.env` with your PostgreSQL connection strings (`DATABASE_URL`, `DIRECT_URL`), `JWT_SECRET`, `CORS_ORIGIN`, and optional Supabase Storage credentials (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET`).

### 2. Database Migrations & Seed

```bash
cd back-end
npx prisma generate
npx prisma migrate deploy
npm run db:seed
```

### 3. Frontend Configuration

```bash
cd front-end
npm install
```

### 4. Running Locally

```bash
# Terminal 1 — Backend (http://localhost:5000)
cd back-end
npm run dev

# Terminal 2 — Frontend (http://localhost:3000, proxies /api to :5000)
cd front-end
npm run dev
```

## Testing & Verification

```bash
# Backend unit + integration tests
cd back-end
npx prisma validate
npm test

# Frontend unit tests + production build
cd front-end
node --test tests/mappers.test.js
npm run build
```
