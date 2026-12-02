import { log } from './logger.js';

export const STATE_VERSION = 1;
export const STATE_KEY = 'nv_state';
export const DEFAULT_DRAWER_WIDTH = 370;

export const LEGACY_KEYS = [
  'isMinimized', 'isPinned', 'windowPosition', 'isAddingProducts',
  'products', 'capturedProducts', 'failedProducts', 'failedProductsData',
  'currentPerson', 'currentQtyFromLine', 'currentCodeFromLine', 'nv_log_level',
] as const;

type LegacyUIInput = Partial<UIState> & {
  isMinimized?: boolean;
  isPinned?: boolean;
  windowPosition?: unknown;
};

type LegacyQueueInput = {
  products?: unknown;
  items?: unknown;
  mode?: unknown;
};

function normalizeDrawerTab(tab: unknown): DrawerTab {
  return tab === 'captured' || tab === 'failed' || tab === 'logs' || tab === 'queue'
    ? tab
    : 'queue';
}

function normalizeDrawerWidth(width: unknown): number {
  return typeof width === 'number' && Number.isFinite(width) && width > 0
    ? Math.round(width)
    : DEFAULT_DRAWER_WIDTH;
}

function normalizeStatus(status: unknown): QueueItemStatus {
  if (
    status === 'pending' ||
    status === 'processing' ||
    status === 'added' ||
    status === 'agotado' ||
    status === 'error'
  ) {
    return status;
  }
  return 'pending';
}

function normalizeQueueItems(rawItems: unknown): QueueTrackItem[] {
  if (!Array.isArray(rawItems)) return [];
  const out: QueueTrackItem[] = [];
  rawItems.forEach((entry, idx) => {
    if (!entry || typeof entry !== 'object') return;
    const item = entry as Partial<QueueTrackItem>;
    const raw = String(item.raw || '').trim();
    const code = String(item.code || '').trim();
    if (!raw && !code) return;
    out.push({
      id: typeof item.id === 'number' && Number.isFinite(item.id) ? item.id : idx + 1,
      raw: raw || code,
      code,
      quantity: Math.max(1, Number(item.quantity) || 1),
      person: String(item.person || ''),
      status: normalizeStatus(item.status),
      detail: typeof item.detail === 'string' && item.detail ? item.detail : undefined,
    });
  });
  return out;
}

export function createDefaultUIState(): UIState {
  return {
    isCollapsed: false,
    drawerWidth: DEFAULT_DRAWER_WIDTH,
    activeTab: 'queue',
  };
}

export function createEmptyState(): AppState {
  return {
    version: STATE_VERSION,
    ui: createDefaultUIState(),
    flags: { isAddingProducts: false },
    queue: { products: [], items: [], mode: 'edit' },
    capturedProducts: [],
    failed: { text: '', data: [] },
    currentEntry: { person: '', qtyFromLine: '1', codeFromLine: '' },
  };
}

export function migrateLocalStorageToGM(): void {
  if (typeof GM_getValue === 'undefined' || typeof GM_setValue === 'undefined') return;
  try {
    if (!GM_getValue(STATE_KEY)) {
      let migrated = false;
      const localData = localStorage.getItem(STATE_KEY);
      if (localData) {
        GM_setValue(STATE_KEY, localData);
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

function readLegacyJSON<T>(getStorage: (k: string) => string | null, key: string, fallback: T): T {
  try {
    const v = getStorage(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch (e) {
    log('warn', `Parse error for legacy key ${key}`, e);
    return fallback;
  }
}

function readLegacyString(getStorage: (k: string) => string | null, key: string, fallback: string): string {
  try {
    const v = getStorage(key);
    return v == null ? fallback : String(v);
  } catch (e) {
    log('debug', `Read string fallback for legacy key ${key}`, e);
    return fallback;
  }
}

function readLegacyBool(getStorage: (k: string) => string | null, key: string, fallback: boolean): boolean {
  try {
    const v = getStorage(key);
    return v == null ? fallback : String(v) === 'true';
  } catch (e) {
    log('debug', `Read bool fallback for legacy key ${key}`, e);
    return fallback;
  }
}

export function legacyToState(getStorage: (k: string) => string | null): AppState {
  const productsStr = readLegacyString(getStorage, 'products', '');
  const products = productsStr.split('\n').map(s => s.trim()).filter(Boolean);
  return {
    version: STATE_VERSION,
    ui: {
      isCollapsed: readLegacyBool(getStorage, 'isMinimized', false),
      drawerWidth: DEFAULT_DRAWER_WIDTH,
      activeTab: 'queue',
    },
    flags: { isAddingProducts: readLegacyBool(getStorage, 'isAddingProducts', false) },
    queue: { products, items: [], mode: 'edit' },
    capturedProducts: readLegacyJSON<Product[]>(getStorage, 'capturedProducts', []) || [],
    failed: {
      text: readLegacyString(getStorage, 'failedProducts', ''),
      data: readLegacyJSON<Product[]>(getStorage, 'failedProductsData', []) || [],
    },
    currentEntry: {
      person: readLegacyString(getStorage, 'currentPerson', ''),
      qtyFromLine: readLegacyString(getStorage, 'currentQtyFromLine', '1'),
      codeFromLine: readLegacyString(getStorage, 'currentCodeFromLine', ''),
    },
  };
}

export function migrateState(raw: unknown, getStorage: (k: string) => string | null): AppState {
  if (!raw || typeof raw !== 'object') return legacyToState(getStorage);
  const data = raw as Partial<AppState> & { ui?: LegacyUIInput; queue?: LegacyQueueInput };
  const uiRaw = data.ui;
  const qRaw = data.queue;
  const products = Array.isArray(qRaw?.products) ? qRaw.products.map(String) : [];
  const items = normalizeQueueItems(qRaw?.items);
  const mode = qRaw?.mode === 'track' && items.length > 0 ? 'track' : 'edit';

  return {
    version: STATE_VERSION,
    ui: {
      isCollapsed: Boolean(uiRaw?.isCollapsed ?? uiRaw?.isMinimized ?? false),
      drawerWidth: normalizeDrawerWidth(uiRaw?.drawerWidth),
      activeTab: normalizeDrawerTab(uiRaw?.activeTab),
    },
    flags: {
      isAddingProducts: Boolean(data.flags?.isAddingProducts),
    },
    queue: { products, items, mode },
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
