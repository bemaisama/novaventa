const LOGP = '[NV TM]';
const MAX_LOG_ENTRIES = 200;
const LVL: Record<LogLevel, number> = { error: 0, warn: 1, info: 2, debug: 3 };

const entries: LogEntry[] = [];
const listeners = new Set<() => void>();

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
  try {
    let raw: unknown = null;
    if (typeof GM_getValue !== 'undefined') {
      raw = GM_getValue<unknown>('nv_log_level');
    }
    if (raw == null) {
      raw = localStorage.getItem('nv_log_level');
    }
    return normalizeLevel(raw == null ? 'info' : String(raw));
  } catch (e) {
    console.debug(`${LOGP} Failed to read log level`, e);
    return 'info';
  }
}

export function isDebugEnabled(): boolean {
  return getLogLevel() === 'debug';
}

export function setLogLevel(level: string): void {
  const normalized = normalizeLevel(level);
  if (typeof GM_setValue !== 'undefined') {
    try {
      GM_setValue('nv_log_level', normalized);
    } catch (e) {
      console.warn(`${LOGP} Failed to save log level to GM_setValue`, e);
    }
  }
  try {
    localStorage.setItem('nv_log_level', normalized);
  } catch (e) {
    console.warn(`${LOGP} Failed to save log level to localStorage`, e);
  }
  notifyListeners();
}

export function recordLogEntry(level: LogLevel, message: string): void {
  if (level === 'debug' && !isDebugEnabled()) return;
  entries.push({ ts: formatTimestamp(), level, message: String(message || '').trim() });
  if (entries.length > MAX_LOG_ENTRIES) {
    entries.splice(0, entries.length - MAX_LOG_ENTRIES);
  }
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
  return entries.slice();
}

export function clearLogEntries(): void {
  entries.length = 0;
  notifyListeners();
}

export function formatLogsForClipboard(): string {
  return entries.map(e => `[${e.ts}] [${e.level.toUpperCase()}] ${e.message}`).join('\n');
}

export function subscribeLogs(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
