import { clearLogEntries, log } from './logger.js';
import {
  DEFAULT_DRAWER_WIDTH,
  LEGACY_KEYS,
  STATE_KEY,
  createDefaultUIState,
  createEmptyState,
  migrateLocalStorageToGM,
  migrateState,
} from './state-migration.js';

export { DEFAULT_DRAWER_WIDTH };

let currentState: AppState | null = null;

function getStorage(key: string): string | null {
  if (typeof GM_getValue !== 'undefined') {
    try {
      const val = GM_getValue<unknown>(key);
      if (val !== undefined && val !== null) return String(val);
    } catch (e) {
      log('warn', `GM_getValue error for ${key}`, e);
    }
  }
  try {
    return localStorage.getItem(key);
  } catch (e) {
    log('warn', `localStorage getItem failed for ${key}`, e);
    return null;
  }
}

function setStorage(key: string, val: string): void {
  if (typeof GM_setValue !== 'undefined') {
    try {
      GM_setValue(key, val);
    } catch (e) {
      log('warn', `GM_setValue error for ${key}`, e);
    }
  }
  try {
    localStorage.setItem(key, val);
  } catch (e) {
    log('error', `localStorage setItem failed for ${key}`, e);
  }
}

function removeStorage(key: string): void {
  if (typeof GM_deleteValue !== 'undefined') {
    try {
      GM_deleteValue(key);
    } catch (e) {
      log('warn', `GM_deleteValue error for ${key}`, e);
    }
  }
  try {
    localStorage.removeItem(key);
  } catch (e) {
    log('warn', `localStorage removeItem failed for ${key}`, e);
  }
}

function saveAggregate(data: AppState): void {
  try {
    setStorage(STATE_KEY, JSON.stringify(data));
  } catch (e) {
    log('error', `Failed to save ${STATE_KEY} to Storage`, e);
  }
}

export function init(): AppState {
  migrateLocalStorageToGM();
  let raw: unknown = null;
  try {
    const rawStr = getStorage(STATE_KEY);
    raw = rawStr ? JSON.parse(rawStr) : null;
  } catch (e) {
    log('warn', `Failed to parse aggregate state ${STATE_KEY}`, e);
    raw = null;
  }
  const st = migrateState(raw, getStorage);
  currentState = st;
  saveAggregate(st);
  return st;
}

export function get(): AppState | null {
  return currentState || null;
}

export function getUI(): UIState {
  return currentState?.ui || createDefaultUIState();
}

export function setUI(part: Partial<UIState>): void {
  const st = currentState || createEmptyState();
  st.ui = Object.assign({}, st.ui, part);
  currentState = st;
  saveAggregate(st);
}

export function setFlags(part: Partial<AppState['flags']>): void {
  const st = currentState || createEmptyState();
  st.flags = Object.assign({}, st.flags, part);
  currentState = st;
  saveAggregate(st);
}

export function setQueue(products: string[]): void {
  const st = currentState || createEmptyState();
  st.queue = {
    products: Array.isArray(products) ? products.slice() : [],
    items: st.queue?.items ? st.queue.items.slice() : [],
    mode: st.queue?.mode || 'edit',
  };
  currentState = st;
  saveAggregate(st);
}

export function startQueueTracking(
  lines: string[],
  parseFn: (line: string) => { code: string; quantity: string; person: string }
): QueueTrackItem[] {
  const st = currentState || createEmptyState();
  const cleanLines = Array.isArray(lines) ? lines.map(s => String(s || '').trim()).filter(Boolean) : [];
  const items: QueueTrackItem[] = cleanLines.map((raw, idx) => {
    const parsed = parseFn(raw);
    return {
      id: idx + 1,
      raw,
      code: String(parsed.code || '').trim().toUpperCase(),
      quantity: Math.max(1, parseInt(parsed.quantity || '1', 10) || 1),
      person: String(parsed.person || '').trim(),
      status: 'pending',
    };
  });
  st.queue = {
    products: cleanLines.slice(),
    items,
    mode: 'track',
  };
  currentState = st;
  saveAggregate(st);
  return items;
}

export function updateQueueItemStatus(
  id: number,
  status: QueueItemStatus,
  detail?: string
): void {
  const st = currentState || createEmptyState();
  const prevItems = st.queue?.items || [];
  const nextItems = prevItems.map(item =>
    item.id === id
      ? { ...item, status, detail: detail !== undefined ? detail : item.detail }
      : item
  );
  st.queue = {
    products: st.queue?.products ? st.queue.products.slice() : [],
    items: nextItems,
    mode: st.queue?.mode || 'track',
  };
  currentState = st;
  saveAggregate(st);
}

export function setQueueMode(mode: 'edit' | 'track'): void {
  const st = currentState || createEmptyState();
  st.queue = {
    products: st.queue?.products ? st.queue.products.slice() : [],
    items: st.queue?.items ? st.queue.items.slice() : [],
    mode,
  };
  currentState = st;
  saveAggregate(st);
}

export function setCaptured(list: Product[]): void {
  const st = currentState || createEmptyState();
  st.capturedProducts = Array.isArray(list) ? list.slice() : [];
  currentState = st;
  saveAggregate(st);
}

export function setFailed(text: string, data: Product[]): void {
  const st = currentState || createEmptyState();
  st.failed = {
    text: String(text || ''),
    data: Array.isArray(data) ? data.slice() : [],
  };
  currentState = st;
  saveAggregate(st);
}

export function setCurrentEntry(part: Partial<AppState['currentEntry']>): void {
  const st = currentState || createEmptyState();
  st.currentEntry = Object.assign({}, st.currentEntry, part);
  currentState = st;
  saveAggregate(st);
}

export function hardReset(): void {
  removeStorage(STATE_KEY);
  removeStorage('nv_log_level');
  clearLogEntries();
  if (typeof GM_deleteValue !== 'undefined') {
    LEGACY_KEYS.forEach(k => {
      try {
        GM_deleteValue(k);
      } catch (e) {
        log('warn', `Failed to delete GM legacy key ${k} on hard reset`, e);
      }
    });
  }
  const st = createEmptyState();
  currentState = st;
  saveAggregate(st);
}
