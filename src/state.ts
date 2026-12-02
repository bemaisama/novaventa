import { log } from './utils.js';

const VERSION = 1;
const KEY = 'nv_state';
const LEGACY_KEYS = [
  'isMinimized', 'isPinned', 'windowPosition', 'isAddingProducts',
  'products', 'capturedProducts', 'failedProducts', 'failedProductsData',
  'currentPerson', 'currentQtyFromLine', 'currentCodeFromLine', 'nv_log_level',
] as const;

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

function migrateLocalStorageToGM(): void {
  if (typeof GM_getValue === 'undefined' || typeof GM_setValue === 'undefined') return;
  try {
    if (!GM_getValue(KEY)) {
      let migrated = false;
      const localData = localStorage.getItem(KEY);
      if (localData) {
        GM_setValue(KEY, localData);
        migrated = true;
      }
      LEGACY_KEYS.forEach(k => {
        const v = localStorage.getItem(k);
        if (v !== null) {
          GM_setValue(k, v);
          migrated = true;
        }
      });
      if (migrated) log('info', 'Estado migrado de localStorage a Tampermonkey (GM_setValue)');
    }
  } catch (e) {
    log('error', 'Fallo al migrar datos a GM_setValue', e);
  }
}

function readLegacyJSON<T>(key: string, fallback: T): T {
  try {
    const v = getStorage(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch (e) {
    log('warn', `Parse error for legacy key ${key}`, e);
    return fallback;
  }
}

function readLegacyString(key: string, fallback: string): string {
  try {
    const v = getStorage(key);
    return v == null ? fallback : String(v);
  } catch (e) {
    log('debug', `Read string fallback for legacy key ${key}`, e);
    return fallback;
  }
}

function readLegacyBool(key: string, fallback: boolean): boolean {
  try {
    const v = getStorage(key);
    return v == null ? fallback : String(v) === 'true';
  } catch (e) {
    log('debug', `Read bool fallback for legacy key ${key}`, e);
    return fallback;
  }
}

type LegacyUIInput = Partial<UIState> & {
  isMinimized?: boolean;
  isPinned?: boolean;
  windowPosition?: unknown;
};

export const DEFAULT_DRAWER_WIDTH = 370;

function normalizeDrawerTab(tab: unknown): DrawerTab {
  return tab === 'captured' || tab === 'failed' || tab === 'queue' ? tab : 'queue';
}

function normalizeDrawerWidth(width: unknown): number {
  return typeof width === 'number' && Number.isFinite(width) && width > 0
    ? Math.round(width)
    : DEFAULT_DRAWER_WIDTH;
}

function createDefaultUIState(): UIState {
  return {
    isCollapsed: false,
    drawerWidth: DEFAULT_DRAWER_WIDTH,
    activeTab: 'queue',
  };
}

function legacyToState(): AppState {
  const productsStr = readLegacyString('products', '');
  const products = productsStr.split('\n').map(s => s.trim()).filter(Boolean);
  const capturedProducts = readLegacyJSON<Product[]>('capturedProducts', []) || [];
  const failedText = readLegacyString('failedProducts', '');
  const failedData = readLegacyJSON<Product[]>('failedProductsData', []) || [];
  const isCollapsed = readLegacyBool('isMinimized', false);
  const isAddingProducts = readLegacyBool('isAddingProducts', false);
  const currentPerson = readLegacyString('currentPerson', '');
  const currentQtyFromLine = readLegacyString('currentQtyFromLine', '1');
  const currentCodeFromLine = readLegacyString('currentCodeFromLine', '');

  return {
    version: VERSION,
    ui: {
      isCollapsed,
      drawerWidth: DEFAULT_DRAWER_WIDTH,
      activeTab: 'queue',
    },
    flags: { isAddingProducts },
    queue: { products },
    capturedProducts,
    failed: { text: failedText, data: failedData },
    currentEntry: {
      person: currentPerson,
      qtyFromLine: currentQtyFromLine,
      codeFromLine: currentCodeFromLine,
    },
  };
}

function createEmptyState(): AppState {
  return {
    version: VERSION,
    ui: createDefaultUIState(),
    flags: { isAddingProducts: false },
    queue: { products: [] },
    capturedProducts: [],
    failed: { text: '', data: [] },
    currentEntry: { person: '', qtyFromLine: '1', codeFromLine: '' },
  };
}

function migrate(raw: unknown): AppState {
  if (!raw || typeof raw !== 'object') return legacyToState();
  const data = raw as Partial<AppState> & { ui?: LegacyUIInput };
  const uiRaw = data.ui;
  return {
    version: VERSION,
    ui: {
      isCollapsed: Boolean(uiRaw?.isCollapsed ?? uiRaw?.isMinimized ?? false),
      drawerWidth: normalizeDrawerWidth(uiRaw?.drawerWidth),
      activeTab: normalizeDrawerTab(uiRaw?.activeTab),
    },
    flags: {
      isAddingProducts: Boolean(data.flags?.isAddingProducts),
    },
    queue: {
      products: Array.isArray(data.queue?.products) ? data.queue.products.slice() : [],
    },
    capturedProducts: Array.isArray(data.capturedProducts) ? data.capturedProducts.slice() : [],
    failed: {
      text: typeof data.failed?.text === 'string' ? data.failed.text : '',
      data: Array.isArray(data.failed?.data) ? data.failed.data.slice() : [],
    },
    currentEntry: {
      person: String(data.currentEntry?.person || ''),
      qtyFromLine: String(data.currentEntry?.qtyFromLine || '1'),
      codeFromLine: String(data.currentEntry?.codeFromLine || ''),
    },
  };
}

function saveAggregate(data: AppState): void {
  try {
    setStorage(KEY, JSON.stringify(data));
  } catch (e) {
    log('error', `Failed to save ${KEY} to Storage`, e);
  }
}

export function init(): AppState {
  migrateLocalStorageToGM();
  let raw: unknown = null;
  try {
    const rawStr = getStorage(KEY);
    raw = rawStr ? JSON.parse(rawStr) : null;
  } catch (e) {
    log('warn', `Failed to parse aggregate state ${KEY}`, e);
    raw = null;
  }
  const st = migrate(raw);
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
  st.queue = { products: Array.isArray(products) ? products.slice() : [] };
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
  removeStorage(KEY);
  removeStorage('nv_log_level');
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
