import { Router } from "express";
import { appointmentsController } from "./appointments.controller.js";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize, requireActiveAccount } from "../../middleware/authorize.js";
import { validate } from "../../middleware/validate.js";
import { ROLES } from "../../shared/constants/enums.js";
import { idParamSchema } from "../../shared/validators/common.js";
import {
  createAppointmentSchema,
  listAppointmentsQuerySchema,
  rescheduleAppointmentSchema,
  updateAppointmentStatusSchema,
} from "./appointments.schema.js";

const router = Router();

router.use(authenticate);

router.post(
  "/",
  authorize(ROLES.PATIENT),
  requireActiveAccount,
  validate({ body: createAppointmentSchema }),
  appointmentsController.create,
);

router.get(
  "/me",
  authorize(ROLES.PATIENT, ROLES.DOCTOR),
  validate({ query: listAppointmentsQuerySchema }),
  appointmentsController.listMe,
);

router.get(
  "/:id",
  authorize(ROLES.PATIENT, ROLES.DOCTOR, ROLES.ADMIN),
  validate({ params: idParamSchema }),
  appointmentsController.getById,
);

router.patch(
  "/:id/reschedule",
  authorize(ROLES.PATIENT, ROLES.DOCTOR),
  validate({ params: idParamSchema, body: rescheduleAppointmentSchema }),
  appointmentsController.reschedule,
);

router.patch(
  "/:id/status",
  authorize(ROLES.PATIENT, ROLES.DOCTOR, ROLES.ADMIN),
  validate({ params: idParamSchema, body: updateAppointmentStatusSchema }),
  appointmentsController.updateStatus,
);

export default router;
