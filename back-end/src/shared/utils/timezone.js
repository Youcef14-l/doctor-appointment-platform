import { WEEKDAYS } from "../constants/enums.js";

export const BUSINESS_TIMEZONE = "Africa/Algiers";

const WEEKDAY_MAP = {
  Mon: "MONDAY",
  Tue: "TUESDAY",
  Wed: "WEDNESDAY",
  Thu: "THURSDAY",
  Fri: "FRIDAY",
  Sat: "SATURDAY",
  Sun: "SUNDAY",
};

const algiersFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: BUSINESS_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  weekday: "short",
  hour12: false,
});

/**
 * Extracts local wall-clock parts in Africa/Algiers from a Date or ISO string.
 *
 * @param {Date|string} input
 * @returns {{ dateStr: string, timeStr: string, weekday: string, hour: number, minute: number }}
 */
export function toAlgiersParts(input) {
  const date = input instanceof Date ? input : new Date(input);
  const parts = Object.fromEntries(
    algiersFormatter.formatToParts(date).map((p) => [p.type, p.value]),
  );
  const hour = parts.hour === "24" ? 0 : Number(parts.hour);
  const minute = Number(parts.minute);
  const hh = String(hour).padStart(2, "0");
  const mm = String(minute).padStart(2, "0");
  return {
    dateStr: `${parts.year}-${parts.month}-${parts.day}`,
    timeStr: `${hh}:${mm}`,
    weekday: WEEKDAY_MAP[parts.weekday] || WEEKDAYS[0],
    hour,
    minute,
  };
}

/**
 * Converts a local Africa/Algiers date (YYYY-MM-DD) and time (HH:mm) to a UTC Date.
 * Algeria uses CET (UTC+01:00) permanently without daylight saving transitions.
 *
 * @param {string} dateStr - YYYY-MM-DD
 * @param {string} timeStr - HH:mm or HH:mm:ss
 * @returns {Date}
 */
export function algiersDateTimeToUtc(dateStr, timeStr) {
  const normalizedTime = timeStr.length === 5 ? `${timeStr}:00` : timeStr;
  const iso = `${dateStr}T${normalizedTime}+01:00`;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error(`Invalid Algiers date/time: ${dateStr} ${timeStr}`);
  }
  return parsed;
}

/**
 * Returns [00:00 local, 00:00 next day local) as UTC Date bounds for a YYYY-MM-DD day.
 *
 * @param {string} dateStr
 * @returns {{ startUtc: Date, endUtc: Date }}
 */
export function algiersDayBounds(dateStr) {
  const startUtc = algiersDateTimeToUtc(dateStr, "00:00:00");
  const endUtc = new Date(startUtc.getTime() + 24 * 60 * 60 * 1000);
  return { startUtc, endUtc };
}

/**
 * Returns the Prisma Weekday enum value for a YYYY-MM-DD date in Africa/Algiers.
 *
 * @param {string} dateStr
 * @returns {string}
 */
export function getWeekdayForDate(dateStr) {
  const midday = algiersDateTimeToUtc(dateStr, "12:00:00");
  return toAlgiersParts(midday).weekday;
}

/**
 * Formats a Prisma @db.Time(0) Date (anchored at 1970-01-01 UTC) as "HH:mm".
 *
 * @param {Date|string} timeValue
 * @returns {string}
 */
export function formatDbTime(timeValue) {
  if (typeof timeValue === "string" && /^\d{2}:\d{2}/.test(timeValue)) {
    return timeValue.slice(0, 5);
  }
  const d = timeValue instanceof Date ? timeValue : new Date(timeValue);
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mm = String(d.getUTCMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

/**
 * Converts "HH:mm" into a UTC Date anchored at 1970-01-01 for Prisma @db.Time(0).
 *
 * @param {string} hhmm
 * @returns {Date}
 */
export function parseTimeToDbDate(hhmm) {
  return new Date(`1970-01-01T${hhmm}:00.000Z`);
}

/**
 * Converts "HH:mm" into total minutes since midnight.
 *
 * @param {string} hhmm
 * @returns {number}
 */
export function timeToMinutes(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

/**
 * Converts minutes since midnight (0..1439) into "HH:mm".
 *
 * @param {number} minutes
 * @returns {string}
 */
export function minutesToTime(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/**
 * Returns today's YYYY-MM-DD in Africa/Algiers.
 *
 * @param {Date} [now]
 * @returns {string}
 */
export function todayAlgiers(now = new Date()) {
  return toAlgiersParts(now).dateStr;
}
