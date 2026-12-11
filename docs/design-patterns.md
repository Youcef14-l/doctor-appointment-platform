# MaSanté — Design Patterns

Every design pattern in MaSanté solves a concrete architectural problem.

---

## 1. State Pattern — Appointment Lifecycle

**Location**: `back-end/src/modules/appointments/appointment.state.js`

**Problem**: Appointment transitions depend on both the current status and the actor's role (`PATIENT`, `DOCTOR`, `ADMIN`) as well as whether a consultation has already been recorded. Scattering `if/else` chains across controllers and services leads to inconsistent rules.

```mermaid
stateDiagram-v2
  [*] --> PLANNED
  PLANNED --> CONFIRMED: DOCTOR / ADMIN
  PLANNED --> CANCELLED: PATIENT / DOCTOR / ADMIN
  CONFIRMED --> COMPLETED: DOCTOR / ADMIN
  CONFIRMED --> ABSENT: DOCTOR / ADMIN
  CONFIRMED --> CANCELLED: PATIENT / DOCTOR / ADMIN (if no consultation)
  COMPLETED --> [*]
  CANCELLED --> [*]
  ABSENT --> [*]
```

- **`AppointmentState` (Abstract State)**: Defines `assertCanTransition({ nextStatus, actorRole, hasConsultation })` and `getAllowedNextStatuses(actorRole)`.
- **Concrete States**: `PlannedState`, `ConfirmedState`, `TerminalState` (`COMPLETED`, `CANCELLED`, `ABSENT`).
- **Context / Resolver**: `getAppointmentState(status)` returns the state object used by `appointmentsService` and `formatAppointment` (which exposes `allowedDoctorTransitions` and `allowedPatientTransitions` to the frontend).

---

## 2. Adapter Pattern — Notifications & Image Storage

### 2a. Notification Channel Adapters
**Location**: `back-end/src/patterns/adapters/notification.adapter.js`, `consoleEmail.adapter.js`, `consoleSms.adapter.js`

- **Target**: `NotificationChannelAdapter` (`send({ to, subject, body, metadata })`)
- **Adapters**: `ConsoleEmailAdapter`, `ConsoleSmsAdapter` (ready to be swapped for SMTP/SendGrid or SMS gateway adapters).

### 2b. Image Storage Adapters
**Location**: `back-end/src/patterns/adapters/imageStorage.adapter.js`

```mermaid
classDiagram
  class ImageStorageAdapter {
    <<abstract>>
    +upload(params) Promise~url, path~
    +remove(objectPath) Promise~void~
  }
  class SupabaseImageStorageAdapter {
    -supabaseUrl: string
    -serviceRoleKey: string
    -bucket: string
    +upload(params)
    +remove(objectPath)
  }
  class LocalImageStorageAdapter {
    -baseDir: string
    +upload(params)
    +remove(objectPath)
  }
  ImageStorageAdapter <|-- SupabaseImageStorageAdapter
  ImageStorageAdapter <|-- LocalImageStorageAdapter
```

`createImageStorageAdapter(env)` selects `SupabaseImageStorageAdapter` when `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are configured, or falls back safely to `LocalImageStorageAdapter`.

---

## 3. Observer Pattern — Domain Event Bus

**Location**: `back-end/src/modules/notifications/notifications.observers.js`, `notifications.events.js`, `notifications.service.js`

**Problem**: Appointment, subscription, and verification workflows need to trigger in-app notifications, emails, and SMS without coupling core domain services to notification delivery.

```mermaid
flowchart LR
  ApptSvc["appointmentsService"] -->|publish| Bus["DomainEventBus"]
  AdminSvc["administrationService"] -->|publish| Bus
  SubSvc["subscriptionsService"] -->|publish| Bus
  Bus -->|notify| NotifSvc["NotificationService Observers"]
  NotifSvc --> DB[("PostgreSQL Notification")]
  NotifSvc --> Email["ConsoleEmailAdapter"]
  NotifSvc --> Sms["ConsoleSmsAdapter"]
```

`DomainEventBus` also supports `dedupeKey` to prevent duplicate notifications on retries.

---

## 4. Strategy Pattern — Payment Processing

**Location**: `back-end/src/modules/payments/strategies/`

- **Strategy**: `PaymentStrategy` (`payment.strategy.js`)
- **Concrete Strategies**: `MockPaymentStrategy`, `OfflinePaymentStrategy`, `UnconfiguredGatewayStrategy`
- **Resolver**: `resolvePaymentStrategy(provider)` (`strategyResolver.js`)

---

## 5. Repository Pattern + Factory Dependency Injection

**Location**: `back-end/src/modules/*/*.repository.js` and `create*Service(...)` factories

All Prisma queries live in repository modules, and services accept repositories and adapters as injected parameters with production defaults.
