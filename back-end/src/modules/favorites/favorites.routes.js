import { Router } from "express";
import { z } from "zod";
import { favoritesController } from "./favorites.controller.js";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { validate } from "../../middleware/validate.js";
import { ROLES } from "../../shared/constants/enums.js";
import { uuidSchema } from "../../shared/validators/common.js";

const doctorIdParamSchema = z.object({
  doctorId: uuidSchema,
});

const router = Router();

router.use(authenticate, authorize(ROLES.PATIENT));

router.get("/me", favoritesController.listMe);
router.post(
  "/:doctorId",
  validate({ params: doctorIdParamSchema }),
  favoritesController.add,
);
router.delete(
  "/:doctorId",
  validate({ params: doctorIdParamSchema }),
  favoritesController.remove,
);

export default router;
