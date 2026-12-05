-- =====================================================================
-- MaSanté — db_constraints.sql  (v2, reviewed)
-- Rules that the Prisma schema cannot express.
--
-- STATUS: NOT executed against PostgreSQL by the author. Run the smoke
-- test (db_constraints_smoke_test.sql) on a scratch database first.
--
-- Target: PostgreSQL >= 14 (Supabase). Tables are in schema "public"
-- (Prisma default). If you use another schema, change the
-- `SET search_path` clauses below.
--
-- Apply through a Prisma migration created with --create-only (see the
-- migration procedure). Prisma runs the file as one multi-statement
-- script; it is not executed statement-by-statement.
--
-- Error convention: rule violations raise SQLSTATE 23514 with a message
-- starting with a stable code "MASANTE_E_*" so Express can map them.
-- Overlap violations raise SQLSTATE 23P01 (exclusion_violation).
-- =====================================================================

CREATE EXTENSION IF NOT EXISTS btree_gist;

-- ---------------------------------------------------------------------
-- 1. HELPER FUNCTIONS
-- ---------------------------------------------------------------------

-- Business time zone. Used ONLY inside trigger logic (never in an index).
CREATE OR REPLACE FUNCTION masante_timezone() RETURNS text
LANGUAGE sql IMMUTABLE PARALLEL SAFE AS $$ SELECT 'Africa/Algiers'::text $$;

-- Weekday enum -> ISO day number (Monday=1 ... Sunday=7).
-- Lets the exclusion constraint compare days with a plain integer, so it
-- does not depend on btree_gist support for enum types.
CREATE OR REPLACE FUNCTION weekday_index(d "Weekday") RETURNS integer
LANGUAGE sql IMMUTABLE PARALLEL SAFE AS $$
  SELECT CASE d
    WHEN 'MONDAY'    THEN 1
    WHEN 'TUESDAY'   THEN 2
    WHEN 'WEDNESDAY' THEN 3
    WHEN 'THURSDAY'  THEN 4
    WHEN 'FRIDAY'    THEN 5
    WHEN 'SATURDAY'  THEN 6
    WHEN 'SUNDAY'    THEN 7
  END
$$;

-- Generic "these columns can never change after INSERT" guard.
-- Usage: EXECUTE FUNCTION forbid_column_update('col1', 'col2')
CREATE OR REPLACE FUNCTION forbid_column_update() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  col text;
BEGIN
  FOREACH col IN ARRAY TG_ARGV LOOP
    IF ((to_jsonb(NEW) -> col) IS DISTINCT FROM (to_jsonb(OLD) -> col)) THEN
      RAISE EXCEPTION 'MASANTE_E_IMMUTABLE: %.% cannot be modified', TG_TABLE_NAME, col
        USING ERRCODE = '23514';
    END IF;
  END LOOP;
  RETURN NEW;
END $$;

-- Per-doctor advisory lock (transaction scoped). Call it at the START of
-- any transaction that cancels appointments AND declares an unavailability
-- for the same doctor (see section 8).
CREATE OR REPLACE FUNCTION lock_doctor_availability(p_doctor uuid) RETURNS void
LANGUAGE sql AS $$
  SELECT pg_advisory_xact_lock(hashtextextended('masante:doctor-availability:' || p_doctor::text, 0))
$$;

-- ---------------------------------------------------------------------
-- 2. CHECK CONSTRAINTS
-- ---------------------------------------------------------------------
ALTER TABLE "User"
  ADD CONSTRAINT user_email_lowercase CHECK (email = lower(email));

ALTER TABLE "Doctor"
  ADD CONSTRAINT doctor_fee_non_negative CHECK ("consultationFee" >= 0),
  ADD CONSTRAINT doctor_duration_range   CHECK ("consultationDuration" BETWEEN 5 AND 240);

ALTER TABLE "Cabinet"
  ADD CONSTRAINT cabinet_latitude_range  CHECK (latitude  IS NULL OR latitude  BETWEEN -90  AND 90),
  ADD CONSTRAINT cabinet_longitude_range CHECK (longitude IS NULL OR longitude BETWEEN -180 AND 180);

ALTER TABLE "WeeklySchedule"
  ADD CONSTRAINT weekly_schedule_time_order CHECK ("startTime" < "endTime");

ALTER TABLE "Unavailability"
  ADD CONSTRAINT unavailability_time_order CHECK ("startAt" < "endAt");

ALTER TABLE "Appointment"
  ADD CONSTRAINT appointment_time_order CHECK ("startAt" < "endAt"),
  ADD CONSTRAINT appointment_cancellation_reason_only_if_cancelled
    CHECK ("cancellationReason" IS NULL OR status = 'CANCELLED');

ALTER TABLE "Consultation"
  ADD CONSTRAINT consultation_time_order CHECK ("endedAt" IS NULL OR "startedAt" <= "endedAt");

ALTER TABLE "Evaluation"
  ADD CONSTRAINT evaluation_rating_range CHECK (rating BETWEEN 1 AND 5);

ALTER TABLE "SubscriptionPlan"
  ADD CONSTRAINT plan_price_non_negative CHECK (price >= 0),
  ADD CONSTRAINT plan_duration_positive  CHECK ("durationMonths" > 0),
  ADD CONSTRAINT plan_quota_positive     CHECK ("maxAppointments" IS NULL OR "maxAppointments" > 0),
  ADD CONSTRAINT plan_currency_format    CHECK (currency ~ '^[A-Z]{3}$');

ALTER TABLE "Subscription"
  ADD CONSTRAINT subscription_date_order         CHECK ("startDate" < "endDate"),
  ADD CONSTRAINT subscription_price_non_negative CHECK ("priceAtSubscription" >= 0),
  ADD CONSTRAINT subscription_quota_positive     CHECK ("maxAppointments" IS NULL OR "maxAppointments" > 0),
  ADD CONSTRAINT subscription_currency_format    CHECK (currency ~ '^[A-Z]{3}$');

ALTER TABLE "Payment"
  ADD CONSTRAINT payment_amount_positive   CHECK (amount > 0),
  ADD CONSTRAINT payment_currency_format   CHECK (currency ~ '^[A-Z]{3}$'),
  ADD CONSTRAINT payment_paid_at_if_success CHECK (status <> 'SUCCEEDED' OR "paidAt" IS NOT NULL);

-- ---------------------------------------------------------------------
-- 3. EXCLUSION CONSTRAINTS (no overlaps)
--    Half-open ranges [start, end): back-to-back slots are allowed.
-- ---------------------------------------------------------------------

-- A doctor cannot have two ACTIVE overlapping appointments.
-- CANCELLED / COMPLETED / ABSENT are outside the predicate, so they never
-- block a slot.
ALTER TABLE "Appointment"
  ADD CONSTRAINT appointment_doctor_no_overlap
  EXCLUDE USING gist (
    "doctorId" WITH =,
    tstzrange("startAt", "endAt") WITH &&
  ) WHERE (status IN ('PLANNED', 'CONFIRMED'));

-- A patient cannot have two ACTIVE overlapping appointments.
ALTER TABLE "Appointment"
  ADD CONSTRAINT appointment_patient_no_overlap
  EXCLUDE USING gist (
    "patientId" WITH =,
    tstzrange("startAt", "endAt") WITH &&
  ) WHERE (status IN ('PLANNED', 'CONFIRMED'));

-- No two overlapping ACTIVE working periods for the same doctor + weekday.
ALTER TABLE "WeeklySchedule"
  ADD CONSTRAINT weekly_schedule_no_overlap
  EXCLUDE USING gist (
    "doctorId" WITH =,
    weekday_index("dayOfWeek") WITH =,
    tsrange(date '2000-01-01' + "startTime", date '2000-01-01' + "endTime") WITH &&
  ) WHERE ("isActive");

-- ---------------------------------------------------------------------
-- 4. ONE ACTIVE SUBSCRIPTION PER DOCTOR (business rule kept; see notes)
--    PENDING renewals may coexist; the previous ACTIVE one must be set to
--    EXPIRED / CANCELLED in the same transaction before the new one becomes
--    ACTIVE, otherwise PostgreSQL raises 23505.
-- ---------------------------------------------------------------------
CREATE UNIQUE INDEX subscription_one_active_per_doctor
  ON "Subscription" ("doctorId") WHERE status = 'ACTIVE';

-- ---------------------------------------------------------------------
-- 5. IMMUTABLE COLUMNS (identity / historical data)
-- ---------------------------------------------------------------------
CREATE TRIGGER user_role_immutable
  BEFORE UPDATE ON "User"
  FOR EACH ROW EXECUTE FUNCTION forbid_column_update('role');

CREATE TRIGGER appointment_identity_immutable
  BEFORE UPDATE ON "Appointment"
  FOR EACH ROW EXECUTE FUNCTION forbid_column_update('patientId', 'doctorId');

CREATE TRIGGER consultation_appointment_immutable
  BEFORE UPDATE ON "Consultation"
  FOR EACH ROW EXECUTE FUNCTION forbid_column_update('appointmentId');

CREATE TRIGGER evaluation_appointment_immutable
  BEFORE UPDATE ON "Evaluation"
  FOR EACH ROW EXECUTE FUNCTION forbid_column_update('appointmentId');

-- Snapshot of plan terms must never change after the subscription exists
CREATE TRIGGER subscription_snapshot_immutable
  BEFORE UPDATE ON "Subscription"
  FOR EACH ROW EXECUTE FUNCTION forbid_column_update(
    'doctorId', 'planId', 'priceAtSubscription', 'currency', 'maxAppointments');

CREATE TRIGGER payment_financial_data_immutable
  BEFORE UPDATE ON "Payment"
  FOR EACH ROW EXECUTE FUNCTION forbid_column_update('subscriptionId', 'amount', 'currency');

-- ---------------------------------------------------------------------
-- 6. ROLE CONSISTENCY  User.role <-> Patient / Doctor / Administrator
-- ---------------------------------------------------------------------

-- 6.a Profile -> User: a profile row may only exist for a user with the
--     matching role (immediate check).
CREATE OR REPLACE FUNCTION enforce_profile_role() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM "User" u WHERE u.id = NEW."userId" AND u.role = TG_ARGV[0]::"Role"
  ) THEN
    RAISE EXCEPTION 'MASANTE_E_ROLE_MISMATCH: user % does not have role % (table %)',
      NEW."userId", TG_ARGV[0], TG_TABLE_NAME USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER patient_role_check
  BEFORE INSERT OR UPDATE OF "userId" ON "Patient"
  FOR EACH ROW EXECUTE FUNCTION enforce_profile_role('PATIENT');

CREATE TRIGGER doctor_role_check
  BEFORE INSERT OR UPDATE OF "userId" ON "Doctor"
  FOR EACH ROW EXECUTE FUNCTION enforce_profile_role('DOCTOR');

CREATE TRIGGER administrator_role_check
  BEFORE INSERT OR UPDATE OF "userId" ON "Administrator"
  FOR EACH ROW EXECUTE FUNCTION enforce_profile_role('ADMIN');

-- 6.b User -> profile: every committed User must have its profile.
--     DEFERRED => checked at COMMIT, so User + profile can be inserted in
--     the same transaction (Prisma nested write) in the required order.
CREATE OR REPLACE FUNCTION enforce_user_has_profile() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public AS $$
DECLARE
  r  "Role";
  ok boolean;
BEGIN
  SELECT u.role INTO r FROM "User" u WHERE u.id = NEW.id;
  IF NOT FOUND THEN
    RETURN NULL; -- user deleted in the same transaction
  END IF;

  ok := CASE r
    WHEN 'PATIENT' THEN EXISTS (SELECT 1 FROM "Patient"       p WHERE p."userId" = NEW.id)
    WHEN 'DOCTOR'  THEN EXISTS (SELECT 1 FROM "Doctor"        d WHERE d."userId" = NEW.id)
    WHEN 'ADMIN'   THEN EXISTS (SELECT 1 FROM "Administrator" a WHERE a."userId" = NEW.id)
  END;

  IF ok IS NOT TRUE THEN
    RAISE EXCEPTION 'MASANTE_E_MISSING_PROFILE: user % (role %) has no profile row', NEW.id, r
      USING ERRCODE = '23514';
  END IF;
  RETURN NULL;
END $$;

CREATE CONSTRAINT TRIGGER user_requires_profile
  AFTER INSERT ON "User"
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION enforce_user_has_profile();

-- 6.c A profile cannot be deleted while its User still exists
--     (deleting the User cascades to the profile and is allowed).
CREATE OR REPLACE FUNCTION forbid_profile_orphaning() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM "User" u WHERE u.id = OLD."userId") THEN
    RAISE EXCEPTION 'MASANTE_E_ORPHAN_USER: cannot delete % profile of an existing user %',
      TG_TABLE_NAME, OLD."userId" USING ERRCODE = '23514';
  END IF;
  RETURN NULL;
END $$;

CREATE CONSTRAINT TRIGGER patient_not_orphaned
  AFTER DELETE ON "Patient"
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION forbid_profile_orphaning();

CREATE CONSTRAINT TRIGGER doctor_not_orphaned
  AFTER DELETE ON "Doctor"
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION forbid_profile_orphaning();

CREATE CONSTRAINT TRIGGER administrator_not_orphaned
  AFTER DELETE ON "Administrator"
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION forbid_profile_orphaning();

-- ---------------------------------------------------------------------
-- 7. APPOINTMENT LIFECYCLE (explicit state machine)
--      PLANNED   -> CONFIRMED | CANCELLED
--      CONFIRMED -> COMPLETED | CANCELLED | ABSENT
--      COMPLETED, CANCELLED, ABSENT are terminal.
--    New appointments must start as PLANNED.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION enforce_appointment_lifecycle() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.status <> 'PLANNED' THEN
      RAISE EXCEPTION 'MASANTE_E_BAD_INITIAL_STATUS: a new appointment must be PLANNED (got %)', NEW.status
        USING ERRCODE = '23514';
    END IF;
    RETURN NEW;
  END IF;

  -- ---- UPDATE ----
  IF NEW.status IS DISTINCT FROM OLD.status THEN

    -- 7.a allowed transitions only
    IF NOT (
         (OLD.status = 'PLANNED'   AND NEW.status IN ('CONFIRMED', 'CANCELLED'))
      OR (OLD.status = 'CONFIRMED' AND NEW.status IN ('COMPLETED', 'CANCELLED', 'ABSENT'))
    ) THEN
      RAISE EXCEPTION 'MASANTE_E_BAD_TRANSITION: % -> % is not allowed', OLD.status, NEW.status
        USING ERRCODE = '23514';
    END IF;

    -- 7.b dependants: an appointment with a consultation must stay CONFIRMED/COMPLETED
    IF NEW.status IN ('PLANNED', 'CANCELLED', 'ABSENT')
       AND EXISTS (SELECT 1 FROM "Consultation" c WHERE c."appointmentId" = NEW.id) THEN
      RAISE EXCEPTION 'MASANTE_E_HAS_CONSULTATION: appointment has a consultation; status % not allowed', NEW.status
        USING ERRCODE = '23514';
    END IF;

    -- 7.c an appointment with an evaluation must stay COMPLETED
    --     (defensive: COMPLETED is terminal, so it is already unreachable)
    IF NEW.status <> 'COMPLETED'
       AND EXISTS (SELECT 1 FROM "Evaluation" e WHERE e."appointmentId" = NEW.id) THEN
      RAISE EXCEPTION 'MASANTE_E_HAS_EVALUATION: appointment has an evaluation; status % not allowed', NEW.status
        USING ERRCODE = '23514';
    END IF;
  END IF;

  -- 7.d terminal appointments, or ones with a consultation, keep their time frame
  IF (NEW."startAt" IS DISTINCT FROM OLD."startAt" OR NEW."endAt" IS DISTINCT FROM OLD."endAt") THEN
    IF OLD.status IN ('COMPLETED', 'CANCELLED', 'ABSENT') THEN
      RAISE EXCEPTION 'MASANTE_E_FROZEN: a % appointment cannot be rescheduled', OLD.status
        USING ERRCODE = '23514';
    END IF;
    IF EXISTS (SELECT 1 FROM "Consultation" c WHERE c."appointmentId" = NEW.id) THEN
      RAISE EXCEPTION 'MASANTE_E_HAS_CONSULTATION: cannot reschedule an appointment that has a consultation'
        USING ERRCODE = '23514';
    END IF;
  END IF;

  RETURN NEW;
END $$;

CREATE TRIGGER appointment_lifecycle
  BEFORE INSERT OR UPDATE ON "Appointment"
  FOR EACH ROW EXECUTE FUNCTION enforce_appointment_lifecycle();

-- ---------------------------------------------------------------------
-- 8. APPOINTMENT vs WeeklySchedule / Unavailability / account status
--
-- Concurrency model (READ COMMITTED, the PostgreSQL / Prisma default):
--  * booking takes a SHARED advisory lock on the doctor (bookings do not
--    block each other; overlap between bookings is handled by the
--    exclusion constraints of section 3);
--  * declaring an unavailability takes the EXCLUSIVE lock on the same key,
--    so a booking and an unavailability for the same doctor are serialized
--    and the second one always sees the first one's committed data.
-- Do NOT run these transactions at REPEATABLE READ / SERIALIZABLE: the
-- snapshot would not see the other transaction's commit.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION enforce_appointment_availability() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public AS $$
DECLARE
  v_start timestamp;
  v_end   timestamp;
BEGIN
  -- Only ACTIVE appointments occupy a slot
  IF NEW.status NOT IN ('PLANNED', 'CONFIRMED') THEN
    RETURN NEW;
  END IF;

  -- On UPDATE, re-validate only when the time frame really changed
  IF TG_OP = 'UPDATE'
     AND NEW."startAt" = OLD."startAt" AND NEW."endAt" = OLD."endAt" THEN
    RETURN NEW;
  END IF;

  PERFORM pg_advisory_xact_lock_shared(
    hashtextextended('masante:doctor-availability:' || NEW."doctorId"::text, 0));

  -- Account status is checked at creation only (suspending a user later
  -- must not prevent cancelling / completing existing appointments).
  IF TG_OP = 'INSERT' THEN
    IF NOT EXISTS (SELECT 1 FROM "User" u WHERE u.id = NEW."doctorId"  AND u.status = 'ACTIVE') THEN
      RAISE EXCEPTION 'MASANTE_E_DOCTOR_NOT_ACTIVE: doctor % is not ACTIVE', NEW."doctorId"
        USING ERRCODE = '23514';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM "User" u WHERE u.id = NEW."patientId" AND u.status = 'ACTIVE') THEN
      RAISE EXCEPTION 'MASANTE_E_PATIENT_NOT_ACTIVE: patient % is not ACTIVE', NEW."patientId"
        USING ERRCODE = '23514';
    END IF;
  END IF;

  -- Local wall-clock interval
  v_start := NEW."startAt" AT TIME ZONE masante_timezone();
  v_end   := NEW."endAt"   AT TIME ZONE masante_timezone();

  IF v_start::date <> v_end::date THEN
    RAISE EXCEPTION 'MASANTE_E_CROSSES_MIDNIGHT: an appointment must start and end on the same local day'
      USING ERRCODE = '23514';
  END IF;

  -- Must lie entirely inside ONE active working period of that weekday
  IF NOT EXISTS (
    SELECT 1
    FROM "WeeklySchedule" w
    WHERE w."doctorId" = NEW."doctorId"
      AND w."isActive"
      AND weekday_index(w."dayOfWeek") = extract(isodow FROM v_start)::integer
      AND w."startTime" <= v_start::time
      AND w."endTime"   >= v_end::time
  ) THEN
    RAISE EXCEPTION 'MASANTE_E_OUTSIDE_SCHEDULE: the slot is outside the doctor working hours'
      USING ERRCODE = '23514';
  END IF;

  -- Must not intersect any declared unavailability
  IF EXISTS (
    SELECT 1
    FROM "Unavailability" un
    WHERE un."doctorId" = NEW."doctorId"
      AND un."startAt" < NEW."endAt"
      AND un."endAt"   > NEW."startAt"
  ) THEN
    RAISE EXCEPTION 'MASANTE_E_DOCTOR_UNAVAILABLE: the doctor is unavailable during this slot'
      USING ERRCODE = '23514';
  END IF;

  RETURN NEW;
END $$;

CREATE TRIGGER appointment_availability
  BEFORE INSERT OR UPDATE OF "startAt", "endAt" ON "Appointment"
  FOR EACH ROW EXECUTE FUNCTION enforce_appointment_availability();

-- Declaring an unavailability over FUTURE active appointments is rejected:
-- the doctor must cancel / move them first (annulerRdvExceptionnellement),
-- in the same transaction if desired. (BUSINESS POLICY — assumption. To
-- allow it, drop trigger unavailability_vs_appointments.)
CREATE OR REPLACE FUNCTION enforce_unavailability_vs_appointments() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public AS $$
BEGIN
  IF TG_OP = 'UPDATE'
     AND NEW."doctorId" = OLD."doctorId"
     AND NEW."startAt"  = OLD."startAt"
     AND NEW."endAt"    = OLD."endAt" THEN
    RETURN NEW;
  END IF;

  PERFORM pg_advisory_xact_lock(
    hashtextextended('masante:doctor-availability:' || NEW."doctorId"::text, 0));

  IF EXISTS (
    SELECT 1
    FROM "Appointment" a
    WHERE a."doctorId" = NEW."doctorId"
      AND a.status IN ('PLANNED', 'CONFIRMED')
      AND a."startAt" < NEW."endAt"
      AND a."endAt"   > NEW."startAt"
      AND a."endAt"   > now()
  ) THEN
    RAISE EXCEPTION 'MASANTE_E_HAS_APPOINTMENTS: active future appointments exist in this period; cancel them first'
      USING ERRCODE = '23514';
  END IF;

  RETURN NEW;
END $$;

CREATE TRIGGER unavailability_vs_appointments
  BEFORE INSERT OR UPDATE OF "doctorId", "startAt", "endAt" ON "Unavailability"
  FOR EACH ROW EXECUTE FUNCTION enforce_unavailability_vs_appointments();

-- ---------------------------------------------------------------------
-- 9. CONSULTATION / EVALUATION vs APPOINTMENT STATUS (INSERT and UPDATE)
--    FOR SHARE locks the appointment row until commit, so a concurrent
--    cancellation (which needs an exclusive row lock) waits and then sees
--    the consultation / evaluation in section 7.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION enforce_consultation_rules() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public AS $$
DECLARE
  s "AppointmentStatus";
BEGIN
  SELECT a.status INTO s FROM "Appointment" a WHERE a.id = NEW."appointmentId" FOR SHARE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'MASANTE_E_NO_APPOINTMENT: appointment % does not exist', NEW."appointmentId"
      USING ERRCODE = '23514';
  END IF;
  IF s NOT IN ('CONFIRMED', 'COMPLETED') THEN
    RAISE EXCEPTION 'MASANTE_E_CONSULTATION_STATUS: appointment status % does not allow a consultation', s
      USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER consultation_status_check
  BEFORE INSERT OR UPDATE OF "appointmentId" ON "Consultation"
  FOR EACH ROW EXECUTE FUNCTION enforce_consultation_rules();

CREATE OR REPLACE FUNCTION enforce_evaluation_rules() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public AS $$
DECLARE
  s "AppointmentStatus";
BEGIN
  SELECT a.status INTO s FROM "Appointment" a WHERE a.id = NEW."appointmentId" FOR SHARE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'MASANTE_E_NO_APPOINTMENT: appointment % does not exist', NEW."appointmentId"
      USING ERRCODE = '23514';
  END IF;
  IF s <> 'COMPLETED' THEN
    RAISE EXCEPTION 'MASANTE_E_EVALUATION_STATUS: only COMPLETED appointments can be evaluated (current: %)', s
      USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER evaluation_status_check
  BEFORE INSERT OR UPDATE OF "appointmentId" ON "Evaluation"
  FOR EACH ROW EXECUTE FUNCTION enforce_evaluation_rules();

-- ---------------------------------------------------------------------
-- 10. SUPABASE: ROW LEVEL SECURITY
--     Enabled with NO policies => the Supabase Data API roles (anon,
--     authenticated) can read/write nothing. Prisma connects with the
--     table-owner role (postgres), which bypasses RLS. This does NOT
--     replace authorization in Express.
-- ---------------------------------------------------------------------
ALTER TABLE "User"             ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Patient"          ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Doctor"           ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Administrator"    ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Specialty"        ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Cabinet"          ENABLE ROW LEVEL SECURITY;
ALTER TABLE "WeeklySchedule"   ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Unavailability"   ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Appointment"      ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Consultation"     ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Evaluation"       ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SubscriptionPlan" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Subscription"     ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Payment"          ENABLE ROW LEVEL SECURITY;

-- Optional defence in depth (Supabase only; uncomment if you never use the
-- Supabase Data API): remove table privileges from the API roles.
-- DO $$
-- BEGIN
--   IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon')
--      AND EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
--     REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated;
--     ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated;
--   END IF;
-- END $$;

-- ---------------------------------------------------------------------
-- 11. OPTIONAL: trigram indexes for doctor name search (ILIKE '%x%')
--     Disabled by default: on Supabase extensions usually live in the
--     "extensions" schema, so the operator class must be schema-qualified.
--     Adapt the schema name to where pg_trgm is installed, then uncomment.
-- ---------------------------------------------------------------------
-- CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA extensions;
-- CREATE INDEX user_last_name_trgm  ON "User" USING gin ("lastName"  extensions.gin_trgm_ops);
-- CREATE INDEX user_first_name_trgm ON "User" USING gin ("firstName" extensions.gin_trgm_ops);