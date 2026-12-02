import { clearSearchInput, setReactInputValue, waitForCondition } from './dom-actions.js';
import {
  extractWarningAgotadoInfo,
  findTypeaheadOptionByCode,
  getNoResultsElement,
  getSearchInput,
  getSelectedProductCard,
  getTypeaheadOptions,
} from './selectors.js';
import { hideCooldown, setCooldown } from './ui.js';

export interface StageTimeouts {
  clearSelectedMs: number;
  searchMs: number;
  selectMs: number;
  resetMs: number;
  pollMs: number;
  staleNoResultsGraceMs: number;
  postResetSettleMs: number;
}

export type TypeaheadSearchResult =
  | { kind: 'found'; option: HTMLLIElement }
  | { kind: 'no_results' }
  | { kind: 'skipped' }
  | { kind: 'timeout' }
  | { kind: 'aborted' }
  | { kind: 'missing_input' };

export type SubmitOutcome =
  | { outcome: 'added'; resetTimedOut: boolean }
  | { outcome: 'agotado'; warningInfo: WarningAgotadoInfo }
  | { outcome: 'aborted' };

type PollMatch = { kind: 'found'; option: HTMLLIElement } | { kind: 'no_results' };

/**
 * Two-layer anti-domino typeahead search:
 * 1) Hard-clears and blurs `buscador-input` (with Escape) before typing.
 * 2) Snapshots any stale `no-results-found` node before typing; ignores that exact
 *    DOM node until `staleNoResultsGraceMs` elapses so a ~3s valid search never
 *    false-fails at t = 0ms.
 */
export async function waitForTypeaheadResult(
  root: HTMLElement,
  expectedCode: string,
  opts: {
    timeouts: StageTimeouts;
    shouldAbort: () => boolean;
    delayFn: (ms: number) => Promise<void>;
  }
): Promise<TypeaheadSearchResult> {
  const { timeouts, shouldAbort, delayFn } = opts;

  await clearSearchInput(root, delayFn);
  await waitForCondition(() => getTypeaheadOptions(root).length === 0, {
    timeoutMs: Math.min(800, timeouts.clearSelectedMs),
    intervalMs: Math.min(100, timeouts.pollMs),
    shouldAbort,
    delayFn,
  });
  if (shouldAbort()) return { kind: 'aborted' };

  const searchInput = getSearchInput(root);
  if (!searchInput) return { kind: 'missing_input' };

  const staleNoResultsEl = getNoResultsElement(root);
  setReactInputValue(searchInput, expectedCode);
  const searchStartedAt = Date.now();

  let skipped = false;
  let result: PollMatch | null = null;
  try {
    setCooldown(`Buscando código ${expectedCode}...`, timeouts.searchMs, () => {
      skipped = true;
    });
    result = await waitForCondition<PollMatch>(
      () => {
        const matched = findTypeaheadOptionByCode(root, expectedCode);
        if (matched) return { kind: 'found', option: matched };

        const currentNoResultsEl = getNoResultsElement(root);
        if (!currentNoResultsEl) return null;

        if (currentNoResultsEl !== staleNoResultsEl) {
          return { kind: 'no_results' };
        }
        if (Date.now() - searchStartedAt >= timeouts.staleNoResultsGraceMs) {
          return { kind: 'no_results' };
        }
        return null;
      },
      {
        timeoutMs: timeouts.searchMs,
        intervalMs: timeouts.pollMs,
        shouldAbort: () => skipped || shouldAbort(),
        delayFn,
      }
    );
  } finally {
    hideCooldown();
  }

  if (shouldAbort()) return { kind: 'aborted' };
  if (skipped) return { kind: 'skipped' };
  if (!result) return { kind: 'timeout' };
  return result;
}

/**
 * Clicks `Agregar Producto` and races a fresh `warning-agotado` banner (matching `expectedCode`)
 * against the bar resetting to State 1, including a post-reset settle check for late or
 * recycled `warning-agotado` nodes on consecutive out-of-stock attempts.
 */
export async function submitSelectedAndAwaitOutcome(
  root: HTMLElement,
  expectedCode: string,
  addBtn: HTMLButtonElement,
  opts: {
    timeouts: StageTimeouts;
    shouldAbort: () => boolean;
    delayFn: (ms: number) => Promise<void>;
  }
): Promise<SubmitOutcome> {
  const { timeouts, shouldAbort, delayFn } = opts;
  const priorWarning = extractWarningAgotadoInfo();
  const priorEl = priorWarning?.el ?? null;
  const priorCl = priorWarning?.cl ?? '';

  addBtn.click();

  type RaceMatch =
    | { kind: 'agotado'; warningInfo: WarningAgotadoInfo }
    | { kind: 'reset' };

  const race = await waitForCondition<RaceMatch>(
    () => {
      const info = extractWarningAgotadoInfo();
      if (info && info.cl === expectedCode && (info.el !== priorEl || priorCl !== expectedCode)) {
        return { kind: 'agotado', warningInfo: info };
      }
      if (!getSelectedProductCard(root) && Boolean(getSearchInput(root))) {
        return { kind: 'reset' };
      }
      return null;
    },
    {
      timeoutMs: timeouts.resetMs,
      intervalMs: timeouts.pollMs,
      shouldAbort,
      delayFn,
    }
  );

  if (shouldAbort()) return { outcome: 'aborted' };
  if (race?.kind === 'agotado') {
    return { outcome: 'agotado', warningInfo: race.warningInfo };
  }

  if (race?.kind === 'reset') {
    await delayFn(timeouts.postResetSettleMs);
    if (shouldAbort()) return { outcome: 'aborted' };
    const settled = extractWarningAgotadoInfo();
    if (settled && settled.cl === expectedCode) {
      return { outcome: 'agotado', warningInfo: settled };
    }
    return { outcome: 'added', resetTimedOut: false };
  }

  const fallbackWarning = extractWarningAgotadoInfo();
  if (fallbackWarning && fallbackWarning.cl === expectedCode) {
    return { outcome: 'agotado', warningInfo: fallbackWarning };
  }
  return { outcome: 'added', resetTimedOut: true };
}
