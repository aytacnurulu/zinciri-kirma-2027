import az from './az.js';
import en from './en.js';
import { DEFAULT_LANGUAGE, LANGUAGES } from '../config/appConfig.js';

const dictionaries = { az, en };
const listeners = new Set();
let locale = DEFAULT_LANGUAGE;

function interpolate(text, params) {
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (match, key) => (key in params ? String(params[key]) : match));
}

/** Translate a key in the active locale (falls back to English, then the key itself). */
export function t(key, params) {
  const text = dictionaries[locale][key] ?? dictionaries.en[key] ?? key;
  return interpolate(text, params);
}

/** Translate into a specific language regardless of the active one (used for seeding). */
export function translateIn(lang, key, params) {
  const text = dictionaries[lang]?.[key] ?? dictionaries.en[key] ?? key;
  return interpolate(text, params);
}

export function getLocale() {
  return locale;
}

export function isSupported(lang) {
  return LANGUAGES.includes(lang);
}

export function setLocale(lang, { silent = false } = {}) {
  if (!isSupported(lang)) return;
  const changed = lang !== locale;
  locale = lang;
  document.documentElement.lang = lang;
  document.title = t('app.title');
  if (changed && !silent) listeners.forEach((fn) => fn(lang));
}

export function onLocaleChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
