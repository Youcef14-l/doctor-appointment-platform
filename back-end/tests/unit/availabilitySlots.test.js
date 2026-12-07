import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { computeAvailableSlots } from "../../src/modules/availability/availability.service.js";
import { algiersDateTimeToUtc, parseTimeToDbDate } from "../../src/shared/utils/timezone.js";

describe("Availability Slot Calculation", () => {
  const dateStr = "2027-03-15";
  const now = algiersDateTimeToUtc("2027-03-15", "08:45");

  const schedules = [
    {
      startTime: parseTimeToDbDate("08:00"),
      endTime: parseTimeToDbDate("10:00"),
      isActive: true,
    },
    {
      startTime: parseTimeToDbDate("14:00"),
      endTime: parseTimeToDbDate("15:00"),
      isActive: true,
    },
  ];

  it("generates slots for multiple active periods respecting consultation duration", () => {
    const slots = computeAvailableSlots({
      dateStr,
      durationMinutes: 30,
      schedules,
      unavailabilities: [],
      appointments: [],
      now: algiersDateTimeToUtc("2027-03-14", "12:00"),
    });

    assert.deepEqual(
      slots.map((s) => `${s.startTime}-${s.endTime}`),
      [
        "08:00-08:30",
        "08:30-09:00",
        "09:00-09:30",
        "09:30-10:00",
        "14:00-14:30",
        "14:30-15:00",
      ],
    );
    assert.ok(slots.every((s) => s.available === true));
  });

  it("marks past, booked, and unavailable slots appropriately", () => {
    const unavailabilities = [
      {
        startAt: algiersDateTimeToUtc(dateStr, "14:00"),
        endAt: algiersDateTimeToUtc(dateStr, "14:30"),
      },
    ];
    const appointments = [
      {
        startAt: algiersDateTimeToUtc(dateStr, "09:30"),
        endAt: algiersDateTimeToUtc(dateStr, "10:00"),
      },
    ];

    const slots = computeAvailableSlots({
      dateStr,
      durationMinutes: 30,
      schedules,
      unavailabilities,
      appointments,
      now,
    });

    const byTime = Object.fromEntries(slots.map((s) => [s.startTime, s]));
    assert.equal(byTime["08:00"].available, false);
    assert.equal(byTime["08:00"].reason, "PAST");

    assert.equal(byTime["08:30"].available, false);
    assert.equal(byTime["08:30"].reason, "PAST");

    assert.equal(byTime["09:00"].available, true);
    assert.equal(byTime["09:30"].available, false);
    assert.equal(byTime["09:30"].reason, "BOOKED");

    assert.equal(byTime["14:00"].available, false);
    assert.equal(byTime["14:00"].reason, "UNAVAILABLE");
    assert.equal(byTime["14:30"].available, true);
  });

  it("returns empty list when no active schedules exist", () => {
    const slots = computeAvailableSlots({
      dateStr,
      durationMinutes: 30,
      schedules: [{ startTime: parseTimeToDbDate("08:00"), endTime: parseTimeToDbDate("12:00"), isActive: false }],
      unavailabilities: [],
      appointments: [],
      now,
    });
    assert.deepEqual(slots, []);
  });
});
