import { administrationRepository } from "./administration.repository.js";
import { ConflictError, NotFoundError } from "../../shared/errors/AppError.js";
import { ACCOUNT_STATUSES, ROLES } from "../../shared/constants/enums.js";
import { buildPaginationMeta } from "../../shared/utils/pagination.js";
import { toAlgiersParts } from "../../shared/utils/timezone.js";
import { domainEventBus } from "../notifications/notifications.observers.js";
import { DOMAIN_EVENTS } from "../notifications/notifications.events.js";

const DAY_LABELS = {
  MONDAY: "Lun",
  TUESDAY: "Mar",
  WEDNESDAY: "Mer",
  THURSDAY: "Jeu",
  FRIDAY: "Ven",
  SATURDAY: "Sam",
  SUNDAY: "Dim",
};

function buildWeeklySeries(appointments) {
  const orderedDays = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"];
  const counts = Object.fromEntries(orderedDays.map((d) => [d, 0]));
  for (const a of appointments) {
    const { weekday } = toAlgiersParts(a.startAt);
    counts[weekday] = (counts[weekday] || 0) + 1;
  }
  return orderedDays.map((d) => ({
    name: DAY_LABELS[d],
    value: counts[d],
  }));
}

export function createAdministrationService(
  repo = administrationRepository,
  eventBus = domainEventBus,
) {
  return {
    async getDashboardStats() {
      const { counts, recentAppointments } = await repo.getPlatformStats();
      return {
        counts,
        weeklyActivity: buildWeeklySeries(recentAppointments),
      };
    },

    async listUsers(query, pagination) {
      const where = {
        ...(query.role ? { role: query.role } : {}),
        ...(query.status ? { status: query.status } : {}),
      };
      if (query.q) {
        where.OR = [
          { firstName: { contains: query.q, mode: "insensitive" } },
          { lastName: { contains: query.q, mode: "insensitive" } },
          { email: { contains: query.q, mode: "insensitive" } },
        ];
      }

      const { total, items } = await repo.findUsers({
        where,
        skip: pagination.skip,
        take: pagination.take,
      });

      return {
        items: items.map((u) => ({
          ...u,
          doctor: u.doctor
            ? {
                ...u.doctor,
                consultationFee: Number(u.doctor.consultationFee),
              }
            : null,
        })),
        meta: buildPaginationMeta(total, pagination.page, pagination.limit),
      };
    },

    async updateDoctorStatus(doctorId, status, adminId) {
      const user = await repo.findUserById(doctorId);
      if (!user || user.role !== ROLES.DOCTOR) {
        throw new NotFoundError("Doctor account not found.");
      }

      const updated = await repo.updateDoctorAccountStatus({
        doctorId,
        status,
        adminId,
      });

      if (status === ACCOUNT_STATUSES.ACTIVE) {
        await eventBus.publish(
          DOMAIN_EVENTS.DOCTOR_VERIFIED,
          { doctorUser: updated },
          `doc-verified-${doctorId}`,
        );
      }

      return {
        ...updated,
        doctor: updated.doctor
          ? {
              ...updated.doctor,
              consultationFee: Number(updated.doctor.consultationFee),
            }
          : null,
      };
    },

    async updateUserStatus(targetUserId, status, actingAdminId) {
      if (targetUserId === actingAdminId && status !== ACCOUNT_STATUSES.ACTIVE) {
        throw new ConflictError("You cannot deactivate or suspend your own administrator account.");
      }

      const user = await repo.findUserById(targetUserId);
      if (!user) {
        throw new NotFoundError("User not found.");
      }

      if (user.role === ROLES.DOCTOR) {
        return this.updateDoctorStatus(targetUserId, status, actingAdminId);
      }

      return repo.updateUserStatus(targetUserId, status);
    },

    async listAppointments(query, pagination) {
      const where = {
        ...(query.status ? { status: query.status } : {}),
      };
      if (query.q) {
        where.OR = [
          { reason: { contains: query.q, mode: "insensitive" } },
          {
            doctor: {
              user: {
                OR: [
                  { firstName: { contains: query.q, mode: "insensitive" } },
                  { lastName: { contains: query.q, mode: "insensitive" } },
                ],
              },
            },
          },
          {
            patient: {
              user: {
                OR: [
                  { firstName: { contains: query.q, mode: "insensitive" } },
                  { lastName: { contains: query.q, mode: "insensitive" } },
                ],
              },
            },
          },
        ];
      }

      const { total, items } = await repo.findAppointments({
        where,
        skip: pagination.skip,
        take: pagination.take,
      });

      return {
        items: items.map((a) => {
          const parts = toAlgiersParts(a.startAt);
          return {
            id: a.id,
            startAt: a.startAt,
            endAt: a.endAt,
            date: parts.dateStr,
            startTime: parts.timeStr,
            status: a.status,
            reason: a.reason,
            patient: a.patient?.user,
            doctor: a.doctor
              ? {
                  ...a.doctor.user,
                  specialty: a.doctor.specialty?.name,
                }
              : null,
          };
        }),
        meta: buildPaginationMeta(total, pagination.page, pagination.limit),
      };
    },

    async listSubscriptions(pagination) {
      const { total, items } = await repo.findSubscriptions(pagination);
      return {
        items: items.map((s) => ({
          ...s,
          priceAtSubscription: Number(s.priceAtSubscription),
          plan: s.plan ? { ...s.plan, price: Number(s.plan.price) } : null,
        })),
        meta: buildPaginationMeta(total, pagination.page, pagination.limit),
      };
    },

    async listPayments(pagination) {
      const { total, items } = await repo.findPayments(pagination);
      return {
        items: items.map((p) => ({
          ...p,
          amount: Number(p.amount),
        })),
        meta: buildPaginationMeta(total, pagination.page, pagination.limit),
      };
    },
  };
}

export const administrationService = createAdministrationService();
