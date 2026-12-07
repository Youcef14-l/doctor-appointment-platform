import { Router } from "express";
import { paymentsController } from "./payments.controller.js";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { validate } from "../../middleware/validate.js";
import { ROLES } from "../../shared/constants/enums.js";
import { idParamSchema } from "../../shared/validators/common.js";
import { processPaymentSchema, verifyOfflinePaymentSchema } from "./payments.schema.js";

const router = Router();

router.use(authenticate);

router.get("/me", authorize(ROLES.DOCTOR), paymentsController.listMe);
router.post(
  "/process",
  authorize(ROLES.DOCTOR),
  validate({ body: processPaymentSchema }),
  paymentsController.process,
);
router.patch(
  "/:id/verify",
  authorize(ROLES.ADMIN),
  validate({ params: idParamSchema, body: verifyOfflinePaymentSchema }),
  paymentsController.verify,
);

export default router;
