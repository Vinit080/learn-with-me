import { describe, expect, it } from 'vitest';
import {
  addDaysToIsoDate,
  compareIsoDates,
  diffIsoDatesInDays,
  excelSerialToIsoDate,
  getShortWeekdayFromIsoDate,
  isValidIsoDate,
  normalizeCellDate,
} from '@/domain/date';

describe('Civil date utilities (Asia/Kolkata location-agnostic)', () => {
  it('validates leap years and calendar bounds strictly', () => {
    expect(isValidIsoDate('2026-12-18')).toBe(true);
    expect(isValidIsoDate('2024-02-29')).toBe(true);
    expect(isValidIsoDate('2026-02-29')).toBe(false);
    expect(isValidIsoDate('2027-04-31')).toBe(false);
    expect(isValidIsoDate('18-12-2026')).toBe(false);
  });

  it('performs exact civil day addition and difference across months/years', () => {
    expect(addDaysToIsoDate('2026-12-18', 133)).toBe('2027-04-30');
    expect(diffIsoDatesInDays('2026-12-18', '2027-04-30')).toBe(133);
    expect(addDaysToIsoDate('2027-04-30', 1)).toBe('2027-05-01');
    expect(addDaysToIsoDate('2027-04-30', 21)).toBe('2027-05-21');
    expect(compareIsoDates('2026-12-18', '2027-04-30')).toBe(-1);
    expect(getShortWeekdayFromIsoDate('2026-12-18')).toBe('Fri');
    expect(getShortWeekdayFromIsoDate('2027-04-30')).toBe('Fri');
  });

  it('converts Excel 1900 serial dates without timezone drift and rejects fake 1900-02-29', () => {
    // 2026-12-18 is Excel serial 46374; 2027-04-30 is 46507
    expect(excelSerialToIsoDate(46374)).toBe('2026-12-18');
    expect(excelSerialToIsoDate(46507)).toBe('2027-04-30');
    expect(excelSerialToIsoDate(1)).toBe('1900-01-01');
    expect(excelSerialToIsoDate(59)).toBe('1900-02-28');
    expect(excelSerialToIsoDate(60)).toBeNull();
    expect(excelSerialToIsoDate(61)).toBe('1900-03-01');
    expect(normalizeCellDate(' 2026-12-18 ')).toBe('2026-12-18');
    expect(normalizeCellDate(46374)).toBe('2026-12-18');
  });
});
