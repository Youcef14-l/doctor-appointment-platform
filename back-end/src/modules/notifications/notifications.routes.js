import { Router } from "express";
import { notificationsController } from "./notifications.controller.js";
import { authenticate } from "../../middleware/authenticate.js";
import { validate } from "../../middleware/validate.js";
import { idParamSchema } from "../../shared/validators/common.js";

const router = Router();

router.use(authenticate);

router.get("/me", notificationsController.listMe);
router.patch("/read-all", notificationsController.markAllRead);
router.patch(
  "/:id/read",
  validate({ params: idParamSchema }),
  notificationsController.markRead,
);

export default router;
