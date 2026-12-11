import { Router } from "express";
import { doctorsController } from "./doctors.controller.js";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { uploadSingleImage } from "../../middleware/upload.js";
import { validate } from "../../middleware/validate.js";
import { ROLES } from "../../shared/constants/enums.js";
import { idParamSchema } from "../../shared/validators/common.js";
import { doctorSlotsQuerySchema, searchDoctorsQuerySchema } from "./doctors.schema.js";

const router = Router();

router.get("/cities", doctorsController.cities);
router.get(
  "/me/patients",
  authenticate,
  authorize(ROLES.DOCTOR),
  doctorsController.listMyPatients,
);
router.post(
  "/me/profile-image",
  authenticate,
  authorize(ROLES.DOCTOR),
  uploadSingleImage("image"),
  doctorsController.uploadProfileImage,
);
router.delete(
  "/me/profile-image",
  authenticate,
  authorize(ROLES.DOCTOR),
  doctorsController.deleteProfileImage,
);

router.get(
  "/",
  validate({ query: searchDoctorsQuerySchema }),
  doctorsController.search,
);
router.get(
  "/:id",
  validate({ params: idParamSchema }),
  doctorsController.getById,
);
router.get(
  "/:id/available-slots",
  validate({ params: idParamSchema, query: doctorSlotsQuerySchema }),
  doctorsController.getAvailableSlots,
);

export default router;
