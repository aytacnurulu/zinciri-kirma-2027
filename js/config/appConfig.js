// Constants, starter chain templates and accent palette. No UI strings live here.
export const APP_VERSION = 1;
export const STORAGE_KEY = 'zinciri-kirma-2027:v1';
export const DEFAULT_LANGUAGE = 'az';
export const LANGUAGES = ['az', 'en'];
export const DAYS_IN_WEEK = 7;
export const DEFAULT_MIN_DAYS = 4;
export const DEFAULT_COLOR = '#D97706';
export const STARTER_CREATED_AT = '2027-01-01';
export const SAVE_DEBOUNCE_MS = 350;
export const MOBILE_QUERY = '(max-width: 768px)';

export const LIMITS = {
  minWeeks: 1,
  maxWeeks: 156,
  titleMax: 60,
  goalMax: 140,
  periodMax: 60,
  noteMax: 200,
  answerMax: 80,
};

export const ACCENT_COLORS = [
  '#D97706', '#F59E0B', '#B45309', '#DC2626', '#DB2777',
  '#7C3AED', '#2563EB', '#0D9488', '#059669', '#475569',
];

// Text for starter chains is resolved through i18n keys: `${keyPrefix}.title|prompt|period`.
export const STARTER_CHAINS = [
  {
    id: 'magistr-2027',
    keyPrefix: 'starter.magistr',
    totalWeeks: 6,
    startDate: '2027-01-04',
    minDaysPerWeek: 4,
    color: '#D97706',
  },
  {
    id: 'kitab-2027',
    keyPrefix: 'starter.book',
    totalWeeks: 52,
    startDate: '2027-01-04',
    minDaysPerWeek: 4,
    color: '#B45309',
  },
];

// Lemniscate board geometry (SVG user units).
export const BOARD_GEOMETRY = {
  a: 430,          // half-width of the lemniscate
  stretch: 1.5,    // vertical stretch (PDF loops are rounder than a true Bernoulli curve)
  horizontal: { w: 1000, h: 600 },
  vertical: { w: 600, h: 1000 },
  minRadius: 9,
  maxRadius: 40,
  radiusRatio: 0.36, // ring radius relative to the smallest centre distance
};
