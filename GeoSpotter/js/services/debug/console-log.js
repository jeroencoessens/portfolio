// A silent recorder of the console and of uncaught errors, so a phone (or the home-screen app,
// which has no developer tools) can hand its log over: Debug › Log › Copy log.
//
// It keeps the last MAX lines of this session in memory and saves them now and then (and when the
// page is hidden), so after a crash or a reload the previous session's tail is still there.
// Imported first by main.js, so it hears everything after it.

const MAX = 600; // lines kept this session
const SAVED = 300; // lines saved for the next session
const SAVE_EVERY_MS = 1000; // at most: an error in the frame loop comes 60 times a second
const KEY = 'geospotter:log:v1';
const LEVELS = ['debug', 'log', 'info', 'warn', 'error'];

const startedAt = Date.now();
/** @type {{t:number, level:string, text:string}[]} */
const lines = [];
let previous = null; // {startedAt, savedAt, lines}
let saveTimer = 0;

try {
  previous = JSON.parse(localStorage.getItem(KEY) || 'null');
} catch {
  previous = null;
}

/** One argument as text: strings as they are, errors with the top of their stack, objects as JSON. */
function show(a) {
  if (typeof a === 'string') return a;
  if (a instanceof Error) return `${a.name}: ${a.message}${a.stack ? `\n    ${a.stack.split('\n').slice(1, 4).map((s) => s.trim()).join('\n    ')}` : ''}`;
  if (a === undefined) return 'undefined';
  if (typeof a === 'object' && a !== null) {
    try {
      const json = JSON.stringify(a);
      return json.length > 600 ? `${json.slice(0, 600)}…` : json;
    } catch {
      return String(a);
    }
  }
  return String(a);
}

function record(level, args) {
  const text = args.map(show).join(' ');
  lines.push({ t: Date.now(), level, text: text.length > 2000 ? `${text.slice(0, 2000)}…` : text });
  if (lines.length > MAX) lines.splice(0, lines.length - MAX);
  saveTimer ||= setTimeout(save, SAVE_EVERY_MS);
}

function save() {
  clearTimeout(saveTimer);
  saveTimer = 0;
  try {
    localStorage.setItem(KEY, JSON.stringify({ startedAt, savedAt: Date.now(), lines: lines.slice(-SAVED) }));
  } catch {
    /* storage full or blocked: the log is a nice-to-have */
  }
}

for (const level of LEVELS) {
  const original = console[level]?.bind(console);
  if (!original) continue;
  console[level] = (...args) => {
    original(...args);
    try {
      record(level, args);
    } catch {
      /* never let logging break the game */
    }
  };
}
addEventListener('error', (e) => {
  // Script errors carry a message and place; failed resources (img, script) only a target.
  if (e.message) record('error', [`Uncaught ${e.message} (${(e.filename || '').split('/').pop()}:${e.lineno}:${e.colno})`, e.error?.stack ? e.error : '']);
  else if (e.target && e.target !== window) record('error', [`Failed to load ${e.target.tagName?.toLowerCase()} ${e.target.src || e.target.href || ''}`]);
}, true);
addEventListener('unhandledrejection', (e) => record('error', ['Unhandled rejection:', e.reason]));
addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && save());

const pad = (n, w = 2) => String(n).padStart(w, '0');
const clock = (t) => {
  const d = new Date(t);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}.${pad(d.getMilliseconds(), 3)}`;
};
const format = (l) => `${clock(l.t)} ${l.level.padEnd(5)} ${l.text}`;

export const consoleLog = {
  /** Counts for the debug panel. */
  counts() {
    return {
      lines: lines.length,
      warnings: lines.filter((l) => l.level === 'warn').length,
      errors: lines.filter((l) => l.level === 'error').length,
      previous: previous?.lines?.length || 0,
    };
  },

  /** The last n lines of this session, formatted. */
  tail(n = 40) {
    return lines.slice(-n).map(format).join('\n');
  },

  /** Everything, as plain text to paste: a header (key: value lines), this session, then the previous one. */
  text(header = {}) {
    const head = Object.entries(header).map(([k, v]) => `${k}: ${v}`);
    const out = [...head, '', `--- this session (since ${new Date(startedAt).toLocaleString()}) ---`, ...lines.map(format)];
    if (previous?.lines?.length) {
      out.push('', `--- previous session (${new Date(previous.startedAt).toLocaleString()} – ${new Date(previous.savedAt).toLocaleTimeString()}) ---`, ...previous.lines.map(format));
    }
    return out.join('\n');
  },

  clear() {
    lines.length = 0;
    previous = null;
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* nothing to clear */
    }
  },
};
