// Centralised state: { language, activeChainId, chains }. Subscribers get (state, meta).
import { DEFAULT_LANGUAGE, LIMITS } from '../config/appConfig.js';
import * as storage from '../services/storage.js';
import { setLocale } from '../i18n/index.js';
import { createStarterChains, createChain, emptyWeek } from '../utils/chainModel.js';

let state = null;
const subscribers = new Set();

function commit(meta) {
  storage.save(state);
  subscribers.forEach((fn) => fn(state, meta));
}

export function initStore(saved) {
  state = saved ?? {
    language: DEFAULT_LANGUAGE,
    activeChainId: 'magistr-2027',
    chains: createStarterChains(),
  };
  if (!saved) storage.save(state);
  return state;
}

export const getState = () => state;
export const findChain = (id) => state.chains.find((c) => c.id === id) || null;
export const getActiveChain = (s = state) => s.chains.find((c) => c.id === s.activeChainId && !c.archived) || null;
export const getArchivedChains = (s = state) => s.chains.filter((c) => c.archived);

export function subscribe(fn) {
  subscribers.add(fn);
  return () => subscribers.delete(fn);
}

export function setLanguage(language) {
  if (state.language === language) return;
  state.language = language;
  setLocale(language); // updates <html lang>, title and notifies onLocaleChange listeners
  commit({ type: 'language' });
}

export function setActiveChain(id) {
  const chain = findChain(id);
  if (!chain || chain.archived) return;
  state.activeChainId = id;
  commit({ type: 'active' });
}

export function addChain(data) {
  const chain = createChain(data);
  state.chains.push(chain);
  state.activeChainId = chain.id;
  commit({ type: 'chains' });
  return chain;
}

/** `patch` values of `null` delete the key (used to drop starter translation keys). */
export function updateChain(id, patch) {
  const chain = findChain(id);
  if (!chain) return;
  for (const [key, value] of Object.entries(patch)) {
    if (value === null) delete chain[key];
    else chain[key] = value;
  }
  commit({ type: 'chains' });
}

function pickFallbackActive() {
  if (!state.chains.some((c) => c.id === state.activeChainId && !c.archived)) {
    state.activeChainId = state.chains.find((c) => !c.archived)?.id ?? null;
  }
}

export function archiveChain(id, archived = true) {
  const chain = findChain(id);
  if (!chain) return;
  chain.archived = archived;
  if (archived) pickFallbackActive();
  else if (!state.activeChainId) state.activeChainId = id;
  commit({ type: 'chains' });
}

export function deleteChain(id) {
  state.chains = state.chains.filter((c) => c.id !== id);
  pickFallbackActive();
  commit({ type: 'chains' });
}

export function toggleDay(chainId, weekNumber, dayIndex) {
  const chain = findChain(chainId);
  if (!chain) return;
  const week = (chain.weeks[String(weekNumber)] ??= emptyWeek());
  week.days[dayIndex] = !week.days[dayIndex];
  commit({ type: 'week', chainId, weekNumber });
}

export function setNote(chainId, weekNumber, dayIndex, text) {
  const chain = findChain(chainId);
  if (!chain) return;
  const week = (chain.weeks[String(weekNumber)] ??= emptyWeek());
  week.notes[String(dayIndex)] = text.slice(0, LIMITS.noteMax);
  commit({ type: 'note', chainId, weekNumber });
}

export function setAnswer(chainId, side, text) {
  const chain = findChain(chainId);
  if (!chain) return;
  chain.answers[side] = text.slice(0, LIMITS.answerMax);
  commit({ type: 'answer', chainId });
}

export function replaceState(data) {
  state = { ...data };
  setLocale(state.language);
  commit({ type: 'replace' });
}

export function exportData() {
  return storage.exportJSON(state);
}
