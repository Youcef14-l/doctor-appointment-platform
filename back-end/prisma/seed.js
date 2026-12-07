import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { algiersDateTimeToUtc, parseTimeToDbDate } from "../src/shared/utils/timezone.js";

const prisma = new PrismaClient();

const SPECIALTIES = [
  { name: "Cardiologie", description: "Diagnostic et suivi des maladies cardiovasculaires." },
  { name: "Généraliste", description: "Médecine générale et suivi médical quotidien." },
  { name: "Gynécologie", description: "Santé de la femme, suivi de grossesse et dépistage." },
  { name: "Ophtalmologie", description: "Bilan visuel, suivi et soins oculaires." },
  { name: "Pédiatrie", description: "Soins médicaux dédiés aux nourrissons, enfants et adolescents." },
  { name: "Dermatologie", description: "Prise en charge des affections cutanées." },
];

const PLANS = [
  {
    name: "Essentiel",
    price: 2500,
    currency: "DZD",
    durationMonths: 1,
    maxAppointments: 50,
    isActive: true,
  },
  {
    name: "Professionnel",
    price: 4500,
    currency: "DZD",
    durationMonths: 1,
    maxAppointments: 150,
    isActive: true,
  },
  {
    name: "Annuel",
    price: 45000,
    currency: "DZD",
    durationMonths: 12,
    maxAppointments: 2000,
    isActive: true,
  },
];

const DOCTORS = [
  {
    email: "amel.benali@masante.dz",
    firstName: "Amel",
    lastName: "Benali",
    phone: "0550112233",
    specialty: "Cardiologie",
    licenseNumber: "ALG-13001",
    fee: 2500,
    duration: 30,
    status: "ACTIVE",
    biography:
      "Cardiologue expérimentée, à l’écoute de ses patients pour le dépistage, la prévention et le suivi cardiovasculaire.",
    cabinet: {
      name: "Cabinet Médical El-Azhar",
      address: "12, rue Didouche Mourad",
      city: "Alger",
      phone: "021631122",
      description: "Cabinet équipé pour ECG et échocardiographie.",
    },
  },
  {
    email: "karim.boudiaf@masante.dz",
    firstName: "Karim",
    lastName: "Boudiaf",
    phone: "0550223344",
    specialty: "Généraliste",
    licenseNumber: "ALG-13002",
    fee: 2000,
    duration: 30,
    status: "ACTIVE",
    biography:
      "Médecin généraliste assurant le suivi familial, les bilans de santé et la prise en charge des urgences courantes.",
    cabinet: {
      name: "Centre Médical Es-Senia",
      address: "45, boulevard de l'ALN",
      city: "Oran",
      phone: "041334455",
      description: "Consultations sur rendez-vous du dimanche au jeudi.",
    },
  },
  {
    email: "nadia.mansouri@masante.dz",
    firstName: "Nadia",
    lastName: "Mansouri",
    phone: "0550334455",
    specialty: "Gynécologie",
    licenseNumber: "ALG-13003",
    fee: 3000,
    duration: 30,
    status: "ACTIVE",
    biography:
      "Gynécologue-obstétricienne dédiée à l'accompagnement bienveillant des patientes à chaque étape.",
    cabinet: {
      name: "Cabinet Cirta Santé",
      address: "8, avenue Abane Ramdane",
      city: "Constantine",
      phone: "031921100",
      description: "Suivi obstétrical et échographies.",
    },
  },
  {
    email: "yasmine.belaid@masante.dz",
    firstName: "Yasmine",
    lastName: "Belaïd",
    phone: "0550445566",
    specialty: "Ophtalmologie",
    licenseNumber: "ALG-13004",
    fee: 2500,
    duration: 30,
    status: "ACTIVE",
    biography:
      "Spécialiste en ophtalmologie médicale et dépistage des troubles visuels pour adultes et enfants.",
    cabinet: {
      name: "Clinique Vision Blida",
      address: "21, rue Ben Boulaïd",
      city: "Blida",
      phone: "025402211",
      description: "Examens ophtalmologiques complets.",
    },
  },
  {
    email: "samir.haddad@masante.dz",
    firstName: "Samir",
    lastName: "Haddad",
    phone: "0550556677",
    specialty: "Pédiatrie",
    licenseNumber: "ALG-13005",
    fee: 2200,
    duration: 30,
    status: "ACTIVE",
    biography:
      "Pédiatre attentif au développement de l’enfant, à la vaccination et au suivi pédiatrique régulier.",
    cabinet: {
      name: "Cabinet Pédiatrique Seybouse",
      address: "17, cours de la Révolution",
      city: "Annaba",
      phone: "038867788",
      description: "Espace adapté aux nourrissons et enfants.",
    },
  },
  {
    email: "sarah.hamidi@masante.dz",
    firstName: "Sarah",
    lastName: "Hamidi",
    phone: "0550667788",
    specialty: "Dermatologie",
    licenseNumber: "ALG-13006",
    fee: 2800,
    duration: 30,
    status: "PENDING",
    biography:
      "Dermatologue spécialisée dans le diagnostic et le traitement des affections de la peau.",
    cabinet: {
      name: "Cabinet Dermato Sétif",
      address: "5, rue des Frères Meslem",
      city: "Sétif",
      phone: "036901122",
      description: "Consultations dermatologiques.",
    },
  },
];

const PATIENTS = [
  {
    email: "sarah.bensalem@masante.dz",
    firstName: "Sarah",
    lastName: "Bensalem",
    phone: "0551122334",
    gender: "FEMALE",
    address: "Hydra, Alger",
    dateOfBirth: "1995-04-12",
  },
  {
    email: "mohamed.amari@masante.dz",
    firstName: "Mohamed",
    lastName: "Amari",
    phone: "0552233445",
    gender: "MALE",
    address: "Bir Mourad Raïs, Alger",
    dateOfBirth: "1988-09-21",
  },
  {
    email: "lina.kaci@masante.dz",
    firstName: "Lina",
    lastName: "Kaci",
    phone: "0553344556",
    gender: "FEMALE",
    address: "Sidi M'Hamed, Alger",
    dateOfBirth: "1998-01-17",
  },
];

const WORKING_DAYS = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "SATURDAY"];

function nextWeekdayDateStr(targetJsDay) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + 1);
  while (d.getUTCDay() !== targetJsDay) {
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return d.toISOString().slice(0, 10);
}

function pastWeekdayDateStr(targetJsDay) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - 2);
  while (d.getUTCDay() !== targetJsDay) {
    d.setUTCDate(d.getUTCDate() - 1);
  }
  return d.toISOString().slice(0, 10);
}

async function seed() {
  console.info("Seeding MaSanté database...");
  const passwordHash = await bcrypt.hash("Password123!", 10);
  const adminHash = await bcrypt.hash("Admin123!", 10);

  // 1. Specialties
  const specialtyMap = new Map();
  for (const s of SPECIALTIES) {
    const rec = await prisma.specialty.upsert({
      where: { name: s.name },
      update: { description: s.description, isActive: true },
      create: s,
    });
    specialtyMap.set(s.name, rec);
  }

  // 2. Subscription Plans
  const planMap = new Map();
  for (const p of PLANS) {
    const rec = await prisma.subscriptionPlan.upsert({
      where: { name: p.name },
      update: {
        price: p.price,
        durationMonths: p.durationMonths,
        maxAppointments: p.maxAppointments,
        isActive: p.isActive,
      },
      create: p,
    });
    planMap.set(p.name, rec);
  }

  // 3. Administrator
  let adminUser = await prisma.user.findUnique({
    where: { email: "admin@masante.dz" },
  });
  if (!adminUser) {
    adminUser = await prisma.user.create({
      data: {
        email: "admin@masante.dz",
        passwordHash: adminHash,
        firstName: "Nabil",
        lastName: "Admin",
        phone: "021000001",
        role: "ADMIN",
        status: "ACTIVE",
        administrator: { create: {} },
      },
    });
  }

  // 4. Doctors + Cabinets + WeeklySchedules
  const doctorUsers = [];
  for (const doc of DOCTORS) {
    let existing = await prisma.user.findUnique({ where: { email: doc.email } });
    if (!existing) {
      const specialty = specialtyMap.get(doc.specialty);
      existing = await prisma.user.create({
        data: {
          email: doc.email,
          passwordHash,
          firstName: doc.firstName,
          lastName: doc.lastName,
          phone: doc.phone,
          role: "DOCTOR",
          status: doc.status,
          doctor: {
            create: {
              licenseNumber: doc.licenseNumber,
              biography: doc.biography,
              specialtyId: specialty.id,
              consultationFee: doc.fee,
              consultationDuration: doc.duration,
              verifiedAt: doc.status === "ACTIVE" ? new Date() : null,
              verifiedById: doc.status === "ACTIVE" ? adminUser.id : null,
              cabinet: {
                create: doc.cabinet,
              },
              weeklySchedules: {
                create: WORKING_DAYS.flatMap((dayOfWeek) => [
                  {
                    dayOfWeek,
                    startTime: parseTimeToDbDate("08:00"),
                    endTime: parseTimeToDbDate("12:00"),
                    isActive: true,
                  },
                  {
                    dayOfWeek,
                    startTime: parseTimeToDbDate("13:00"),
                    endTime: parseTimeToDbDate("16:30"),
                    isActive: true,
                  },
                ]),
              },
            },
          },
        },
      });
    }
    doctorUsers.push(existing);
  }

  // 5. Patients
  const patientUsers = [];
  for (const p of PATIENTS) {
    let existing = await prisma.user.findUnique({ where: { email: p.email } });
    if (!existing) {
      existing = await prisma.user.create({
        data: {
          email: p.email,
          passwordHash,
          firstName: p.firstName,
          lastName: p.lastName,
          phone: p.phone,
          role: "PATIENT",
          status: "ACTIVE",
          patient: {
            create: {
              gender: p.gender,
              address: p.address,
              dateOfBirth: new Date(p.dateOfBirth),
            },
          },
        },
      });
    }
    patientUsers.push(existing);
  }

  // 6. Active Subscription + Payment for Dr Amel Benali
  const amel = doctorUsers[0];
  const proPlan = planMap.get("Professionnel");
  const existingSub = await prisma.subscription.findFirst({
    where: { doctorId: amel.id },
  });
  if (!existingSub && proPlan) {
    const startDate = new Date(Date.UTC(2026, 0, 1));
    const endDate = new Date(Date.UTC(2027, 0, 1));
    await prisma.subscription.create({
      data: {
        doctorId: amel.id,
        planId: proPlan.id,
        startDate,
        endDate,
        status: "ACTIVE",
        priceAtSubscription: proPlan.price,
        currency: proPlan.currency,
        maxAppointments: proPlan.maxAppointments,
        payments: {
          create: {
            amount: proPlan.price,
            currency: proPlan.currency,
            method: "CARD",
            status: "SUCCEEDED",
            transactionReference: "SEED-2026-001",
            paidAt: new Date(),
          },
        },
      },
    });
  }

  // 7. Sample Appointments, Consultations & Evaluations (only if none exist yet)
  const existingApptCount = await prisma.appointment.count();
  if (existingApptCount === 0 && doctorUsers.length >= 3 && patientUsers.length >= 3) {
    // Past Monday date (jsDay = 1) -> guaranteed inside WORKING_DAYS!
    const pastMonday = pastWeekdayDateStr(1);
    const pastTuesday = pastWeekdayDateStr(2);
    const futureMonday = nextWeekdayDateStr(1);
    const futureTuesday = nextWeekdayDateStr(2);

    const completedSamples = [
      {
        patientId: patientUsers[0].id,
        doctorId: doctorUsers[0].id,
        date: pastMonday,
        time: "09:00",
        reason: "Bilan cardiaque annuel",
        report: "Tension artérielle normale, ECG satisfaisant. Suivi dans 6 mois.",
        rating: 5,
        comment: "Une médecin très à l’écoute et professionnelle. Je recommande vivement !",
      },
      {
        patientId: patientUsers[1].id,
        doctorId: doctorUsers[1].id,
        date: pastMonday,
        time: "10:00",
        reason: "Consultation de médecine générale",
        report: "Bilan biologique prescrit.",
        rating: 5,
        comment: "La prise de rendez-vous est simple et rapide. Très bonne expérience.",
      },
      {
        patientId: patientUsers[2].id,
        doctorId: doctorUsers[2].id,
        date: pastTuesday,
        time: "14:00",
        reason: "Consultation de suivi",
        report: "Examen normal, RAS.",
        rating: 5,
        comment: "Un accueil chaleureux et une consultation de qualité. Merci !",
      },
    ];

    for (const item of completedSamples) {
      const startAt = algiersDateTimeToUtc(item.date, item.time);
      const endAt = new Date(startAt.getTime() + 30 * 60 * 1000);

      // Must start as PLANNED -> CONFIRMED -> COMPLETED due to lifecycle trigger
      const appt = await prisma.appointment.create({
        data: {
          patientId: item.patientId,
          doctorId: item.doctorId,
          startAt,
          endAt,
          status: "PLANNED",
          reason: item.reason,
        },
      });
      await prisma.appointment.update({
        where: { id: appt.id },
        data: { status: "CONFIRMED" },
      });
      await prisma.consultation.create({
        data: {
          appointmentId: appt.id,
          startedAt: startAt,
          endedAt: endAt,
          report: item.report,
        },
      });
      await prisma.appointment.update({
        where: { id: appt.id },
        data: { status: "COMPLETED" },
      });
      await prisma.evaluation.create({
        data: {
          appointmentId: appt.id,
          rating: item.rating,
          comment: item.comment,
        },
      });
    }

    // Upcoming CONFIRMED and PLANNED appointments
    const upcomingConfirmedStart = algiersDateTimeToUtc(futureMonday, "09:30");
    const confirmedAppt = await prisma.appointment.create({
      data: {
        patientId: patientUsers[0].id,
        doctorId: doctorUsers[0].id,
        startAt: upcomingConfirmedStart,
        endAt: new Date(upcomingConfirmedStart.getTime() + 30 * 60 * 1000),
        status: "PLANNED",
        reason: "Suivi tensionnel",
      },
    });
    await prisma.appointment.update({
      where: { id: confirmedAppt.id },
      data: { status: "CONFIRMED" },
    });

    const upcomingPlannedStart = algiersDateTimeToUtc(futureTuesday, "10:30");
    await prisma.appointment.create({
      data: {
        patientId: patientUsers[0].id,
        doctorId: doctorUsers[1].id,
        startAt: upcomingPlannedStart,
        endAt: new Date(upcomingPlannedStart.getTime() + 30 * 60 * 1000),
        status: "PLANNED",
        reason: "Bilan général",
      },
    });
  }

  console.info("Seed completed successfully.");
  console.info("Demo credentials:");
  console.info("  Patient : sarah.bensalem@masante.dz / Password123!");
  console.info("  Doctor  : amel.benali@masante.dz    / Password123!");
  console.info("  Admin   : admin@masante.dz          / Admin123!");
}

seed()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
