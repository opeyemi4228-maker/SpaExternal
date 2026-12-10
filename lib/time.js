/**
 * Time helpers for Africa/Lagos. Nigeria is UTC+1 all year (no daylight saving),
 * so converting between wall-clock Lagos time and UTC is a fixed one-hour shift.
 * Dates are stored in UTC; anything a person sees is formatted in Lagos time.
 */
export const TZ = "Africa/Lagos";
const OFFSET_MIN = 60;
export const MIN = 60 * 1000;
export const HOUR = 60 * MIN;
export const DAY = 24 * HOUR;

export const addMinutes = (date, m) => new Date(date.getTime() + m * MIN);
export const addDays = (date, d) => new Date(date.getTime() + d * DAY);

/** Wall-clock parts of an instant in Lagos. */
export function lagosParts(date) {
  const shifted = new Date(date.getTime() + OFFSET_MIN * MIN);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
    dow: shifted.getUTCDay(),
  };
}

const pad = (n) => String(n).padStart(2, "0");

/** "YYYY-MM-DD" for an instant, in Lagos. */
export function lagosDateKey(date = new Date()) {
  const p = lagosParts(date);
  return `${p.year}-${pad(p.month)}-${pad(p.day)}`;
}

/** Instant for a Lagos wall-clock date ("YYYY-MM-DD") and time ("HH:MM"). */
export function fromLagos(dateKey, time = "00:00") {
  const [y, m, d] = dateKey.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  return new Date(Date.UTC(y, m - 1, d, hh, mm) - OFFSET_MIN * MIN);
}

export function isDateKey(s) {
  return typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(fromLagos(s).getTime());
}

export function addDaysToKey(dateKey, n) {
  return lagosDateKey(addDays(fromLagos(dateKey, "12:00"), n));
}

export function dowOfKey(dateKey) {
  return lagosParts(fromLagos(dateKey, "12:00")).dow;
}

const formatters = {
  date: new Intl.DateTimeFormat("en-GB", { timeZone: TZ, weekday: "short", day: "numeric", month: "short" }),
  dateLong: new Intl.DateTimeFormat("en-GB", { timeZone: TZ, weekday: "long", day: "numeric", month: "long", year: "numeric" }),
  dateShort: new Intl.DateTimeFormat("en-GB", { timeZone: TZ, day: "numeric", month: "short", year: "numeric" }),
  time: new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "numeric", minute: "2-digit", hour12: true }),
  monthYear: new Intl.DateTimeFormat("en-GB", { timeZone: TZ, month: "long", year: "numeric" }),
};

export const fmtDate = (d) => formatters.date.format(new Date(d));
export const fmtDateLong = (d) => formatters.dateLong.format(new Date(d));
export const fmtDateShort = (d) => formatters.dateShort.format(new Date(d));
export const fmtTime = (d) => formatters.time.format(new Date(d)).replace(" ", "").toLowerCase();
export const fmtDateTime = (d) => `${fmtDate(d)}, ${fmtTime(d)}`;
export const fmtMonthYear = (d) => formatters.monthYear.format(new Date(d));

export function fmtDuration(min) {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h} hr ${m} min` : `${h} hr${h > 1 ? "s" : ""}`;
}

/** Overlap of half-open intervals [aStart, aEnd) and [bStart, bEnd). */
export function overlaps(aStart, aEnd, bStart, bEnd) {
  return aStart < bEnd && bStart < aEnd;
}
