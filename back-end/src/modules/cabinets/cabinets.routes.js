import { Router } from "express";
import { cabinetsController } from "./cabinets.controller.js";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { validate } from "../../middleware/validate.js";
import { ROLES } from "../../shared/constants/enums.js";
import { upsertCabinetSchema } from "./cabinets.schema.js";

const router = Router();

router.use(authenticate, authorize(ROLES.DOCTOR));

router.get("/me", cabinetsController.getMe);
router.put("/me", validate({ body: upsertCabinetSchema }), cabinetsController.upsertMe);
router.delete("/me", cabinetsController.deleteMe);

export default router;
