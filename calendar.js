import { lunarToSolar, solarToLunar } from './vendor/vietnamese-lunar-0.4.0.js';

const DAY_MS = 86_400_000;
const FIRST_YEAR = 1900;
const LAST_YEAR = 2100;
const vietnamDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Ho_Chi_Minh',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
});

export const eventTypes = new Map([
  ['anniversary', 'Ngày giỗ'],
  ['reunion', 'Họp đại gia đình'],
  ['other', 'Dịp khác'],
]);

function toDayNumber(year, month, day) {
  return Date.UTC(year, month - 1, day) / DAY_MS;
}

export function solarDate(dayNumber) {
  const date = new Date(dayNumber * DAY_MS);
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
    weekday: date.getUTCDay(),
  };
}

export function lunarDate(dayNumber) {
  const { day, month, year } = solarDate(dayNumber);
  return solarToLunar(day, month, year);
}

export function todayInVietnam(now = new Date()) {
  const parts = Object.fromEntries(vietnamDate.formatToParts(now).map(part => [part.type, part.value]));
  return toDayNumber(Number(parts.year), Number(parts.month), Number(parts.day));
}

export function monthStart(dayNumber, calendar) {
  const date = calendar === 'lunar' ? lunarDate(dayNumber) : solarDate(dayNumber);
  return dayNumber - date.day + 1;
}

function occurrenceDay(event, year) {
  const { day, month, leapMonth = false, daysBeforeMonthEnd } = event.date;
  if (event.calendar === 'solar') {
    const dayNumber = toDayNumber(year, month, day);
    const solar = solarDate(dayNumber);
    return solar.year === year && solar.month === month ? dayNumber : null;
  }

  const lunarDay = daysBeforeMonthEnd === undefined ? day : 1;
  const { duong, hopLe } = lunarToSolar(lunarDay, month, year, leapMonth);
  if (!hopLe) return null;

  const dayNumber = toDayNumber(duong.year, duong.month, duong.day);
  // The converter rolls day 30 of a short month into the next month.
  const lunar = lunarDate(dayNumber);
  if (lunar.year !== year || lunar.month !== month || lunar.day !== lunarDay || lunar.leap !== leapMonth) {
    return null;
  }
  if (daysBeforeMonthEnd === undefined) return dayNumber;

  const lastDay = monthStart(dayNumber + 31, 'lunar') - 1;
  return lastDay - daysBeforeMonthEnd;
}

export function isValidEvent(event) {
  if (!event || typeof event.title !== 'string' || !event.title.trim() ||
      !eventTypes.has(event.type) || !['solar', 'lunar'].includes(event.calendar) ||
      (event.notes !== undefined && typeof event.notes !== 'string') || !event.date) {
    return false;
  }

  const { day, month, year, leapMonth, daysBeforeMonthEnd } = event.date;
  const maxDay = event.calendar === 'solar' ? 31 : 30;
  const validDay = daysBeforeMonthEnd === undefined
    ? Number.isInteger(day) && day >= 1 && day <= maxDay
    : event.calendar === 'lunar' && day === undefined &&
      Number.isInteger(daysBeforeMonthEnd) && daysBeforeMonthEnd >= 0 && daysBeforeMonthEnd <= 28;
  if (!validDay ||
      !Number.isInteger(month) || month < 1 || month > 12 ||
      (leapMonth !== undefined && (event.calendar !== 'lunar' || typeof leapMonth !== 'boolean'))) {
    return false;
  }

  if (year !== undefined) {
    return Number.isInteger(year) && year >= FIRST_YEAR && year <= LAST_YEAR &&
      occurrenceDay(event, year) !== null;
  }

  // Use a leap year to allow an annual Gregorian February 29.
  return event.calendar === 'lunar' || occurrenceDay(event, 2000) !== null;
}

export function nextOccurrence(event, fromDay) {
  const { year } = event.date;
  if (year !== undefined) {
    const day = occurrenceDay(event, year);
    return day !== null && day >= fromDay ? day : null;
  }

  const current = event.calendar === 'lunar' ? lunarDate(fromDay) : solarDate(fromDay);
  for (let year = Math.max(FIRST_YEAR, current.year); year <= LAST_YEAR; year += 1) {
    const day = occurrenceDay(event, year);
    if (day !== null && day >= fromDay) return day;
  }
  return null;
}
