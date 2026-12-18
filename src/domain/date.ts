/**
 * Location-agnostic civil-date utilities for Asia/Kolkata (`YYYY-MM-DD`).
 * Never converts planned dates to local-midnight JS Date timestamps for equality or math.
 */

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export interface CivilDateParts {
  year: number;
  month: number;
  day: number;
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInMonth(year: number, month: number): number {
  switch (month) {
    case 2:
      return isLeapYear(year) ? 29 : 28;
    case 4:
    case 6:
    case 9:
    case 11:
      return 30;
    default:
      return 31;
  }
}

export function parseIsoDateParts(value: string): CivilDateParts | null {
  const match = ISO_DATE_RE.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return null;
  }
  if (month < 1 || month > 12) return null;
  const maxDay = daysInMonth(year, month);
  if (day < 1 || day > maxDay) return null;
  return { year, month, day };
}

export function isValidIsoDate(value: string): boolean {
  return parseIsoDateParts(value) !== null;
}

export function formatIsoDateParts(parts: CivilDateParts): string {
  const y = String(parts.year).padStart(4, '0');
  const m = String(parts.month).padStart(2, '0');
  const d = String(parts.day).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Pure proleptic Gregorian day number (Rata Die / civil epoch) for exact calendar arithmetic
 * without Date/timezone involvement.
 */
function civilToDayNumber(parts: CivilDateParts): number {
  const y = parts.month <= 2 ? parts.year - 1 : parts.year;
  const era = Math.floor(y >= 0 ? y / 400 : (y - 399) / 400);
  const yoe = y - era * 400;
  const m = parts.month;
  const doy = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + parts.day - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}

function dayNumberToCivil(z: number): CivilDateParts {
  const shifted = z + 719468;
  const era = Math.floor(shifted >= 0 ? shifted / 146097 : (shifted - 146096) / 146097);
  const doe = shifted - era * 146097;
  const yoe = Math.floor(
    (doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365,
  );
  const y = yoe + era * 400;
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const day = doy - Math.floor((153 * mp + 2) / 5) + 1;
  const month = mp + (mp < 10 ? 3 : -9);
  const year = y + (month <= 2 ? 1 : 0);
  return { year, month, day };
}

export function compareIsoDates(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

export function addDaysToIsoDate(isoDate: string, deltaDays: number): string {
  const parts = parseIsoDateParts(isoDate);
  if (!parts) {
    throw new Error(`Invalid ISO civil date: ${isoDate}`);
  }
  const dayNum = civilToDayNumber(parts);
  return formatIsoDateParts(dayNumberToCivil(dayNum + deltaDays));
}

export function diffIsoDatesInDays(startIso: string, endIso: string): number {
  const startParts = parseIsoDateParts(startIso);
  const endParts = parseIsoDateParts(endIso);
  if (!startParts || !endParts) {
    throw new Error(`Invalid ISO civil dates: ${startIso}, ${endIso}`);
  }
  return civilToDayNumber(endParts) - civilToDayNumber(startParts);
}

/**
 * Converts an Excel 1900-system serial date number into a YYYY-MM-DD civil date string.
 * Rejects serial <= 0, non-finite numbers, or Excel's nonexistent 1900-02-29 (serial 60).
 */
export function excelSerialToIsoDate(serial: number): string | null {
  if (!Number.isFinite(serial)) return null;
  const wholeDays = Math.floor(serial);
  if (wholeDays <= 0 || wholeDays === 60) return null;
  // Day 1 in Excel is 1900-01-01. Serial >= 61 accounts for Excel's fake 1900-02-29 leap day.
  const baseDayNum = civilToDayNumber({ year: 1899, month: 12, day: wholeDays < 60 ? 31 : 30 });
  return formatIsoDateParts(dayNumberToCivil(baseDayNum + wholeDays));
}

export function normalizeCellDate(raw: unknown): string | null {
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    const parts = parseIsoDateParts(trimmed);
    return parts ? formatIsoDateParts(parts) : null;
  }
  if (typeof raw === 'number') {
    return excelSerialToIsoDate(raw);
  }
  return null;
}

const WEEKDAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export function getShortWeekdayFromIsoDate(isoDate: string): string {
  const parts = parseIsoDateParts(isoDate);
  if (!parts) {
    throw new Error(`Invalid ISO civil date: ${isoDate}`);
  }
  // 1970-01-01 (dayNumber 0) was a Thursday (index 4).
  const dayNum = civilToDayNumber(parts);
  const idx = ((dayNum + 4) % 7 + 7) % 7;
  return WEEKDAY_NAMES[idx] ?? 'Mon';
}

export function getTodayKolkataIsoDate(now: Date = new Date()): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(now);
}

export function formatCivilDateDisplay(isoDate: string): string {
  const parts = parseIsoDateParts(isoDate);
  if (!parts) return isoDate;
  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];
  const monthName = months[parts.month - 1] ?? '';
  return `${String(parts.day).padStart(2, '0')} ${monthName} ${parts.year}`;
}
