import { describe, it } from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import { createAuthService } from "../../src/modules/auth/auth.service.js";
import { authorize, requireActiveAccount } from "../../src/middleware/authorize.js";
import { ACCOUNT_STATUSES, ROLES } from "../../src/shared/constants/enums.js";
import { isTokenRevoked } from "../../src/shared/utils/tokenBlacklist.js";

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-jwt-secret-key-at-least-32-chars";
process.env.DATABASE_URL = process.env.DATABASE_URL || "postgresql://localhost:5432/test";

describe("Auth Service & RBAC Middleware", () => {
  it("registers a patient, hashes password, and strips passwordHash from result", async () => {
    let savedHash = null;
    const mockRepo = {
      findByEmail: async () => null,
      createPatientUser: async (data) => {
        savedHash = data.passwordHash;
        return {
          id: "11111111-1111-1111-1111-111111111111",
          email: data.email,
          passwordHash: data.passwordHash,
          firstName: data.firstName,
          lastName: data.lastName,
          phone: data.phone,
          role: ROLES.PATIENT,
          status: ACCOUNT_STATUSES.ACTIVE,
        };
      },
    };

    const service = createAuthService(mockRepo);
    const result = await service.registerPatient({
      firstName: "Sarah",
      lastName: "Bensalem",
      email: "sarah@test.dz",
      phone: "0550112233",
      password: "Password123!",
    });

    assert.ok(result.token);
    assert.equal(result.user.passwordHash, undefined);
    assert.ok(savedHash && savedHash !== "Password123!");
    assert.equal(await bcrypt.compare("Password123!", savedHash), true);
  });

  it("rejects duplicate email registration with 409 Conflict", async () => {
    const mockRepo = {
      findByEmail: async () => ({ id: "existing-id" }),
    };
    const service = createAuthService(mockRepo);

    await assert.rejects(
      () =>
        service.registerPatient({
          firstName: "Sarah",
          lastName: "Bensalem",
          email: "dup@test.dz",
          phone: "0550112233",
          password: "Password123!",
        }),
      (err) => err.statusCode === 409,
    );
  });

  it("rejects login for suspended accounts and invalid passwords", async () => {
    const hash = await bcrypt.hash("CorrectPass123!", 4);
    const suspendedRepo = {
      findByEmail: async () => ({
        id: "u1",
        email: "u1@test.dz",
        passwordHash: hash,
        role: ROLES.PATIENT,
        status: ACCOUNT_STATUSES.SUSPENDED,
      }),
    };
    const service = createAuthService(suspendedRepo);

    await assert.rejects(
      () => service.login({ email: "u1@test.dz", password: "WrongPassword" }),
      (err) => err.statusCode === 401,
    );

    await assert.rejects(
      () => service.login({ email: "u1@test.dz", password: "CorrectPass123!" }),
      (err) => err.statusCode === 403,
    );
  });

  it("revokes JWT token on logout", () => {
    const service = createAuthService({});
    const token = "sample.jwt.token.for.logout.test";
    service.logout(token, { exp: Math.floor(Date.now() / 1000) + 3600 });
    assert.equal(isTokenRevoked(token), true);
  });

  it("enforces role and active status in authorization middlewares", () => {
    const guard = authorize(ROLES.ADMIN);
    let capturedErr = null;
    guard({ user: { role: ROLES.PATIENT } }, {}, (err) => {
      capturedErr = err;
    });
    assert.equal(capturedErr.statusCode, 403);

    let activeErr = null;
    requireActiveAccount(
      { user: { role: ROLES.DOCTOR, status: ACCOUNT_STATUSES.PENDING } },
      {},
      (err) => {
        activeErr = err;
      },
    );
    assert.equal(activeErr.statusCode, 403);
  });
});
