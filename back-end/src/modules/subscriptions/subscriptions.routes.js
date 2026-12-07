import { Router } from "express";
import { subscriptionsController } from "./subscriptions.controller.js";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { validate } from "../../middleware/validate.js";
import { ROLES } from "../../shared/constants/enums.js";
import { idParamSchema } from "../../shared/validators/common.js";
import {
  createPlanSchema,
  createSubscriptionSchema,
  updatePlanSchema,
} from "./subscriptions.schema.js";

const router = Router();

// Public pricing catalog
router.get("/plans", subscriptionsController.listPlans);

router.use(authenticate);

// Admin plan management
router.post(
  "/plans",
  authorize(ROLES.ADMIN),
  validate({ body: createPlanSchema }),
  subscriptionsController.createPlan,
);
router.patch(
  "/plans/:id",
  authorize(ROLES.ADMIN),
  validate({ params: idParamSchema, body: updatePlanSchema }),
  subscriptionsController.updatePlan,
);

// Doctor subscription endpoints
router.get("/me", authorize(ROLES.DOCTOR), subscriptionsController.getMe);
router.post(
  "/",
  authorize(ROLES.DOCTOR),
  validate({ body: createSubscriptionSchema }),
  subscriptionsController.subscribe,
);
router.patch(
  "/:id/cancel",
  authorize(ROLES.DOCTOR),
  validate({ params: idParamSchema }),
  subscriptionsController.cancel,
);

export default router;
