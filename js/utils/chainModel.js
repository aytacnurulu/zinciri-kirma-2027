// Chain data model helpers: factories, text resolution and progress statistics.
import {
  STARTER_CHAINS, STARTER_CREATED_AT, DEFAULT_COLOR, DEFAULT_MIN_DAYS, DAYS_IN_WEEK,
} from '../config/appConfig.js';
import { t, translateIn } from '../i18n/index.js';
import { alignToMonday, toISO } from './dateUtils.js';

export const TEXT_FIELDS = ['title', 'promptQuestion', 'periodLabel'];

export function emptyWeek() {
  return {
    days: Array(DAYS_IN_WEEK).fill(false),
    notes: Object.fromEntries(Array.from({ length: DAYS_IN_WEEK }, (_, i) => [String(i), ''])),
    todos: [], // extension point for a future WeekTodoSection
  };
}

export function createStarterChains() {
  return STARTER_CHAINS.map((s) => {
    const keys = {
      titleKey: `${s.keyPrefix}.title`,
      promptQuestionKey: `${s.keyPrefix}.prompt`,
      periodLabelKey: `${s.keyPrefix}.period`,
    };
    return {
      id: s.id,
      isDefault: true,
      archived: false,
      ...keys,
      // Stored fallbacks (Azerbaijani) in case the keys are ever removed.
      title: translateIn('az', keys.titleKey),
      promptQuestion: translateIn('az', keys.promptQuestionKey),
      periodLabel: translateIn('az', keys.periodLabelKey),
      startDate: s.startDate,
      totalWeeks: s.totalWeeks,
      minDaysPerWeek: s.minDaysPerWeek,
      color: s.color,
      createdAt: STARTER_CREATED_AT,
      answers: { left: '', right: '' },
      weeks: {},
    };
  });
}

export function createChain(data) {
  return {
    id: `chain-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    isDefault: false,
    archived: false,
    title: data.title,
    promptQuestion: data.promptQuestion,
    periodLabel: data.periodLabel || '',
    startDate: toISO(alignToMonday(data.startDate)),
    totalWeeks: data.totalWeeks,
    minDaysPerWeek: data.minDaysPerWeek ?? DEFAULT_MIN_DAYS,
    color: data.color || DEFAULT_COLOR,
    createdAt: toISO(new Date()),
    answers: { left: '', right: '' },
    weeks: {},
  };
}

/** Starter chains render from translation keys until the user edits them. */
export function resolveText(chain, field) {
  const key = chain[`${field}Key`];
  return key ? t(key) : chain[field] || '';
}

export function getWeek(chain, weekNumber) {
  return chain.weeks[String(weekNumber)] || emptyWeek();
}

export function countDays(week) {
  return week.days.filter(Boolean).length;
}

export function getChainStats(chain) {
  let closedWeeks = 0;
  let totalDays = 0;
  for (let n = 1; n <= chain.totalWeeks; n += 1) {
    const done = countDays(getWeek(chain, n));
    totalDays += done;
    if (done >= chain.minDaysPerWeek) closedWeeks += 1;
  }
  return { closedWeeks, totalDays };
}
