// Form validation and JSON backup validation/normalisation. Errors are i18n keys (never raw text).
import { LIMITS, LANGUAGES, APP_VERSION, DAYS_IN_WEEK, DEFAULT_COLOR, DEFAULT_MIN_DAYS } from '../config/appConfig.js';
import { isValidISO } from './dateUtils.js';
import { emptyWeek } from './chainModel.js';

const HEX = /^#[0-9a-f]{6}$/i;

/** @returns {Record<string,{key:string,params?:object}>} field → error */
export function validateChainForm(v) {
  const errors = {};
  const title = (v.title || '').trim();
  const goal = (v.promptQuestion || '').trim();
  const period = (v.periodLabel || '').trim();
  if (!title) errors.title = { key: 'error.titleRequired' };
  else if (title.length > LIMITS.titleMax) errors.title = { key: 'error.titleTooLong', params: { max: LIMITS.titleMax } };
  if (!goal) errors.promptQuestion = { key: 'error.goalRequired' };
  else if (goal.length > LIMITS.goalMax) errors.promptQuestion = { key: 'error.goalTooLong', params: { max: LIMITS.goalMax } };
  if (period.length > LIMITS.periodMax) errors.periodLabel = { key: 'error.periodTooLong', params: { max: LIMITS.periodMax } };
  if (!isValidISO(v.startDate)) errors.startDate = { key: 'error.dateInvalid' };
  const weeks = Number(v.totalWeeks);
  if (!Number.isInteger(weeks) || weeks < LIMITS.minWeeks || weeks > LIMITS.maxWeeks) {
    errors.totalWeeks = { key: 'error.weeksRange', params: { min: LIMITS.minWeeks, max: LIMITS.maxWeeks } };
  }
  const min = Number(v.minDaysPerWeek);
  if (!Number.isInteger(min) || min < 1 || min > DAYS_IN_WEEK) errors.minDaysPerWeek = { key: 'error.minDaysRange' };
  if (!HEX.test(v.color || '')) errors.color = { key: 'error.colorInvalid' };
  return errors;
}

function normalizeWeek(raw) {
  const week = emptyWeek();
  if (raw && Array.isArray(raw.days)) {
    week.days = week.days.map((_, i) => raw.days[i] === true);
  }
  if (raw && raw.notes && typeof raw.notes === 'object') {
    for (let i = 0; i < DAYS_IN_WEEK; i += 1) {
      const note = raw.notes[String(i)];
      week.notes[String(i)] = typeof note === 'string' ? note.slice(0, LIMITS.noteMax) : '';
    }
  }
  week.todos = raw && Array.isArray(raw.todos) ? raw.todos : [];
  return week;
}

/** Returns a sanitised chain or null when the chain is unusable. */
export function normalizeChain(raw) {
  if (!raw || typeof raw !== 'object') return null;
  if (typeof raw.id !== 'string' || !raw.id) return null;
  if (!isValidISO(raw.startDate)) return null;
  const totalWeeks = Number(raw.totalWeeks);
  if (!Number.isInteger(totalWeeks) || totalWeeks < 1 || totalWeeks > LIMITS.maxWeeks) return null;
  const minDays = Number(raw.minDaysPerWeek);
  const chain = {
    id: raw.id,
    isDefault: raw.isDefault === true,
    archived: raw.archived === true,
    title: String(raw.title ?? ''),
    promptQuestion: String(raw.promptQuestion ?? ''),
    periodLabel: String(raw.periodLabel ?? ''),
    startDate: raw.startDate,
    totalWeeks,
    minDaysPerWeek: Number.isInteger(minDays) && minDays >= 1 && minDays <= 7 ? minDays : DEFAULT_MIN_DAYS,
    color: HEX.test(raw.color || '') ? raw.color : DEFAULT_COLOR,
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : raw.startDate,
    answers: {
      left: String(raw.answers?.left ?? '').slice(0, LIMITS.answerMax),
      right: String(raw.answers?.right ?? '').slice(0, LIMITS.answerMax),
    },
    weeks: {},
  };
  for (const key of ['titleKey', 'promptQuestionKey', 'periodLabelKey']) {
    if (typeof raw[key] === 'string' && raw[key]) chain[key] = raw[key];
  }
  if (raw.weeks && typeof raw.weeks === 'object') {
    for (const [n, week] of Object.entries(raw.weeks)) {
      const num = Number(n);
      if (Number.isInteger(num) && num >= 1) chain.weeks[String(num)] = normalizeWeek(week);
    }
  }
  return chain;
}

/** Validate a parsed backup object. @returns {{ok:true,data:object}|{ok:false,errorKey:string}} */
export function validateBackup(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { ok: false, errorKey: 'error.importInvalidShape' };
  if (raw.version !== APP_VERSION) return { ok: false, errorKey: 'error.importVersion' };
  if (!LANGUAGES.includes(raw.language)) return { ok: false, errorKey: 'error.importLanguage' };
  if (!Array.isArray(raw.chains)) return { ok: false, errorKey: 'error.importInvalidShape' };
  const chains = raw.chains.map(normalizeChain).filter(Boolean);
  if (raw.chains.length > 0 && chains.length === 0) return { ok: false, errorKey: 'error.importNoChains' };
  const visible = chains.filter((c) => !c.archived);
  const active = chains.some((c) => c.id === raw.activeChainId && !c.archived)
    ? raw.activeChainId
    : visible[0]?.id ?? null;
  return { ok: true, data: { version: APP_VERSION, language: raw.language, activeChainId: active, chains } };
}
