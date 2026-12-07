import crypto from "node:crypto";
import { DOMAIN_EVENTS } from "./notifications.events.js";
import { domainEventBus } from "./notifications.observers.js";
import { ConsoleEmailAdapter } from "../../patterns/adapters/consoleEmail.adapter.js";
import { ConsoleSmsAdapter } from "../../patterns/adapters/consoleSms.adapter.js";

/**
 * In-memory notification feed (the existing Prisma schema does not include a
 * Notification table; see docs/architecture.md for the proposed migration).
 */
const userNotifications = new Map();

function pushInAppNotification(userId, item) {
  if (!userId) return;
  if (!userNotifications.has(userId)) {
    userNotifications.set(userId, []);
  }
  const list = userNotifications.get(userId);
  list.unshift({
    id: crypto.randomUUID(),
    read: false,
    createdAt: new Date().toISOString(),
    ...item,
  });
  if (list.length > 50) list.length = 50;
}

export function createNotificationService({
  eventBus = domainEventBus,
  emailAdapter = new ConsoleEmailAdapter(),
  smsAdapter = new ConsoleSmsAdapter(),
} = {}) {
  let initialized = false;

  async function dispatch({ userId, email, phone, title, message, event, metadata }) {
    pushInAppNotification(userId, { event, title, message, metadata });

    const tasks = [];
    if (email) {
      tasks.push(
        emailAdapter.send({
          to: email,
          subject: title,
          body: message,
          metadata: { event, ...metadata },
        }),
      );
    }
    if (phone) {
      tasks.push(
        smsAdapter.send({
          to: phone,
          subject: title,
          body: message,
          metadata: { event, ...metadata },
        }),
      );
    }
    await Promise.allSettled(tasks);
  }

  function registerDefaultObservers() {
    if (initialized) return;
    initialized = true;

    eventBus.subscribe(DOMAIN_EVENTS.APPOINTMENT_CREATED, async (event, payload) => {
      const { appointment, doctorUser, patientUser, slotLabel } = payload;
      await dispatch({
        userId: doctorUser?.id,
        email: doctorUser?.email,
        phone: doctorUser?.phone,
        title: "Nouvelle demande de rendez-vous",
        message: `${patientUser?.firstName} ${patientUser?.lastName} a demandé un rendez-vous le ${slotLabel}.`,
        event,
        metadata: { appointmentId: appointment.id },
      });
      await dispatch({
        userId: patientUser?.id,
        email: patientUser?.email,
        title: "Demande de rendez-vous enregistrée",
        message: `Votre demande auprès du Dr ${doctorUser?.firstName} ${doctorUser?.lastName} pour le ${slotLabel} est enregistrée.`,
        event,
        metadata: { appointmentId: appointment.id },
      });
    });

    eventBus.subscribe(DOMAIN_EVENTS.APPOINTMENT_CONFIRMED, async (event, payload) => {
      const { appointment, doctorUser, patientUser, slotLabel } = payload;
      await dispatch({
        userId: patientUser?.id,
        email: patientUser?.email,
        phone: patientUser?.phone,
        title: "Rendez-vous confirmé",
        message: `Le Dr ${doctorUser?.firstName} ${doctorUser?.lastName} a confirmé votre rendez-vous du ${slotLabel}.`,
        event,
        metadata: { appointmentId: appointment.id },
      });
    });

    eventBus.subscribe(DOMAIN_EVENTS.APPOINTMENT_CANCELLED, async (event, payload) => {
      const { appointment, doctorUser, patientUser, slotLabel, cancelledByRole } = payload;
      const reasonText = appointment.cancellationReason
        ? ` Motif : ${appointment.cancellationReason}`
        : "";

      if (cancelledByRole === "PATIENT") {
        await dispatch({
          userId: doctorUser?.id,
          email: doctorUser?.email,
          title: "Rendez-vous annulé par le patient",
          message: `${patientUser?.firstName} ${patientUser?.lastName} a annulé le rendez-vous du ${slotLabel}.${reasonText}`,
          event,
          metadata: { appointmentId: appointment.id },
        });
      } else {
        await dispatch({
          userId: patientUser?.id,
          email: patientUser?.email,
          phone: patientUser?.phone,
          title: "Rendez-vous annulé",
          message: `Votre rendez-vous avec le Dr ${doctorUser?.firstName} ${doctorUser?.lastName} du ${slotLabel} a été annulé.${reasonText}`,
          event,
          metadata: { appointmentId: appointment.id },
        });
      }
    });

    eventBus.subscribe(DOMAIN_EVENTS.APPOINTMENT_MODIFIED, async (event, payload) => {
      const { appointment, doctorUser, patientUser, slotLabel } = payload;
      await dispatch({
        userId: doctorUser?.id,
        email: doctorUser?.email,
        title: "Rendez-vous modifié",
        message: `Le rendez-vous avec ${patientUser?.firstName} ${patientUser?.lastName} a été déplacé au ${slotLabel}.`,
        event,
        metadata: { appointmentId: appointment.id },
      });
      await dispatch({
        userId: patientUser?.id,
        email: patientUser?.email,
        title: "Rendez-vous replanifié",
        message: `Votre rendez-vous avec le Dr ${doctorUser?.firstName} ${doctorUser?.lastName} est désormais prévu le ${slotLabel}.`,
        event,
        metadata: { appointmentId: appointment.id },
      });
    });

    eventBus.subscribe(DOMAIN_EVENTS.APPOINTMENT_COMPLETED, async (event, payload) => {
      const { appointment, doctorUser, patientUser, slotLabel } = payload;
      await dispatch({
        userId: patientUser?.id,
        email: patientUser?.email,
        title: "Consultation terminée",
        message: `Votre consultation avec le Dr ${doctorUser?.firstName} ${doctorUser?.lastName} (${slotLabel}) est terminée. Vous pouvez laisser un avis.`,
        event,
        metadata: { appointmentId: appointment.id },
      });
    });

    eventBus.subscribe(DOMAIN_EVENTS.SUBSCRIPTION_ACTIVATED, async (event, payload) => {
      const { subscription, doctorUser, planName } = payload;
      await dispatch({
        userId: doctorUser?.id,
        email: doctorUser?.email,
        title: "Abonnement activé",
        message: `Votre formule ${planName} est désormais active jusqu'au ${subscription.endDate.toISOString().slice(0, 10)}.`,
        event,
        metadata: { subscriptionId: subscription.id },
      });
    });

    eventBus.subscribe(DOMAIN_EVENTS.SUBSCRIPTION_CANCELLED, async (event, payload) => {
      const { subscription, doctorUser, planName } = payload;
      await dispatch({
        userId: doctorUser?.id,
        email: doctorUser?.email,
        title: "Abonnement annulé",
        message: `Votre abonnement ${planName} a été annulé.`,
        event,
        metadata: { subscriptionId: subscription.id },
      });
    });

    eventBus.subscribe(DOMAIN_EVENTS.DOCTOR_VERIFIED, async (event, payload) => {
      const { doctorUser } = payload;
      await dispatch({
        userId: doctorUser?.id,
        email: doctorUser?.email,
        title: "Compte médecin activé",
        message: "Votre profil professionnel a été vérifié et activé sur MaSanté.",
        event,
        metadata: { doctorId: doctorUser?.id },
      });
    });
  }

  return {
    registerDefaultObservers,
    getUserNotifications(userId) {
      return userNotifications.get(userId) || [];
    },
    markAsRead(userId, notificationId) {
      const list = userNotifications.get(userId) || [];
      const item = list.find((n) => n.id === notificationId);
      if (item) item.read = true;
      return item || null;
    },
    markAllAsRead(userId) {
      const list = userNotifications.get(userId) || [];
      for (const item of list) item.read = true;
      return list.length;
    },
  };
}

export const notificationService = createNotificationService();
notificationService.registerDefaultObservers();
