/**
 * Availability engine (spec §5.1 "Smart availability").
 *
 * PURE: takes a snapshot of resources and commitments, returns bookable slots.
 * No database access, so it is unit-tested directly (tests/availability.test.mjs)
 * and runs identically for the website, the desk (System 1) and the re-check
 * inside the booking transaction.
 *
 * A slot is offered only when, for every step of the plan and every guest:
 *   • a QUALIFIED therapist (skill, optional gender/named preference) is rostered
 *     for the whole treatment, not on leave/break/blocked, not already booked
 *     (including their cleanup buffer), and under their daily treatment limit;
 *   • a SUITABLE room (type + capacity) is free for treatment + buffer;
 *   • required EQUIPMENT is free for treatment + buffer;
 *   • the treatment ENDS by closing time, starts after min notice, and the date
 *     is within the advance-booking window.
 *
 * Plans: a plan is a list of steps run back-to-back. A single service is one
 * step; an experience package (massage → facial) is several. `guests` > 1 runs
 * the step side by side (couples/group): distinct therapists, preferably one
 * shared room with enough capacity, otherwise separate rooms.
 */
import { addMinutes, fromLagos, lagosDateKey, addDaysToKey, dowOfKey, overlaps } from "./time.js";

/**
 * @param {object} input
 * @param {Array<{service:{id,durationMin,bufferMin,requiredSkill,roomTypes:string[],equipmentType?:string|null}, extraMin?:number}>} input.steps
 * @param {number} input.guests
 * @param {string} input.date              Lagos date "YYYY-MM-DD"
 * @param {Date}   input.now
 * @param {object} input.rules             rules.booking
 * @param {Array<{day:number,open:string,close:string}>} input.hours
 * @param {Array<{id,skills:string[],gender?:string,sort?:number}>} input.staff
 * @param {Array<{staffId,start:Date,end:Date,type:string}>} input.shifts
 * @param {Array<{staffId?:string|null,roomId?:string|null,start:Date,end:Date}>} input.blocks
 * @param {Array<{id,types:string[],capacity:number,sort?:number}>} input.rooms
 * @param {Array<{id,type:string}>} input.equipment
 * @param {Array<{staffId,roomId,equipmentId?,start:Date,end:Date,blockedUntil:Date}>} input.busy
 * @param {{staffId?:string|null, staffGender?:string|null}} [input.preference]
 * @param {Date|null} [input.onlyAt]       evaluate this single start time only
 * @returns {Array<{start:Date,end:Date,assignments:Array}>}
 */
export function findSlots(input) {
  const { steps, guests = 1, date, now, rules, hours } = input;
  if (!steps?.length || guests < 1) return [];

  const todayKey = lagosDateKey(now);
  if (date < todayKey || date > addDaysToKey(todayKey, rules.maxAdvanceDays)) return [];

  const dayHours = hours.find((h) => h.day === dowOfKey(date));
  if (!dayHours) return [];

  const open = fromLagos(date, dayHours.open);
  const close = fromLagos(date, dayHours.close);
  const earliest = addMinutes(now, rules.minNoticeMin);
  const totalMin = steps.reduce((sum, s) => sum + s.service.durationMin + (s.extraMin ?? 0), 0);

  const closures = input.blocks.filter((b) => !b.staffId && !b.roomId);
  const ctx = buildContext(input);

  const starts = [];
  if (input.onlyAt) {
    starts.push(new Date(input.onlyAt));
  } else {
    for (let t = open; addMinutes(t, totalMin) <= close; t = addMinutes(t, rules.slotIntervalMin)) starts.push(t);
  }

  const slots = [];
  for (const start of starts) {
    if (start < open || start < earliest) continue;
    const end = addMinutes(start, totalMin);
    if (end > close) continue;
    if (closures.some((b) => overlaps(start, end, b.start, b.end))) continue;

    const assignments = planAt(start, steps, guests, ctx, input.preference ?? {}, rules);
    if (assignments) slots.push({ start, end, assignments });
  }
  return slots;
}

function buildContext({ staff, shifts, blocks, rooms, equipment, busy, rules }) {
  const byStaff = new Map(staff.map((s) => [s.id, { work: [], off: [], busy: [], load: 0 }]));
  for (const sh of shifts) {
    const e = byStaff.get(sh.staffId);
    if (!e) continue;
    (sh.type === "WORK" ? e.work : e.off).push(sh);
  }
  for (const b of blocks) if (b.staffId && byStaff.has(b.staffId)) byStaff.get(b.staffId).off.push(b);
  for (const item of busy) {
    const e = byStaff.get(item.staffId);
    if (e) {
      e.busy.push(item);
      e.load += (item.end - item.start) / 60000;
    }
  }

  const roomBusy = new Map(rooms.map((r) => [r.id, []]));
  for (const b of blocks) if (b.roomId && roomBusy.has(b.roomId)) roomBusy.get(b.roomId).push({ start: b.start, blockedUntil: b.end });
  for (const item of busy) roomBusy.get(item.roomId)?.push(item);

  const equipBusy = new Map(equipment.map((q) => [q.id, []]));
  for (const item of busy) if (item.equipmentId) equipBusy.get(item.equipmentId)?.push(item);

  return {
    staff: [...staff].sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0)),
    rooms: [...rooms].sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0)),
    equipment,
    byStaff,
    roomBusy,
    equipBusy,
    maxLoad: rules.maxTreatmentMinPerDay,
  };
}

/** Try to staff and house every step starting at `start`. Returns assignments or null. */
function planAt(start, steps, guests, ctx, pref, rules) {
  const tentative = []; // this booking's own items: they block each other on [start, end) only
  let cursor = start;
  const lastStaff = new Array(guests).fill(null);
  const lastRoom = new Array(guests).fill(null);
  const addedLoad = new Map();

  for (let stepIndex = 0; stepIndex < steps.length; stepIndex++) {
    const { service, extraMin = 0 } = steps[stepIndex];
    const s = cursor;
    const e = addMinutes(s, service.durationMin + extraMin);
    const b = addMinutes(e, service.bufferMin ?? rules.bufferMin);
    const minutes = service.durationMin + extraMin;

    // Therapists — one per guest, all distinct.
    const chosenStaff = [];
    for (let g = 0; g < guests; g++) {
      const candidates = ctx.staff.filter((st) =>
        st.skills.includes(service.requiredSkill) &&
        !chosenStaff.includes(st.id) &&
        (!pref.staffGender || st.gender === pref.staffGender) &&
        staffFree(st.id, s, e, b, minutes, ctx, tentative, addedLoad)
      );
      if (!candidates.length) return null;
      const ranked = candidates.sort((x, y) => rankStaff(x, y, g, pref, lastStaff, ctx, addedLoad));
      const pick = ranked[0];
      // A named therapist preference is binding for guest 1 on steps they are qualified for.
      if (g === 0 && pref.staffId && pick.id !== pref.staffId &&
          ctx.staff.some((st) => st.id === pref.staffId && st.skills.includes(service.requiredSkill))) {
        return null;
      }
      chosenStaff.push(pick.id);
    }

    // Rooms — a shared room for side-by-side guests if one fits, else one each.
    const rooms = assignRooms(service, guests, s, e, b, ctx, tentative, lastRoom);
    if (!rooms) return null;

    // Equipment — one unit per guest.
    const equip = [];
    if (service.equipmentType) {
      for (let g = 0; g < guests; g++) {
        const unit = ctx.equipment.find((q) =>
          q.type === service.equipmentType &&
          !equip.includes(q.id) &&
          !ctx.equipBusy.get(q.id)?.some((x) => overlaps(s, b, x.start, x.blockedUntil)) &&
          !tentative.some((x) => x.equipmentId === q.id && overlaps(s, e, x.start, x.end))
        );
        if (!unit) return null;
        equip.push(unit.id);
      }
    }

    for (let g = 0; g < guests; g++) {
      const item = {
        stepIndex,
        guestIndex: g,
        serviceId: service.id,
        staffId: chosenStaff[g],
        roomId: rooms[g],
        equipmentId: equip[g] ?? null,
        start: s,
        end: e,
        blockedUntil: b,
      };
      tentative.push(item);
      lastStaff[g] = chosenStaff[g];
      lastRoom[g] = rooms[g];
      addedLoad.set(chosenStaff[g], (addedLoad.get(chosenStaff[g]) ?? 0) + minutes);
    }
    cursor = e;
  }
  return tentative;
}

function staffFree(staffId, s, e, b, minutes, ctx, tentative, addedLoad) {
  const st = ctx.byStaff.get(staffId);
  if (!st) return false;
  if (!st.work.some((w) => w.start <= s && w.end >= e)) return false;
  if (st.off.some((o) => overlaps(s, b, o.start, o.end))) return false;
  if (st.busy.some((x) => overlaps(s, b, x.start, x.blockedUntil))) return false;
  if (tentative.some((x) => x.staffId === staffId && overlaps(s, e, x.start, x.end))) return false;
  if (ctx.maxLoad && st.load + (addedLoad.get(staffId) ?? 0) + minutes > ctx.maxLoad) return false;
  return true;
}

function rankStaff(a, b, guestIndex, pref, lastStaff, ctx, addedLoad) {
  const score = (st) => {
    let v = 0;
    if (guestIndex === 0 && pref.staffId === st.id) v -= 1000;
    if (lastStaff[guestIndex] === st.id) v -= 100; // continuity across steps
    v += (ctx.byStaff.get(st.id).load + (addedLoad.get(st.id) ?? 0)) / 10; // spread the day's work
    return v + (st.sort ?? 0) / 100;
  };
  return score(a) - score(b);
}

function roomFree(room, s, e, b, ctx, tentative) {
  if (ctx.roomBusy.get(room.id)?.some((x) => overlaps(s, b, x.start, x.blockedUntil))) return false;
  return !tentative.some((x) => x.roomId === room.id && overlaps(s, e, x.start, x.end));
}

function assignRooms(service, guests, s, e, b, ctx, tentative, lastRoom) {
  const suitable = ctx.rooms.filter((r) => r.types.some((t) => service.roomTypes.includes(t)));

  if (guests > 1) {
    const shared = suitable
      .filter((r) => r.capacity >= guests && roomFree(r, s, e, b, ctx, tentative))
      .sort((x, y) => x.capacity - y.capacity)[0];
    if (shared) return new Array(guests).fill(shared.id);
  }

  const out = [];
  for (let g = 0; g < guests; g++) {
    const free = suitable.filter((r) => !out.includes(r.id) && roomFree(r, s, e, b, ctx, tentative));
    if (!free.length) return null;
    // Keep a guest in the room they were already in; leave big rooms for groups.
    free.sort((x, y) => (y.id === lastRoom[g]) - (x.id === lastRoom[g]) || x.capacity - y.capacity);
    out.push(free[0].id);
  }
  return out;
}

/** Group slots into morning / afternoon / evening for the booking UI. */
export function groupSlots(slots, hourOf) {
  const groups = { morning: [], afternoon: [], evening: [] };
  for (const slot of slots) {
    const h = hourOf(slot.start);
    (h < 12 ? groups.morning : h < 17 ? groups.afternoon : groups.evening).push(slot);
  }
  return groups;
}
