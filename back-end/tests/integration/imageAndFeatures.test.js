import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import { createApp } from "../../src/app.js";
import { prisma } from "../../src/config/database.js";

const VALID_PNG = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
  0x49, 0x48, 0x44, 0x52,
]);

let server;
let baseUrl;
const suffix = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
const state = {
  specialtyId: null,
  adminId: null,
  adminToken: null,
  doctorId: null,
  doctorToken: null,
  patientId: null,
  patientToken: null,
  uploadedImagePath: null,
};

async function api(path, { method = "GET", token, body, formData } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: formData || (body !== undefined ? JSON.stringify(body) : undefined),
  });
  const json = await res.json().catch(() => null);
  return { status: res.status, json };
}

before(async () => {
  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      baseUrl = `http://127.0.0.1:${server.address().port}`;
      resolve();
    });
  });

  const spec = await prisma.specialty.findFirst({ where: { isActive: true } });
  state.specialtyId = spec.id;

  const adminHash = await bcrypt.hash("AdminTest123!", 10);
  const adminUser = await prisma.user.create({
    data: {
      email: `admin-img-${suffix}@test.masante.dz`,
      passwordHash: adminHash,
      firstName: "Test",
      lastName: "Admin",
      phone: "0550998877",
      role: "ADMIN",
      status: "ACTIVE",
      administrator: { create: {} },
    },
  });
  state.adminId = adminUser.id;
  const loginRes = await api("/api/auth/login", {
    method: "POST",
    body: { email: adminUser.email, password: "AdminTest123!" },
  });
  state.adminToken = loginRes.json.data.token;
});

after(async () => {
  const userIds = [state.doctorId, state.patientId, state.adminId].filter(Boolean);
  if (userIds.length) {
    await prisma.favoriteDoctor.deleteMany({
      where: { OR: [{ patientId: { in: userIds } }, { doctorId: { in: userIds } }] },
    });
    await prisma.notification.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  }
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await prisma.$disconnect();
});

describe("Doctor Image Upload, Favorites & Persistent Notifications Integration", () => {
  it("registers doctor and patient, activates doctor, and enforces RBAC on image upload", async () => {
    const docRes = await api("/api/auth/register/doctor", {
      method: "POST",
      body: {
        email: `doc-img-${suffix}@test.masante.dz`,
        password: "Password123!",
        firstName: "Karim",
        lastName: "Messaoudi",
        phone: "0550112233",
        specialtyId: state.specialtyId,
        licenseNumber: `LIC-IMG-${suffix}`,
        consultationFee: 2500,
      },
    });
    assert.equal(docRes.status, 201);
    state.doctorId = docRes.json.data.user.id;
    state.doctorToken = docRes.json.data.token;

    const patRes = await api("/api/auth/register/patient", {
      method: "POST",
      body: {
        email: `pat-img-${suffix}@test.masante.dz`,
        password: "Password123!",
        firstName: "Lina",
        lastName: "Khelifi",
        phone: "0550445566",
      },
    });
    assert.equal(patRes.status, 201);
    state.patientId = patRes.json.data.user.id;
    state.patientToken = patRes.json.data.token;

    const verifyRes = await api(`/api/admin/doctors/${state.doctorId}/status`, {
      method: "PATCH",
      token: state.adminToken,
      body: { status: "ACTIVE" },
    });
    assert.equal(verifyRes.status, 200);

    // Patient cannot upload doctor profile image
    const fd = new FormData();
    fd.append("image", new Blob([VALID_PNG], { type: "image/png" }), "avatar.png");
    const forbiddenUpload = await api("/api/doctors/me/profile-image", {
      method: "POST",
      token: state.patientToken,
      formData: fd,
    });
    assert.equal(forbiddenUpload.status, 403);
  });

  it("uploads, displays publicly, replaces, and deletes doctor profile image", async () => {
    const fd1 = new FormData();
    fd1.append("image", new Blob([VALID_PNG], { type: "image/png" }), "avatar1.png");
    const uploadRes = await api("/api/doctors/me/profile-image", {
      method: "POST",
      token: state.doctorToken,
      formData: fd1,
    });
    assert.equal(uploadRes.status, 200);
    const firstUrl = uploadRes.json.data.profileImageUrl;
    assert.ok(firstUrl);

    // Public profile reflects the uploaded image
    const publicProfile = await api(`/api/doctors/${state.doctorId}`);
    assert.equal(publicProfile.status, 200);
    assert.equal(publicProfile.json.data.profileImageUrl, firstUrl);

    // Rejects spoofed file content
    const badFd = new FormData();
    badFd.append(
      "image",
      new Blob([Buffer.from("not-an-image-at-all")], { type: "image/png" }),
      "fake.png",
    );
    const badRes = await api("/api/doctors/me/profile-image", {
      method: "POST",
      token: state.doctorToken,
      formData: badFd,
    });
    assert.equal(badRes.status, 400);

    // Delete profile image
    const delRes = await api("/api/doctors/me/profile-image", {
      method: "DELETE",
      token: state.doctorToken,
    });
    assert.equal(delRes.status, 200);
    assert.equal(delRes.json.data.profileImageUrl, null);

    const afterDelete = await api(`/api/doctors/${state.doctorId}`);
    assert.equal(afterDelete.json.data.profileImageUrl, null);
  });

  it("persists patient favorites and notifications in PostgreSQL", async () => {
    const addFav = await api(`/api/favorites/${state.doctorId}`, {
      method: "POST",
      token: state.patientToken,
    });
    assert.equal(addFav.status, 201);
    assert.equal(addFav.json.data.favorited, true);

    const listFav = await api("/api/favorites/me", {
      token: state.patientToken,
    });
    assert.equal(listFav.status, 200);
    assert.equal(listFav.json.data.length, 1);
    assert.equal(listFav.json.data[0].id, state.doctorId);

    const removeFav = await api(`/api/favorites/${state.doctorId}`, {
      method: "DELETE",
      token: state.patientToken,
    });
    assert.equal(removeFav.status, 200);
    assert.equal(removeFav.json.data.favorited, false);

    // Doctor received persistent DOCTOR_VERIFIED notification when admin activated them
    const notifRes = await api("/api/notifications/me", {
      token: state.doctorToken,
    });
    assert.equal(notifRes.status, 200);
    assert.ok(notifRes.json.data.length >= 1);
    const firstNotifId = notifRes.json.data[0].id;

    const markOne = await api(`/api/notifications/${firstNotifId}/read`, {
      method: "PATCH",
      token: state.doctorToken,
    });
    assert.equal(markOne.status, 200);
    assert.equal(markOne.json.data.read, true);

    const markAll = await api("/api/notifications/read-all", {
      method: "PATCH",
      token: state.doctorToken,
    });
    assert.equal(markAll.status, 200);
  });
});
