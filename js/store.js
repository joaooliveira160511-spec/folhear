import { freshState, hydrate } from './engine.js';

const KEY = 'folhear:v1';

const read = () => {
  try { return hydrate(JSON.parse(localStorage.getItem(KEY))); } catch { return null; }
};

export const store = {
  state: read() || freshState(),
  saveFailed: false,

  save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(this.state));
      this.saveFailed = false;
    } catch { this.saveFailed = true; }
  },

  reload() { this.state = read() || freshState(); },

  replace(raw) {
    const next = hydrate(raw);
    if (!next) return false;
    next.active = null;
    this.state = next;
    this.save();
    return true;
  },

  reset() {
    this.state = freshState();
    this.save();
  },
};

export const STORE_KEY = KEY;
