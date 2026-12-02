import {
  getClearSelectionButton,
  getQtyIncrementButton,
  getQtyInput,
  getSearchInput,
  getSelectedProductCard,
} from './selectors.js';
import { delay, log, randomDelay } from './utils.js';

export interface WaitConditionOptions {
  timeoutMs: number;
  intervalMs?: number;
  shouldAbort?: () => boolean;
  delayFn?: (ms: number) => Promise<void>;
}

export interface TimingOptions {
  delayFn?: (ms: number) => Promise<void>;
  randomDelayFn?: (minMs: number, maxMs: number) => Promise<void>;
}

/**
 * Synchronizes React controlled `<input>` state reliably by focusing, invoking
 * the native HTMLInputElement value setter, resetting React's internal `_valueTracker`,
 * and dispatching bubbling `input` and `change` events.
 */
export function setReactInputValue(input: HTMLInputElement, value: string): void {
  input.focus();
  const nativeSetter = Object.getOwnPropertyDescriptor(
    window.HTMLInputElement.prototype,
    'value'
  )?.set;
  nativeSetter?.call(input, value);

  const tracked = input as ReactTrackedInput;
  if (tracked._valueTracker) {
    tracked._valueTracker.setValue(value === '' ? '__nv_reset__' : '');
  }

  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

export async function waitForCondition<T>(
  predicate: () => T | null | false | undefined,
  { timeoutMs, intervalMs = 200, shouldAbort, delayFn = delay }: WaitConditionOptions
): Promise<T | null> {
  const deadline = Date.now() + Math.max(0, timeoutMs);
  while (true) {
    if (shouldAbort?.()) return null;

    const result = predicate();
    if (result) return result;

    const remaining = deadline - Date.now();
    if (remaining <= 0) return null;

    await delayFn(Math.min(intervalMs, remaining));
  }
}

export async function clearSelectedProduct(
  root: HTMLElement,
  opts: { timeoutMs?: number; shouldAbort?: () => boolean; delayFn?: (ms: number) => Promise<void> } = {}
): Promise<boolean> {
  if (!getSelectedProductCard(root) && getSearchInput(root)) {
    return true;
  }

  const clearBtn = getClearSelectionButton(root);
  if (!clearBtn) return false;

  clearBtn.click();
  const cleared = await waitForCondition(
    () => !getSelectedProductCard(root) && Boolean(getSearchInput(root)),
    {
      timeoutMs: opts.timeoutMs ?? 4000,
      intervalMs: 150,
      shouldAbort: opts.shouldAbort,
      delayFn: opts.delayFn,
    }
  );
  return Boolean(cleared);
}

export async function clearSearchInput(
  root: HTMLElement,
  delayFn: (ms: number) => Promise<void> = delay
): Promise<void> {
  const input = getSearchInput(root);
  if (!input) return;

  if (input.value !== '') {
    setReactInputValue(input, '');
  }
  input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }));
  input.blur();
  await delayFn(200);

  if (input.value !== '') {
    setReactInputValue(input, '');
    input.blur();
    await delayFn(150);
  }
}

function readQtyValue(qtyInput: HTMLInputElement | null, fallback = 1): number {
  const parsed = parseInt(qtyInput?.value || '', 10);
  return Number.isFinite(parsed) && parsed >= 1 ? parsed : fallback;
}

export async function adjustQuantity(
  root: HTMLElement,
  targetQty: number,
  shouldAbort?: () => boolean,
  timing: TimingOptions = {}
): Promise<number> {
  const randDelay = timing.randomDelayFn ?? randomDelay;
  const desired = Math.max(1, Math.min(999, Math.floor(targetQty) || 1));
  const qtyInput = getQtyInput(root);
  if (desired <= 1) {
    return readQtyValue(qtyInput, 1);
  }

  const plusBtn = getQtyIncrementButton(root);
  if (plusBtn && !plusBtn.disabled) {
    let steps = 0;
    const maxSteps = desired + 2;
    while (readQtyValue(qtyInput, 1) < desired && !plusBtn.disabled && steps < maxSteps) {
      if (shouldAbort?.()) break;
      plusBtn.click();
      steps++;
      await randDelay(150, 250);
    }
    await randDelay(250, 450);
  }

  const afterClickQty = readQtyValue(qtyInput, 1);
  if (afterClickQty !== desired && qtyInput && !qtyInput.disabled && !shouldAbort?.()) {
    setReactInputValue(qtyInput, String(desired));
    qtyInput.blur();
    await randDelay(300, 500);
  }

  return readQtyValue(qtyInput, desired);
}

let shortcutController: AbortController | null = null;

export function installUiObserver(onReinject: () => void): void {
  const target = document.body;
  if (!target) return;

  try { window.__nvUiObserverPaused = false; } catch (e) { log('debug', 'Error resetting observer pause flag', e); }
  try { window.__nvUiObserver?.disconnect(); } catch (e) { log('debug', 'Error disconnecting observer', e); }

  const mo = new MutationObserver(() => {
    if (window.__nvUiObserverPaused || window.__nvUiObserverTimer) return;
    window.__nvUiObserverTimer = window.setTimeout(() => {
      try { window.__nvUiObserverTimer = null; } catch (e) { log('debug', 'Error clearing observer timer', e); }
      if (!document.getElementById('nvDrawerRoot') || !document.getElementById('nvFloatingPill')) {
        log('debug', 'Drawer/Pill no encontrado tras render SPA, reinsertando...');
        try {
          window.__nvUiObserverPaused = true;
          onReinject();
        } finally {
          setTimeout(() => {
            try { window.__nvUiObserverPaused = false; } catch (e) { log('debug', 'Error unpausing observer', e); }
          }, 0);
        }
      }
    }, 250);
  });

  try {
    window.__nvUiObserver = mo;
    window.__nvUiObserverTarget = target;
    window.__nvUiObserverOpts = { childList: true, subtree: true };
  } catch (e) {
    log('debug', 'Error exposing observer to global', e);
  }
  mo.observe(target, { childList: true, subtree: true });
}

export function registerKeyboardShortcuts(onResetUi: () => void): AbortController {
  if (shortcutController) {
    shortcutController.abort();
  }
  shortcutController = new AbortController();
  document.addEventListener(
    'keydown',
    e => {
      if (e.altKey && e.code === 'KeyR') {
        e.preventDefault();
        onResetUi();
      }
    },
    { signal: shortcutController.signal }
  );
  return shortcutController;
}
