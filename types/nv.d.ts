declare module '*.css' {
  const content: string;
  export default content;
}

declare global {
  type OrderBarState = 'empty' | 'typeahead' | 'selected' | 'unknown';

  interface ReactTrackedInput extends HTMLInputElement {
    _valueTracker?: {
      getValue?: () => string;
      setValue: (value: string) => void;
    };
  }

  interface NormalizedImageUrls {
    primaryUrl: string;
    fallbackUrl: string;
  }

  interface Product {
    code: string;
    name?: string;
    price?: string;
    catalogPrice?: string;
    brand?: string;
    category?: string;
    variant?: string;
    offerType?: string;
    quantity: number;
    image?: string;
    person?: string;
  }

  type DrawerTab = 'queue' | 'captured' | 'failed' | 'logs';
  type LogLevel = 'error' | 'warn' | 'info' | 'debug';
  type QueueItemStatus = 'pending' | 'processing' | 'added' | 'agotado' | 'error';

  interface LogEntry {
    ts: string;
    level: LogLevel;
    message: string;
  }

  interface QueueTrackItem {
    id: number;
    raw: string;
    code: string;
    quantity: number;
    person: string;
    status: QueueItemStatus;
    detail?: string;
  }

  interface WarningAgotadoInfo {
    el: HTMLElement;
    cl: string;
    name: string;
    page: string;
  }

  interface UIState {
    isCollapsed: boolean;
    drawerWidth: number;
    activeTab: DrawerTab;
  }

  interface AppState {
    version: number;
    ui: UIState;
    flags: { isAddingProducts: boolean };
    queue: {
      products: string[];
      items: QueueTrackItem[];
      mode: 'edit' | 'track';
    };
    capturedProducts: Product[];
    failed: { text: string; data: Product[] };
    currentEntry: { person: string; qtyFromLine: string; codeFromLine: string };
  }

  interface Window {
    __nvUiObserverPaused?: boolean;
    __nvUiObserverTimer?: number | null;
    __nvUiObserver?: MutationObserver;
    __nvUiObserverTarget?: HTMLElement;
    __nvUiObserverOpts?: MutationObserverInit;
    __nvCooldownTimer?: number | null;
  }

  interface AppCallbacks {
    onStartAdding: (text: string) => void;
    onStopAdding?: () => void;
    onClearFailed: () => void;
    onClearCaptured: () => void;
    onInit?: () => void;
  }
}
export {};