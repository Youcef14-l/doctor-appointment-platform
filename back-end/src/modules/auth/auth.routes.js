import { Router } from "express";
import { authController } from "./auth.controller.js";
import { authenticate } from "../../middleware/authenticate.js";
import { validate } from "../../middleware/validate.js";
import { createRateLimiter } from "../../middleware/rateLimiter.js";
import {
  loginSchema,
  registerDoctorSchema,
  registerPatientSchema,
  unifiedRegisterSchema,
  updatePasswordSchema,
  updateProfileSchema,
} from "./auth.schema.js";

const router = Router();

const authRateLimit = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: "Too many authentication attempts. Please try again later.",
});

router.post(
  "/register",
  authRateLimit,
  validate({ body: unifiedRegisterSchema }),
  authController.registerUnified,
);
router.post(
  "/register/patient",
  authRateLimit,
  validate({ body: registerPatientSchema }),
  authController.registerPatient,
);
router.post(
  "/register/doctor",
  authRateLimit,
  validate({ body: registerDoctorSchema }),
  authController.registerDoctor,
);
router.post("/login", authRateLimit, validate({ body: loginSchema }), authController.login);

router.post("/logout", authenticate, authController.logout);
router.get("/me", authenticate, authController.getMe);
router.patch("/me", authenticate, validate({ body: updateProfileSchema }), authController.updateMe);
router.patch(
  "/password",
  authenticate,
  validate({ body: updatePasswordSchema }),
  authController.changePassword,
);

export default router;
