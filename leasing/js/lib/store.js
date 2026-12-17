// store.js — single source of truth for shopper state, persisted to localStorage.
//
// Everything a shopper picks (their ZIP, lease terms, saved vehicles, compare
// list, submitted reservations) lives here. Views subscribe and re-render.

import { DEFAULT_CONFIG } from './pricing.js';
import { lookupZip } from '../data/geo.js';

const KEY = 'brokerlease.v1';

const DEFAULT_STATE = {
  zip: '',
  config: { ...DEFAULT_CONFIG },
  saved: [],
  compare: [],
  reservations: [],
  theme: 'system',
  filters: {
    bodies: [],
    makes: [],
    fuels: [],
    maxMonthly: null,
    maxDriveOff: null,
    search: '',
    sort: 'monthly',
  },
};

function read() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    // Private windows and blocked site data both land here — run from defaults.
    return null;
  }
}

function write(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage unavailable: the session still works, it just won't persist */
  }
}

const listeners = new Set();

let state = (() => {
  const saved = read();
  if (!saved) return structuredClone(DEFAULT_STATE);
  return {
    ...structuredClone(DEFAULT_STATE),
    ...saved,
    config: { ...DEFAULT_CONFIG, ...(saved.config ?? {}) },
    filters: { ...DEFAULT_STATE.filters, ...(saved.filters ?? {}) },
    saved: Array.isArray(saved.saved) ? saved.saved : [],
    compare: Array.isArray(saved.compare) ? saved.compare : [],
    reservations: Array.isArray(saved.reservations) ? saved.reservations : [],
  };
})();

export function getState() {
  return state;
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function commit(next, { persist = true } = {}) {
  state = next;
  if (persist) write(state);
  listeners.forEach((fn) => fn(state));
}

export function setZip(zip) {
  commit({ ...state, zip: String(zip).trim() });
}

/** The resolved ZIP record, or null when no valid ZIP is set yet. */
export function currentZip() {
  return lookupZip(state.zip);
}

export function setConfig(patch) {
  commit({ ...state, config: { ...state.config, ...patch } });
}

export function setFilters(patch) {
  commit({ ...state, filters: { ...state.filters, ...patch } });
}

export function resetFilters() {
  commit({ ...state, filters: { ...DEFAULT_STATE.filters, sort: state.filters.sort } });
}

export function toggleSaved(id) {
  const saved = state.saved.includes(id)
    ? state.saved.filter((x) => x !== id)
    : [...state.saved, id];
  commit({ ...state, saved });
}

export const MAX_COMPARE = 3;

/** @returns {'added'|'removed'|'full'} */
export function toggleCompare(id) {
  if (state.compare.includes(id)) {
    commit({ ...state, compare: state.compare.filter((x) => x !== id) });
    return 'removed';
  }
  if (state.compare.length >= MAX_COMPARE) return 'full';
  commit({ ...state, compare: [...state.compare, id] });
  return 'added';
}

export function clearCompare() {
  commit({ ...state, compare: [] });
}

export function addReservation(reservation) {
  commit({ ...state, reservations: [reservation, ...state.reservations] });
}

export function setTheme(theme) {
  commit({ ...state, theme });
}

/** Reference number shown on a submitted reservation. */
export function nextReferenceId() {
  const stamp = Date.now().toString(36).toUpperCase().slice(-5);
  const rand = Math.floor(Math.random() * 46656).toString(36).toUpperCase().padStart(3, '0');
  return `BL-${stamp}${rand}`;
}
