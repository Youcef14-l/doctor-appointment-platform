import { Router } from "express";
import { consultationsController } from "./consultations.controller.js";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { validate } from "../../middleware/validate.js";
import { ROLES } from "../../shared/constants/enums.js";
import { idParamSchema } from "../../shared/validators/common.js";
import {
  appointmentIdParamSchema,
  createConsultationSchema,
  updateConsultationSchema,
} from "./consultations.schema.js";

const router = Router();

router.use(authenticate);

router.post(
  "/",
  authorize(ROLES.DOCTOR),
  validate({ body: createConsultationSchema }),
  consultationsController.create,
);

router.patch(
  "/:id",
  authorize(ROLES.DOCTOR),
  validate({ params: idParamSchema, body: updateConsultationSchema }),
  consultationsController.update,
);

router.get(
  "/appointment/:appointmentId",
  authorize(ROLES.DOCTOR, ROLES.PATIENT),
  validate({ params: appointmentIdParamSchema }),
  consultationsController.getByAppointment,
);

export default router;
