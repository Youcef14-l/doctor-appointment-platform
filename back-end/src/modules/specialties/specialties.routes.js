import { Router } from "express";
import { specialtiesController } from "./specialties.controller.js";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { validate } from "../../middleware/validate.js";
import { ROLES } from "../../shared/constants/enums.js";
import { idParamSchema } from "../../shared/validators/common.js";
import {
  createSpecialtySchema,
  listSpecialtiesQuerySchema,
  updateSpecialtySchema,
} from "./specialties.schema.js";

const router = Router();

router.get(
  "/",
  validate({ query: listSpecialtiesQuerySchema }),
  specialtiesController.list,
);

router.post(
  "/",
  authenticate,
  authorize(ROLES.ADMIN),
  validate({ body: createSpecialtySchema }),
  specialtiesController.create,
);

router.patch(
  "/:id",
  authenticate,
  authorize(ROLES.ADMIN),
  validate({ params: idParamSchema, body: updateSpecialtySchema }),
  specialtiesController.update,
);

router.delete(
  "/:id",
  authenticate,
  authorize(ROLES.ADMIN),
  validate({ params: idParamSchema }),
  specialtiesController.remove,
);

export default router;
