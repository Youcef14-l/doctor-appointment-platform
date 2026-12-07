import { Router } from "express";
import { availabilityController } from "./availability.controller.js";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { validate } from "../../middleware/validate.js";
import { ROLES } from "../../shared/constants/enums.js";
import { idParamSchema } from "../../shared/validators/common.js";
import {
  availableSlotsQuerySchema,
  createUnavailabilitySchema,
  replaceWeeklyScheduleSchema,
  schedulePeriodSchema,
  updateSchedulePeriodSchema,
} from "./availability.schema.js";

const router = Router();

// Public slot lookup
router.get(
  "/doctors/:id/slots",
  validate({ params: idParamSchema, query: availableSlotsQuerySchema }),
  availabilityController.getDoctorSlots,
);

// Doctor availability management
router.use("/me", authenticate, authorize(ROLES.DOCTOR));

router.get("/me/schedules", availabilityController.listMySchedules);
router.post(
  "/me/schedules",
  validate({ body: schedulePeriodSchema }),
  availabilityController.addSchedulePeriod,
);
router.put(
  "/me/schedules",
  validate({ body: replaceWeeklyScheduleSchema }),
  availabilityController.replaceWeeklySchedule,
);
router.patch(
  "/me/schedules/:id",
  validate({ params: idParamSchema, body: updateSchedulePeriodSchema }),
  availabilityController.updateSchedulePeriod,
);
router.delete(
  "/me/schedules/:id",
  validate({ params: idParamSchema }),
  availabilityController.deleteSchedulePeriod,
);

router.get("/me/unavailabilities", availabilityController.listMyUnavailabilities);
router.post(
  "/me/unavailabilities",
  validate({ body: createUnavailabilitySchema }),
  availabilityController.createUnavailability,
);
router.delete(
  "/me/unavailabilities/:id",
  validate({ params: idParamSchema }),
  availabilityController.deleteUnavailability,
);

export default router;
