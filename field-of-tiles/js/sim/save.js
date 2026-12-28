/** Three save slots plus settings, in browser storage. Works without storage too (nothing is kept then). */
import { SOURCES } from '../config/facts.js';

const SAVE_VERSION = 1;
export const SLOTS = 3;
const PREFIX = 'field-of-tiles.';

/** Some browsers and embedded pages block storage. Fall back to memory. */
function openStorage() {
  try {
    const s = globalThis.localStorage;
    s.setItem(`${PREFIX}test`, '1');
    s.removeItem(`${PREFIX}test`);
    return s;
  } catch {
    const memory = new Map();
    return {
      temporary: true,
      getItem: (k) => memory.get(k) ?? null,
      setItem: (k, v) => void memory.set(k, String(v)),
      removeItem: (k) => void memory.delete(k),
    };
  }
}

export class SaveStore {
  constructor(storage = openStorage()) {
    this.storage = storage;
    /** True when nothing will survive closing the page. */
    this.temporary = Boolean(storage.temporary);
  }

  /** @returns {null | {savedAt:number, data:object} | {broken:true}} */
  read(slot) {
    const text = this.storage.getItem(`${PREFIX}slot${slot}`);
    if (!text) return null;
    return parseSave(text) ?? { broken: true };
  }

  write(slot, game) {
    try {
      this.storage.setItem(`${PREFIX}slot${slot}`, packSave(game));
      return true;
    } catch {
      return false; // storage full or blocked
    }
  }

  remove(slot) {
    this.storage.removeItem(`${PREFIX}slot${slot}`);
  }

  /** The slot played in this tab, or null. Survives a reload, but not closing the tab. */
  get playing() {
    try {
      const slot = globalThis.sessionStorage.getItem(`${PREFIX}playing`);
      return slot === null ? null : Number(slot);
    } catch {
      return null;
    }
  }
  set playing(slot) {
    try {
      if (slot === null) globalThis.sessionStorage.removeItem(`${PREFIX}playing`);
      else globalThis.sessionStorage.setItem(`${PREFIX}playing`, String(slot));
    } catch {
      /* then a reload shows the title screen */
    }
  }

  /** @returns {string|null} the raw save text of a slot, for copying */
  exportText(slot) {
    return this.storage.getItem(`${PREFIX}slot${slot}`);
  }

  /** @returns {boolean} false when the text is not a save of this game */
  importText(slot, text) {
    if (!parseSave(text)) return false;
    this.storage.setItem(`${PREFIX}slot${slot}`, text);
    return true;
  }

  settings() {
    const defaults = { sound: true, shadows: true, greet: true, quality: 'auto', hints: [], unread: [], facts: [], economy: null };
    try {
      return { ...defaults, ...JSON.parse(this.storage.getItem(`${PREFIX}settings`) ?? '{}') };
    } catch {
      return defaults;
    }
  }

  saveSettings(settings) {
    try {
      this.storage.setItem(`${PREFIX}settings`, JSON.stringify(settings));
    } catch {
      /* settings are a convenience, losing them is fine */
    }
  }
}

export function packSave(game) {
  return JSON.stringify({ app: 'field-of-tiles', version: SAVE_VERSION, savedAt: Date.now(), data: game.toSave() });
}

export function parseSave(text) {
  try {
    const save = JSON.parse(text);
    const d = save.data;
    const valid =
      save.app === 'field-of-tiles' && save.version <= SAVE_VERSION && Number.isInteger(d.seed) &&
      Number.isInteger(d.divisions) && d.divisions >= 10 && d.divisions <= 160 &&
      typeof d.resources === 'object' && Object.values(d.resources).every(Number.isFinite);
    return valid ? save : null;
  } catch {
    return null;
  }
}

/** Used by tests to make sure every fact points at a known source. */
export const knownSources = Object.keys(SOURCES);
