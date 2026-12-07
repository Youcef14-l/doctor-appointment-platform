import { Router } from "express";
import { evaluationsController } from "./evaluations.controller.js";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { validate } from "../../middleware/validate.js";
import { ROLES } from "../../shared/constants/enums.js";
import { idParamSchema } from "../../shared/validators/common.js";
import {
  createEvaluationSchema,
  doctorIdParamSchema,
  updateEvaluationSchema,
} from "./evaluations.schema.js";

const router = Router();

router.get("/highlights", evaluationsController.highlights);
router.get(
  "/doctor/:doctorId",
  validate({ params: doctorIdParamSchema }),
  evaluationsController.listByDoctor,
);

router.use(authenticate);

router.get(
  "/me",
  authorize(ROLES.DOCTOR, ROLES.PATIENT),
  evaluationsController.listMe,
);

router.post(
  "/",
  authorize(ROLES.PATIENT),
  validate({ body: createEvaluationSchema }),
  evaluationsController.create,
);

router.patch(
  "/:id",
  authorize(ROLES.PATIENT),
  validate({ params: idParamSchema, body: updateEvaluationSchema }),
  evaluationsController.update,
);

router.delete(
  "/:id",
  authorize(ROLES.PATIENT, ROLES.ADMIN),
  validate({ params: idParamSchema }),
  evaluationsController.remove,
);

export default router;
