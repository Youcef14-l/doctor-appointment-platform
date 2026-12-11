# MaSanté — System Architecture

## Overview

MaSanté is a full-stack medical appointment booking and management platform connecting **Patients**, **Doctors**, and **Administrators**.

- **Frontend**: React 19 + Vite + React Router + React Hook Form + Zod (`front-end/`)
- **Backend**: Node.js + Express 5 + Prisma ORM + PostgreSQL (Supabase) (`back-end/`)
- **Storage**: Supabase Storage (with local disk fallback via `LocalImageStorageAdapter`)

---

## Backend Layered Architecture

The backend enforces strict separation of concerns across horizontal layers:

```mermaid
flowchart LR
  Client["React SPA (apiClient.js)"] --> Routes["Express Routes (*.routes.js)"]
  Routes --> Middleware["Middleware (authenticate, authorize, validate, upload)"]
  Middleware --> Controller["Controllers (*.controller.js)"]
  Controller --> Service["Services (*.service.js)"]
  Service --> Patterns["Patterns & Adapters (State, Observer, Strategy, Storage)"]
  Service --> Repository["Repositories (*.repository.js)"]
  Repository --> Prisma["Prisma Client"]
  Prisma --> Postgres[("PostgreSQL + Exclusion Constraints & Triggers")]
```

### Layer Responsibilities

1. **Routes (`src/modules/*/*.routes.js`)**: Bind HTTP paths, authentication (`authenticate`), role-based access control (`authorize`), Zod validation (`validate`), and file upload (`uploadSingleImage`).
2. **Controllers (`src/modules/*/*.controller.js`)**: Extract validated input (`req.validated`, `req.user`, `req.file`), delegate to services, and format uniform JSON responses (`sendSuccess`). No business logic or Prisma queries live here.
3. **Services (`src/modules/*/*.service.js`)**: Enforce domain rules, coordinate state transitions, emit domain events, and orchestrate storage/payment adapters.
4. **Repositories (`src/modules/*/*.repository.js`)**: Encapsulate all Prisma queries and transactions.
5. **PostgreSQL Defense-in-Depth (`prisma/migrations/`)**: Exclusion constraints (`appointment_doctor_no_overlap`, `weekly_schedule_no_overlap`) and lifecycle triggers (`enforce_appointment_lifecycle`) guarantee data integrity even under concurrent requests.

---

## Appointment Booking Sequence

```mermaid
sequenceDiagram
  autonumber
  participant P as Patient (BookingPage)
  participant API as appointmentsController
  participant Svc as appointmentsService
  participant Repo as appointmentsRepository
  participant DB as PostgreSQL (GIST + Triggers)
  participant Bus as domainEventBus

  P->>API: POST /api/appointments { doctorId, date, startTime, reason }
  API->>Svc: createAppointment(patientId, dto)
  Svc->>Svc: resolveStartEnd() & validate future slot
  Svc->>Repo: createAppointmentWithChecks()
  Repo->>DB: INSERT Appointment (status = PLANNED)
  DB-->>Repo: Enforces schedule bounds & no overlap
  Repo-->>Svc: Created Appointment
  Svc->>Bus: publish(APPOINTMENT_CREATED, payload)
  Bus-->>Svc: Persists Notification + dispatches Email/SMS adapters
  Svc-->>API: Formatted Appointment
  API-->>P: 201 Created
```

---

## Core Domain Entities

- **`User`**: Shared identity (`PATIENT`, `DOCTOR`, `ADMIN`), account status (`PENDING`, `ACTIVE`, `SUSPENDED`, `REJECTED`), and `Notification[]`.
- **`Patient`**: Extended profile (`dateOfBirth`, `address`, `gender`), `Appointment[]`, `FavoriteDoctor[]`.
- **`Doctor`**: Extended profile (`licenseNumber`, `biography`, `profileImageUrl`, `profileImagePath`, `consultationFee`, `consultationDuration`, `verifiedAt`), `Cabinet?`, `WeeklySchedule[]`, `Unavailability[]`, `Appointment[]`, `Subscription[]`, `FavoriteDoctor[]`.
- **`Appointment`**: Links `Patient` and `Doctor` with `startAt`, `endAt`, `status`, optional `Consultation` (0..1), and optional `Evaluation` (0..1).
