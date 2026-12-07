import { Router } from "express";
import { administrationController } from "./administration.controller.js";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { validate } from "../../middleware/validate.js";
import { ROLES } from "../../shared/constants/enums.js";
import { idParamSchema, paginationQuerySchema } from "../../shared/validators/common.js";
import {
  listAdminAppointmentsQuerySchema,
  listAdminUsersQuerySchema,
  updateAccountStatusSchema,
} from "./administration.schema.js";

const router = Router();

router.use(authenticate, authorize(ROLES.ADMIN));

router.get("/dashboard", administrationController.dashboard);
router.get(
  "/users",
  validate({ query: listAdminUsersQuerySchema }),
  administrationController.listUsers,
);
router.get(
  "/doctors",
  validate({ query: listAdminUsersQuerySchema }),
  administrationController.listDoctors,
);
router.get(
  "/patients",
  validate({ query: listAdminUsersQuerySchema }),
  administrationController.listPatients,
);
router.patch(
  "/doctors/:id/status",
  validate({ params: idParamSchema, body: updateAccountStatusSchema }),
  administrationController.updateDoctorStatus,
);
router.patch(
  "/users/:id/status",
  validate({ params: idParamSchema, body: updateAccountStatusSchema }),
  administrationController.updateUserStatus,
);
router.get(
  "/appointments",
  validate({ query: listAdminAppointmentsQuerySchema }),
  administrationController.listAppointments,
);
router.get(
  "/subscriptions",
  validate({ query: paginationQuerySchema }),
  administrationController.listSubscriptions,
);
router.get(
  "/payments",
  validate({ query: paginationQuerySchema }),
  administrationController.listPayments,
);

export default router;
