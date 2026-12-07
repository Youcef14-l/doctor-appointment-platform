import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";

process.env.NODE_ENV = "test";

import { createApp } from "../../src/app.js";
import { disconnectDatabase, prisma } from "../../src/config/database.js";

function getFutureDateByWeekday(targetJsDay, minDaysAhead = 14) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + minDaysAhead);
  while (d.getUTCDay() !== targetJsDay) {
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return d.toISOString().slice(0, 10);
}

describe("MaSanté API Integration Tests", () => {
  let server;
  let baseUrl;
  const suffix = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
  const createdUserIds = [];
  let specialtyId;

  let patient1Token;
  let patient2Token;
  let doctorToken;
  let doctorId;
  let adminToken;
  let bookedApptId;
  let cancelApptId;

  async function api(path, { method = "GET", token, body } = {}) {
    const headers = { "Content-Type": "application/json" };
    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const json = await res.json();
    return { status: res.status, json };
  }

  before(async () => {
    const app = createApp();
    await new Promise((resolve) => {
      server = app.listen(0, "127.0.0.1", () => {
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}/api`;
        resolve();
      });
    });

    const spec = await prisma.specialty.findFirst({ where: { isActive: true } });
    assert.ok(spec, "At least one active specialty must exist (run seed first)");
    specialtyId = spec.id;
  });

  after(async () => {
    // Clean up test records safely without touching seeded data
    if (createdUserIds.length > 0) {
      const appts = await prisma.appointment.findMany({
        where: {
          OR: [
            { patientId: { in: createdUserIds } },
            { doctorId: { in: createdUserIds } },
          ],
        },
        select: { id: true },
      });
      const apptIds = appts.map((a) => a.id);
      if (apptIds.length > 0) {
        await prisma.evaluation.deleteMany({ where: { appointmentId: { in: apptIds } } });
        await prisma.consultation.deleteMany({ where: { appointmentId: { in: apptIds } } });
        await prisma.appointment.deleteMany({ where: { id: { in: apptIds } } });
      }
      await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    }

    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await disconnectDatabase();
  });

  it("GET /api/health confirms database connectivity", async () => {
    const { status, json } = await api("/health");
    assert.equal(status, 200);
    assert.equal(json.success, true);
    assert.equal(json.data.status, "ok");
  });

  it("registers patients and a doctor, verifies RBAC, and supports logout", async () => {
    const p1 = await api("/auth/register/patient", {
      method: "POST",
      body: {
        firstName: "Test",
        lastName: "PatientOne",
        email: `p1-${suffix}@test.masante.dz`,
        phone: "0550001101",
        password: "Password123!",
      },
    });
    assert.equal(p1.status, 201);
    assert.ok(p1.json.data.token);
    assert.equal(p1.json.data.user.passwordHash, undefined);
    patient1Token = p1.json.data.token;
    createdUserIds.push(p1.json.data.user.id);

    const p2 = await api("/auth/register/patient", {
      method: "POST",
      body: {
        firstName: "Test",
        lastName: "PatientTwo",
        email: `p2-${suffix}@test.masante.dz`,
        phone: "0550001102",
        password: "Password123!",
      },
    });
    assert.equal(p2.status, 201);
    patient2Token = p2.json.data.token;
    createdUserIds.push(p2.json.data.user.id);

    const docRes = await api("/auth/register/doctor", {
      method: "POST",
      body: {
        firstName: "Test",
        lastName: "Doctor",
        email: `doc-${suffix}@test.masante.dz`,
        phone: "0550001103",
        password: "Password123!",
        specialtyId,
        licenseNumber: `LIC-${suffix}`,
        consultationFee: 2500,
        consultationDuration: 30,
        cabinet: {
          name: "Cabinet Test",
          address: "10 Rue Test",
          city: "Alger",
        },
      },
    });
    assert.equal(docRes.status, 201);
    assert.equal(docRes.json.data.user.status, "PENDING");
    doctorToken = docRes.json.data.token;
    doctorId = docRes.json.data.user.id;
    createdUserIds.push(doctorId);

    // RBAC checks
    const unauth = await api("/appointments/me");
    assert.equal(unauth.status, 401);

    const patientToAdmin = await api("/admin/dashboard", { token: patient1Token });
    assert.equal(patientToAdmin.status, 403);

    const patientToSchedule = await api("/availability/me/schedules", { token: patient1Token });
    assert.equal(patientToSchedule.status, 403);

    // Login as seeded admin & activate the test doctor
    const adminLogin = await api("/auth/login", {
      method: "POST",
      body: { email: "admin@masante.dz", password: "Admin123!" },
    });
    assert.equal(adminLogin.status, 200);
    adminToken = adminLogin.json.data.token;

    const activateDoc = await api(`/admin/doctors/${doctorId}/status`, {
      method: "PATCH",
      token: adminToken,
      body: { status: "ACTIVE" },
    });
    assert.equal(activateDoc.status, 200);
    assert.equal(activateDoc.json.data.status, "ACTIVE");

    // Verify logout revokes token
    const p2Logout = await api("/auth/logout", { method: "POST", token: patient2Token });
    assert.equal(p2Logout.status, 200);
    const afterLogout = await api("/auth/me", { token: patient2Token });
    assert.equal(afterLogout.status, 401);

    // Re-login patient 2 for concurrency test
    const p2Relogin = await api("/auth/login", {
      method: "POST",
      body: { email: `p2-${suffix}@test.masante.dz`, password: "Password123!" },
    });
    assert.equal(p2Relogin.status, 200);
    patient2Token = p2Relogin.json.data.token;
  });

  it("searches doctors with filters", async () => {
    const res = await api("/doctors?city=Alger");
    assert.equal(res.status, 200);
    assert.equal(res.json.success, true);
    assert.ok(res.json.data.some((d) => d.id === doctorId));
  });

  it("manages doctor availability and rejects overlapping schedules", async () => {
    const saveSchedule = await api("/availability/me/schedules", {
      method: "PUT",
      token: doctorToken,
      body: {
        schedules: [
          { dayOfWeek: "MONDAY", startTime: "09:00", endTime: "12:00", isActive: true },
        ],
      },
    });
    assert.equal(saveSchedule.status, 200);

    // Attempt adding overlapping Monday period
    const overlap = await api("/availability/me/schedules", {
      method: "POST",
      token: doctorToken,
      body: { dayOfWeek: "MONDAY", startTime: "11:00", endTime: "13:00", isActive: true },
    });
    assert.equal(overlap.status, 409);

    const monday = getFutureDateByWeekday(1);
    const slotsRes = await api(`/doctors/${doctorId}/available-slots?date=${monday}`);
    assert.equal(slotsRes.status, 200);
    assert.ok(slotsRes.json.data.slots.some((s) => s.startTime === "09:00" && s.available));
  });

  it("prevents double booking under concurrent requests and enforces schedule boundaries", async () => {
    const futureMonday = getFutureDateByWeekday(1);

    // Outside schedule (15:00 on Monday when schedule is 09:00-12:00)
    const outsideRes = await api("/appointments", {
      method: "POST",
      token: patient1Token,
      body: {
        doctorId,
        date: futureMonday,
        startTime: "15:00",
        reason: "Outside working hours",
      },
    });
    assert.equal(outsideRes.status, 400);

    // Past booking
    const pastRes = await api("/appointments", {
      method: "POST",
      token: patient1Token,
      body: {
        doctorId,
        date: "2020-01-06",
        startTime: "09:00",
        reason: "Past test",
      },
    });
    assert.equal(pastRes.status, 400);

    // Concurrent booking of the exact same slot by two patients
    const [r1, r2] = await Promise.all([
      api("/appointments", {
        method: "POST",
        token: patient1Token,
        body: { doctorId, date: futureMonday, startTime: "09:00", reason: "Concurrent A" },
      }),
      api("/appointments", {
        method: "POST",
        token: patient2Token,
        body: { doctorId, date: futureMonday, startTime: "09:00", reason: "Concurrent B" },
      }),
    ]);

    const statuses = [r1.status, r2.status].sort();
    assert.deepEqual(statuses, [201, 409]);

    const winner = r1.status === 201 ? r1 : r2;
    bookedApptId = winner.json.data.id;
    assert.equal(winner.json.data.status, "PLANNED");

    // Verify winner token for later evaluation
    if (r2.status === 201) {
      patient1Token = patient2Token;
    }
  });

  it("executes full lifecycle: confirm -> consultation/complete -> evaluate -> reject duplicate", async () => {
    const confirmRes = await api(`/appointments/${bookedApptId}/status`, {
      method: "PATCH",
      token: doctorToken,
      body: { status: "CONFIRMED" },
    });
    assert.equal(confirmRes.status, 200);
    assert.equal(confirmRes.json.data.status, "CONFIRMED");

    const consultRes = await api("/consultations", {
      method: "POST",
      token: doctorToken,
      body: {
        appointmentId: bookedApptId,
        report: "Examen clinique normal.",
        markCompleted: true,
      },
    });
    assert.equal(consultRes.status, 201);

    const evalRes = await api("/evaluations", {
      method: "POST",
      token: patient1Token,
      body: {
        appointmentId: bookedApptId,
        rating: 5,
        comment: "Très professionnel.",
      },
    });
    assert.equal(evalRes.status, 201);

    const dupEvalRes = await api("/evaluations", {
      method: "POST",
      token: patient1Token,
      body: {
        appointmentId: bookedApptId,
        rating: 4,
        comment: "Duplicate",
      },
    });
    assert.equal(dupEvalRes.status, 409);
  });

  it("allows cancellation and rejects invalid state transitions", async () => {
    const futureMonday = getFutureDateByWeekday(1, 21);
    const bookRes = await api("/appointments", {
      method: "POST",
      token: patient1Token,
      body: {
        doctorId,
        date: futureMonday,
        startTime: "10:00",
        reason: "To be cancelled",
      },
    });
    assert.equal(bookRes.status, 201);
    cancelApptId = bookRes.json.data.id;

    const cancelRes = await api(`/appointments/${cancelApptId}/status`, {
      method: "PATCH",
      token: patient1Token,
      body: { status: "CANCELLED", cancellationReason: "Empêchement" },
    });
    assert.equal(cancelRes.status, 200);
    assert.equal(cancelRes.json.data.status, "CANCELLED");

    const invalidRes = await api(`/appointments/${cancelApptId}/status`, {
      method: "PATCH",
      token: doctorToken,
      body: { status: "CONFIRMED" },
    });
    assert.equal(invalidRes.status, 409);
  });
});
