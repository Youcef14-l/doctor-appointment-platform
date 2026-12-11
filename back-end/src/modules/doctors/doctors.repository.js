import { prisma } from "../../config/database.js";
import { ACCOUNT_STATUSES, APPOINTMENT_STATUSES } from "../../shared/constants/enums.js";
import { algiersDayBounds, getWeekdayForDate } from "../../shared/utils/timezone.js";

export const doctorsRepository = {
  async searchActiveDoctors({ q, specialtyId, specialty, city, date, maxFee }) {
    const where = {
      user: { status: ACCOUNT_STATUSES.ACTIVE },
      ...(specialtyId ? { specialtyId } : {}),
      ...(specialty
        ? { specialty: { name: { contains: specialty, mode: "insensitive" } } }
        : {}),
      ...(city
        ? { cabinet: { city: { contains: city, mode: "insensitive" } } }
        : {}),
      ...(maxFee !== undefined ? { consultationFee: { lte: maxFee } } : {}),
    };

    if (q) {
      where.OR = [
        { user: { firstName: { contains: q, mode: "insensitive" } } },
        { user: { lastName: { contains: q, mode: "insensitive" } } },
        { specialty: { name: { contains: q, mode: "insensitive" } } },
        { cabinet: { city: { contains: q, mode: "insensitive" } } },
      ];
    }

    if (date) {
      const weekday = getWeekdayForDate(date);
      const { startUtc, endUtc } = algiersDayBounds(date);
      where.weeklySchedules = {
        some: {
          dayOfWeek: weekday,
          isActive: true,
        },
      };
      // Exclude doctors completely blocked for the entire requested day
      where.NOT = {
        unavailabilities: {
          some: {
            startAt: { lte: startUtc },
            endAt: { gte: endUtc },
          },
        },
      };
    }

    return prisma.doctor.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            status: true,
          },
        },
        specialty: true,
        cabinet: true,
        weeklySchedules: {
          where: { isActive: true },
          orderBy: { startTime: "asc" },
        },
      },
    });
  },

  async findRatingsByDoctorIds(doctorIds) {
    if (!doctorIds.length) return new Map();

    const evaluations = await prisma.evaluation.findMany({
      where: {
        appointment: {
          doctorId: { in: doctorIds },
        },
      },
      select: {
        rating: true,
        appointment: {
          select: { doctorId: true },
        },
      },
    });

    const stats = new Map();
    for (const ev of evaluations) {
      const docId = ev.appointment.doctorId;
      const entry = stats.get(docId) || { sum: 0, count: 0 };
      entry.sum += ev.rating;
      entry.count += 1;
      stats.set(docId, entry);
    }

    const result = new Map();
    for (const [docId, entry] of stats.entries()) {
      result.set(docId, {
        averageRating: Number((entry.sum / entry.count).toFixed(2)),
        reviewCount: entry.count,
      });
    }
    return result;
  },

  findPublicDoctorById(doctorId) {
    return prisma.doctor.findUnique({
      where: { userId: doctorId },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            status: true,
          },
        },
        specialty: true,
        cabinet: true,
        weeklySchedules: {
          where: { isActive: true },
          orderBy: { startTime: "asc" },
        },
      },
    });
  },

  findDoctorEvaluations(doctorId, { limit = 50 } = {}) {
    return prisma.evaluation.findMany({
      where: {
        appointment: { doctorId },
      },
      orderBy: { evaluatedAt: "desc" },
      take: limit,
      select: {
        id: true,
        rating: true,
        comment: true,
        evaluatedAt: true,
        appointment: {
          select: {
            patient: {
              select: {
                user: {
                  select: { firstName: true, lastName: true },
                },
              },
            },
          },
        },
      },
    });
  },

  async findActiveCities() {
    const cabinets = await prisma.cabinet.findMany({
      where: {
        doctor: {
          user: { status: ACCOUNT_STATUSES.ACTIVE },
        },
      },
      select: { city: true },
      distinct: ["city"],
      orderBy: { city: "asc" },
    });
    return cabinets.map((c) => c.city);
  },

  async findPatientsForDoctor(doctorId) {
    const appointments = await prisma.appointment.findMany({
      where: { doctorId },
      orderBy: { startAt: "desc" },
      select: {
        id: true,
        startAt: true,
        status: true,
        patient: {
          select: {
            userId: true,
            dateOfBirth: true,
            gender: true,
            address: true,
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                phone: true,
                status: true,
              },
            },
          },
        },
      },
    });

    const map = new Map();
    for (const appt of appointments) {
      const p = appt.patient;
      if (!map.has(p.userId)) {
        map.set(p.userId, {
          id: p.userId,
          firstName: p.user.firstName,
          lastName: p.user.lastName,
          email: p.user.email,
          phone: p.user.phone,
          status: p.user.status,
          gender: p.gender,
          dateOfBirth: p.dateOfBirth,
          totalAppointments: 0,
          completedAppointments: 0,
          lastAppointmentAt: appt.startAt,
        });
      }
      const entry = map.get(p.userId);
      entry.totalAppointments += 1;
      if (appt.status === APPOINTMENT_STATUSES.COMPLETED) {
        entry.completedAppointments += 1;
      }
    }

    return Array.from(map.values());
  },

  findDoctorImageByUserId(doctorId) {
    return prisma.doctor.findUnique({
      where: { userId: doctorId },
      select: {
        userId: true,
        profileImageUrl: true,
        profileImagePath: true,
      },
    });
  },

  updateDoctorProfileImage(doctorId, { profileImageUrl, profileImagePath }) {
    return prisma.doctor.update({
      where: { userId: doctorId },
      data: {
        profileImageUrl,
        profileImagePath,
      },
      select: {
        userId: true,
        profileImageUrl: true,
        profileImagePath: true,
      },
    });
  },
};
