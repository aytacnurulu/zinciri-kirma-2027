// Week calculations, Monday alignment and locale-aware formatting (via the active i18n dictionary).
import { t, getLocale } from '../i18n/index.js';

const pad = (n) => String(n).padStart(2, '0');

export function parseISO(iso) {
  const [y, m, d] = String(iso).split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function toISO(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function isValidISO(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(iso))) return false;
  return toISO(parseISO(iso)) === iso;
}

export function addDays(date, days) {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  copy.setDate(copy.getDate() + days);
  return copy;
}

/** Snap any date (Date or ISO string) back to the Monday of its week. */
export function alignToMonday(input) {
  const date = typeof input === 'string' ? parseISO(input) : input;
  const offset = (date.getDay() + 6) % 7; // Mon=0 … Sun=6
  return addDays(date, -offset);
}

export function weekStart(chain, weekNumber) {
  return addDays(parseISO(chain.startDate), (weekNumber - 1) * 7);
}

export function weekEnd(chain, weekNumber) {
  return addDays(weekStart(chain, weekNumber), 6);
}

export function isSameDay(a, b) {
  return toISO(a) === toISO(b);
}

/** Week number (1-based) containing `today`; before the start → 1; after the end → null. */
export function getCurrentWeekNumber(chain, today = new Date()) {
  const start = parseISO(chain.startDate);
  const diffDays = Math.floor((new Date(today.getFullYear(), today.getMonth(), today.getDate()) - start) / 86400000);
  if (diffDays < 0) return 1;
  const week = Math.floor(diffDays / 7) + 1;
  return week <= chain.totalWeeks ? week : null;
}

export function monthName(index, { short = false } = {}) {
  return t(short ? `date.monthShort.${index}` : `date.month.${index}`);
}

export function weekdayName(index, { long = false } = {}) {
  return t(long ? `date.weekdayLong.${index}` : `date.weekday.${index}`);
}

export function formatShort(date) {
  return t('date.short', { day: date.getDate(), month: monthName(date.getMonth()) });
}

export function formatRange(start, end) {
  return t('date.rangeFull', { start: formatShort(start), end: formatShort(end), year: end.getFullYear() });
}

export function formatWeekTitle(chain, weekNumber) {
  return t('week.title', { n: weekNumber, range: formatRange(weekStart(chain, weekNumber), weekEnd(chain, weekNumber)) });
}

export function upperLocale(text) {
  return text.toLocaleUpperCase(getLocale() === 'az' ? 'az' : 'en');
}
