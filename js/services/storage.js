// The only module that touches localStorage (Repository pattern).
// To move to Supabase/Firebase later, keep this API and swap the implementation.
import { STORAGE_KEY, APP_VERSION } from '../config/appConfig.js';
import { validateBackup } from '../utils/validators.js';

function toSnapshot(state) {
  return {
    version: APP_VERSION,
    language: state.language,
    activeChainId: state.activeChainId,
    chains: state.chains,
  };
}

/** @returns {object|null} validated state or null when nothing (valid) is stored. */
export function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const result = validateBackup(JSON.parse(raw));
    return result.ok ? result.data : null;
  } catch {
    return null;
  }
}

export function save(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(toSnapshot(state)));
    return true;
  } catch {
    return false;
  }
}

export function exportJSON(state) {
  return JSON.stringify(toSnapshot(state), null, 2);
}

/** @returns {{ok:true,data:object}|{ok:false,errorKey:string}} */
export function importJSON(text) {
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, errorKey: 'error.importInvalidFile' };
  }
  return validateBackup(parsed);
}
