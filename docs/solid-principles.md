# MaSanté — SOLID Principles in Practice

This document maps each SOLID principle to concrete modules, classes, and functions in the MaSanté codebase.

---

## S — Single Responsibility Principle (SRP)

Each module has one clear reason to change:

- **HTTP boundary**: `back-end/src/modules/doctors/doctors.controller.js` only parses `req.validated` / `req.file` and calls `doctorsService`.
- **Business logic**: `back-end/src/modules/appointments/appointments.service.js` coordinates booking rules without handling HTTP status codes or raw SQL.
- **Database access**: `back-end/src/modules/doctors/doctors.repository.js`, `notifications.repository.js`, and `favorites.repository.js` isolate all Prisma queries.
- **Validation**: `back-end/src/shared/utils/imageUpload.js` handles only image size, MIME, magic-byte signature, and UUID-scoped path generation.
- **UI Presentation vs API**: `front-end/src/services/*.js` handle HTTP communication while components (`DoctorAvatar`, `DoctorProfileImageManager`, `DoctorCard`) focus on rendering and user interaction.

---

## O — Open/Closed Principle (OCP)

Important workflows can be extended with new implementations without modifying existing business logic:

- **Notification Channels**: Adding a new delivery channel (e.g., SendGrid or Twilio) only requires implementing `NotificationChannelAdapter` in `back-end/src/patterns/adapters/notification.adapter.js` and injecting it into `createNotificationService`—no changes to `appointmentsService`.
- **Image Storage Providers**: `SupabaseImageStorageAdapter` and `LocalImageStorageAdapter` both extend `ImageStorageAdapter` (`back-end/src/patterns/adapters/imageStorage.adapter.js`). Adding S3 or Cloudinary requires a new adapter class without modifying `doctorsService.uploadProfileImage`.
- **Payment Gateways**: `MockPaymentStrategy`, `OfflinePaymentStrategy`, and `UnconfiguredGatewayStrategy` extend `PaymentStrategy` (`back-end/src/modules/payments/strategies/payment.strategy.js`).
- **Appointment States**: `AppointmentState` subclasses (`back-end/src/modules/appointments/appointment.state.js`) encapsulate allowed transitions per status.

---

## L — Liskov Substitution Principle (LSP)

Subclasses honor the exact contracts of their base classes:

- Any `ImageStorageAdapter` subclass (`SupabaseImageStorageAdapter`, `LocalImageStorageAdapter`, or unit-test mocks) accepts `{ objectPath, buffer, contentType }` and returns `{ url, path }` from `upload()`, and accepts `objectPath` in `remove()`.
- Any `NotificationChannelAdapter` subclass (`ConsoleEmailAdapter`, `ConsoleSmsAdapter`) implements `send({ to, subject, body, metadata })`.
- Any `PaymentStrategy` subclass implements `execute({ payment, subscription, method, providerReference })`.

---

## I — Interface Segregation Principle (ISP)

- `ImageStorageAdapter` exposes only `upload` and `remove`—it does not force storage adapters to know about Prisma or doctor profiles.
- `NotificationChannelAdapter` exposes only `send`, separate from notification persistence (`notificationsRepository`).
- Frontend API modules are split by domain (`authApi.js`, `doctorsApi.js`, `appointmentsApi.js`, `platformApi.js`) rather than one monolithic service object.

---

## D — Dependency Inversion Principle (DIP)

High-level business services depend on abstractions and receive dependencies via factory injection rather than hardcoding infrastructure:

- `createDoctorsService(repo = doctorsRepository, imageStorage = createImageStorageAdapter())` in `back-end/src/modules/doctors/doctors.service.js`.
- `createNotificationService({ eventBus, emailAdapter, smsAdapter, repo })` in `back-end/src/modules/notifications/notifications.service.js`.
- `createAuthService(repo = authRepository)` in `back-end/src/modules/auth/auth.service.js`.

This allows unit tests (`back-end/tests/unit/*.test.js`) to inject fast in-memory doubles without touching PostgreSQL or external storage.
