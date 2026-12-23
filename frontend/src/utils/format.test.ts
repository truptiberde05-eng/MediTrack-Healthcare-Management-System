import { describe, expect, it } from 'vitest';
import { formatCurrency, formatDate, formatTime, humanize, nowHHmm, todayISO, toTimeInput } from './format';

describe('format helpers', () => {
  it('humanizes enum values', () => {
    expect(humanize('NO_SHOW')).toBe('No Show');
    expect(humanize('PARTIALLY_PAID')).toBe('Partially Paid');
    expect(humanize(null)).toBe('');
  });

  it('formats dates without time-zone shifts', () => {
    expect(formatDate('2026-12-01')).toBe('01 Dec 2026');
    expect(formatDate('2026-12-01T23:30:00')).toBe('01 Dec 2026');
    expect(formatDate(null)).toBe('-');
  });

  it('formats times', () => {
    expect(formatTime('14:30:00')).toBe('2:30 PM');
    expect(formatTime('00:05:00')).toBe('12:05 AM');
    expect(formatTime('12:00')).toBe('12:00 PM');
    expect(toTimeInput('09:30:00')).toBe('09:30');
  });

  it('builds local date/time strings', () => {
    const d = new Date(2026, 0, 5, 7, 3);
    expect(todayISO(d)).toBe('2026-01-05');
    expect(nowHHmm(d)).toBe('07:03');
  });

  it('formats rupees', () => {
    expect(formatCurrency(1900)).toContain('1,900.00');
    expect(formatCurrency(null)).toContain('0.00');
  });
});
