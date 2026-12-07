import { Router } from "express";
import { doctorsController } from "./doctors.controller.js";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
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
