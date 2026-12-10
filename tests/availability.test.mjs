import { test } from "node:test";
import assert from "node:assert/strict";
import { findSlots } from "../lib/availability.js";
import { DEFAULT_RULES } from "../lib/rules.js";
import { fromLagos, addDaysToKey, lagosDateKey } from "../lib/time.js";

const NOW = fromLagos("2027-03-01", "08:00"); // Monday morning
const DAY = "2027-03-02"; // Tuesday
const rules = { ...DEFAULT_RULES.booking };
const hours = [0, 1, 2, 3, 4, 5, 6].map((day) => ({ day, open: "09:00", close: "20:00" }));

const massage = { id: "deep60", durationMin: 60, bufferMin: 15, requiredSkill: "MASSAGE", roomTypes: ["TREATMENT", "COUPLES"] };
const facial = { id: "facial60", durationMin: 60, bufferMin: 15, requiredSkill: "FACIAL", roomTypes: ["FACIAL"] };
const stones = { ...massage, id: "stones90", durationMin: 90, equipmentType: "STONE_HEATER" };

function base(overrides = {}) {
  const staff = [
    { id: "tolu", skills: ["MASSAGE"], gender: "F", sort: 1 },
    { id: "emeka", skills: ["MASSAGE", "FACIAL"], gender: "M", sort: 2 },
  ];
  const shifts = staff.map((s) => ({ staffId: s.id, start: fromLagos(DAY, "09:00"), end: fromLagos(DAY, "20:00"), type: "WORK" }));
  return {
    steps: [{ service: massage }],
    guests: 1,
    date: DAY,
    now: NOW,
    rules,
    hours,
    staff,
    shifts,
    blocks: [],
    rooms: [
      { id: "r1", types: ["TREATMENT"], capacity: 1, sort: 1 },
      { id: "couples", types: ["TREATMENT", "COUPLES"], capacity: 2, sort: 3 },
      { id: "facialRoom", types: ["FACIAL"], capacity: 1, sort: 2 },
    ],
    equipment: [{ id: "heater1", type: "STONE_HEATER" }],
    busy: [],
    ...overrides,
  };
}

const at = (time) => fromLagos(DAY, time).getTime();
const startsOf = (slots) => slots.map((s) => s.start.getTime());

test("offers 15-minute slots from opening until the last treatment that ends by closing", () => {
  const slots = findSlots(base());
  assert.equal(slots[0].start.getTime(), at("09:00"));
  assert.equal(slots.at(-1).start.getTime(), at("19:00"));
  assert.equal(slots.length, (19 - 9) * 4 + 1);
});

test("never double-books: both therapists busy means no slot", () => {
  const busy = ["tolu", "emeka"].map((staffId, i) => ({
    staffId, roomId: i ? "couples" : "r1", start: fromLagos(DAY, "10:00"), end: fromLagos(DAY, "11:00"), blockedUntil: fromLagos(DAY, "11:15"),
  }));
  const starts = startsOf(findSlots(base({ busy })));
  assert.ok(!starts.includes(at("10:00")));
  assert.ok(!starts.includes(at("10:30")));
  assert.ok(!starts.includes(at("11:00")), "cleanup buffer blocks 11:00");
  assert.ok(starts.includes(at("11:15")));
  assert.ok(!starts.includes(at("09:15")), "09:15 would overlap the 10:00 booking");
  assert.ok(starts.includes(at("09:00")) === false, "09:00 + 60 min + buffer runs into 10:00");
});

test("room shortage blocks a slot even when a therapist is free", () => {
  const rooms = [{ id: "r1", types: ["TREATMENT"], capacity: 1 }];
  const busy = [{ staffId: "tolu", roomId: "r1", start: fromLagos(DAY, "12:00"), end: fromLagos(DAY, "13:00"), blockedUntil: fromLagos(DAY, "13:15") }];
  const starts = startsOf(findSlots(base({ rooms, busy })));
  assert.ok(!starts.includes(at("12:00")));
});

test("respects minimum notice and maximum advance", () => {
  const sameDay = findSlots(base({ date: "2027-03-01", shifts: [{ staffId: "tolu", start: fromLagos("2027-03-01", "09:00"), end: fromLagos("2027-03-01", "20:00"), type: "WORK" }] }));
  assert.ok(sameDay.every((s) => s.start.getTime() >= NOW.getTime() + 120 * 60000));
  const far = addDaysToKey(lagosDateKey(NOW), 91);
  assert.equal(findSlots(base({ date: far })).length, 0);
});

test("only qualified therapists are assigned", () => {
  const slots = findSlots(base({ steps: [{ service: facial }] }));
  assert.ok(slots.length > 0);
  assert.ok(slots.every((s) => s.assignments[0].staffId === "emeka"));
  assert.ok(slots.every((s) => s.assignments[0].roomId === "facialRoom"));
});

test("a named therapist preference is binding", () => {
  const busy = [{ staffId: "tolu", roomId: "r1", start: fromLagos(DAY, "14:00"), end: fromLagos(DAY, "15:00"), blockedUntil: fromLagos(DAY, "15:15") }];
  const slots = findSlots(base({ busy, preference: { staffId: "tolu" } }));
  assert.ok(slots.every((s) => s.assignments[0].staffId === "tolu"));
  assert.ok(!startsOf(slots).includes(at("14:00")));
});

test("gender preference filters therapists", () => {
  const slots = findSlots(base({ preference: { staffGender: "M" } }));
  assert.ok(slots.every((s) => s.assignments[0].staffId === "emeka"));
});

test("couples: two different therapists share the couples room", () => {
  const [slot] = findSlots(base({ guests: 2 }));
  const [a, b] = slot.assignments;
  assert.notEqual(a.staffId, b.staffId);
  assert.equal(a.roomId, "couples");
  assert.equal(b.roomId, "couples");
});

test("equipment is a constrained resource", () => {
  const busy = [{ staffId: "emeka", roomId: "couples", equipmentId: "heater1", start: fromLagos(DAY, "09:00"), end: fromLagos(DAY, "10:30"), blockedUntil: fromLagos(DAY, "10:45") }];
  const starts = startsOf(findSlots(base({ steps: [{ service: stones }], busy })));
  assert.ok(!starts.includes(at("09:30")), "tolu and r1 are free but the only heater is in use");
  assert.ok(starts.includes(at("10:45")));
});

test("experience: steps run back to back", () => {
  const slots = findSlots(base({ steps: [{ service: massage }, { service: facial }] }));
  const first = slots[0];
  assert.equal(first.assignments.length, 2);
  assert.equal(first.assignments[1].start.getTime(), first.assignments[0].end.getTime());
  assert.equal(first.end.getTime(), first.start.getTime() + 120 * 60000);
});

test("leave, blocks and closures remove availability", () => {
  const blocks = [{ staffId: null, roomId: null, start: fromLagos(DAY, "00:00"), end: fromLagos(DAY, "23:59") }];
  assert.equal(findSlots(base({ blocks })).length, 0);
  const shifts = [{ staffId: "tolu", start: fromLagos(DAY, "09:00"), end: fromLagos(DAY, "20:00"), type: "WORK" }];
  const leave = [{ staffId: "tolu", start: fromLagos(DAY, "09:00"), end: fromLagos(DAY, "20:00"), type: "LEAVE" }];
  assert.equal(findSlots(base({ shifts: [...shifts, ...leave] })).length, 0);
});

test("daily workload limit is enforced", () => {
  const busy = [];
  for (let h = 9; h < 15; h++) {
    const t = `${String(h).padStart(2, "0")}:00`;
    busy.push({ staffId: "tolu", roomId: "zz", start: fromLagos(DAY, t), end: fromLagos(DAY, t.replace(":00", ":59")), blockedUntil: fromLagos(DAY, t.replace(":00", ":59")) });
  }
  const shifts = [{ staffId: "tolu", start: fromLagos(DAY, "09:00"), end: fromLagos(DAY, "20:00"), type: "WORK" }];
  assert.equal(findSlots(base({ shifts, busy })).length, 0, "tolu has ~6 h booked already");
});

test("onlyAt evaluates a single start time (used for the in-transaction re-check)", () => {
  const ok = findSlots(base({ onlyAt: fromLagos(DAY, "13:00") }));
  assert.equal(ok.length, 1);
  const off = findSlots(base({ onlyAt: fromLagos(DAY, "19:30") }));
  assert.equal(off.length, 0, "would end after closing");
});
