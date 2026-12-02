const LOGP = '[NV TM]';
const MAX_LOG_ENTRIES = 200;
const LOG_LEVEL_KEY = 'nv_log_level';
const LOGS_STORAGE_KEY = 'nv_logs';
const LVL: Record<LogLevel, number> = { error: 0, warn: 1, info: 2, debug: 3 };

const entries: LogEntry[] = [];
const listeners = new Set<() => void>();
let hydrated = false;

function normalizeLevel(level: string | undefined): LogLevel {
  const v = String(level || 'info').toLowerCase();
  if (v === 'error' || v === 'warn' || v === 'info' || v === 'debug') return v;
  return 'info';
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function formatTimestamp(date = new Date()): string {
  return (
    `${pad2(date.getHours())}:${pad2(date.getMinutes())}:` +
    `${pad2(date.getSeconds())}.${String(date.getMilliseconds()).padStart(3, '0')}`
  );
}

function formatArg(arg: unknown): string {
  if (typeof arg === 'string') return arg;
  if (typeof arg === 'number' || typeof arg === 'boolean' || arg == null) return String(arg);
  if (arg instanceof Error) return arg.message ? `${arg.name}: ${arg.message}` : arg.name;
  try {
    return JSON.stringify(arg);
  } catch (e) {
    console.debug(`${LOGP} Failed to serialize log arg`, e);
    return String(arg);
  }
}

function readPersistedRaw(key: string): string | null {
  if (typeof GM_getValue !== 'undefined') {
    try {
      const val = GM_getValue<unknown>(key);
      if (val !== undefined && val !== null) return String(val);
    } catch (e) {
      console.debug(`${LOGP} GM_getValue failed for ${key}`, e);
    }
  }
  try {
    return localStorage.getItem(key);
  } catch (e) {
    console.debug(`${LOGP} localStorage getItem failed for ${key}`, e);
    return null;
  }
}

function writePersistedRaw(key: string, value: string): void {
  if (typeof GM_setValue !== 'undefined') {
    try {
      GM_setValue(key, value);
    } catch (e) {
      console.warn(`${LOGP} GM_setValue failed for ${key}`, e);
    }
  }
  try {
    localStorage.setItem(key, value);
  } catch (e) {
    console.warn(`${LOGP} localStorage setItem failed for ${key}`, e);
  }
}

function removePersistedRaw(key: string): void {
  if (typeof GM_deleteValue !== 'undefined') {
    try {
      GM_deleteValue(key);
    } catch (e) {
      console.warn(`${LOGP} GM_deleteValue failed for ${key}`, e);
    }
  }
  try {
    localStorage.removeItem(key);
  } catch (e) {
    console.warn(`${LOGP} localStorage removeItem failed for ${key}`, e);
  }
}

function sanitizePersistedEntries(raw: string | null): LogEntry[] {
  if (!raw) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (e) {
    console.warn(`${LOGP} Failed to parse persisted ${LOGS_STORAGE_KEY}`, e);
    return [];
  }
  if (!Array.isArray(parsed)) return [];
  const valid: LogEntry[] = [];
  for (const item of parsed) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Partial<LogEntry>;
    if (typeof rec.ts !== 'string' || typeof rec.message !== 'string') continue;
    valid.push({
      ts: rec.ts,
      level: normalizeLevel(rec.level),
      message: rec.message,
    });
  }
  return valid.length > MAX_LOG_ENTRIES
    ? valid.slice(valid.length - MAX_LOG_ENTRIES)
    : valid;
}

function ensureHydrated(): void {
  if (hydrated) return;
  hydrated = true;
  entries.length = 0;
  entries.push(...sanitizePersistedEntries(readPersistedRaw(LOGS_STORAGE_KEY)));
}

function persistEntries(): void {
  try {
    writePersistedRaw(LOGS_STORAGE_KEY, JSON.stringify(entries));
  } catch (e) {
    console.warn(`${LOGP} Failed to serialize ${LOGS_STORAGE_KEY}`, e);
  }
}

function notifyListeners(): void {
  listeners.forEach(fn => {
    try {
      fn();
    } catch (e) {
      console.error(`${LOGP} Log listener failed`, e);
    }
  });
}

export function getLogLevel(): LogLevel {
  return normalizeLevel(readPersistedRaw(LOG_LEVEL_KEY) ?? 'info');
}

export function isDebugEnabled(): boolean {
  return getLogLevel() === 'debug';
}

export function setLogLevel(level: string): void {
  writePersistedRaw(LOG_LEVEL_KEY, normalizeLevel(level));
  notifyListeners();
}

export function recordLogEntry(level: LogLevel, message: string): void {
  ensureHydrated();
  if (level === 'debug' && !isDebugEnabled()) return;
  entries.push({ ts: formatTimestamp(), level, message: String(message || '').trim() });
  if (entries.length > MAX_LOG_ENTRIES) {
    entries.splice(0, entries.length - MAX_LOG_ENTRIES);
  }
  persistEntries();
  notifyListeners();
}

export function log(level: string, ...args: unknown[]): void {
  const wantLevel = normalizeLevel(level);
  const cur = LVL[getLogLevel()];
  if (LVL[wantLevel] > cur) return;

  const msg = args.map(formatArg).join(' ');
  recordLogEntry(wantLevel, msg);

  try {
    if (wantLevel === 'error') console.error(LOGP, ...args);
    else if (wantLevel === 'warn') console.warn(LOGP, ...args);
    else if (wantLevel === 'info') console.info(LOGP, ...args);
    else console.debug(LOGP, ...args);
  } catch (e) {
    console.error('Critical failure in logger', e);
  }
}

export function getLogEntries(): LogEntry[] {
  ensureHydrated();
  return entries.slice();
}

export function reloadLogsFromStorage(): LogEntry[] {
  hydrated = false;
  entries.length = 0;
  ensureHydrated();
  notifyListeners();
  return entries.slice();
}

export function clearLogEntries(): void {
  hydrated = true;
  entries.length = 0;
  removePersistedRaw(LOGS_STORAGE_KEY);
  notifyListeners();
}

export function formatLogsForClipboard(): string {
  ensureHydrated();
  return entries.map(e => `[${e.ts}] [${e.level.toUpperCase()}] ${e.message}`).join('\n');
}

export function subscribeLogs(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
