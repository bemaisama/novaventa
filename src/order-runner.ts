import { captureFailedProductData, captureProductData } from './capture.js';
import {
  adjustQuantity,
  clearSearchInput,
  clearSelectedProduct,
  setReactInputValue,
  waitForCondition,
} from './dom-actions.js';
import {
  findTypeaheadOptionByCode,
  getAddProductButton,
  getOptionButton,
  getOrderBarRoot,
  getOrderBarState,
  getSearchInput,
  getSelectedProductCard,
  getSelectedProductCl,
  getTypeaheadOptions,
  hasNoResults,
  isOrderEntryPage,
  isTypeaheadOptionOutOfStock,
  normalizeCode,
} from './selectors.js';
import {
  get,
  setCurrentEntry,
  setFailed,
  setFlags,
  setQueue,
} from './state.js';
import { hideCooldown, setCooldown, showFailedProductsDetails } from './ui.js';
import { delay, log, parseEntryLine, randomDelay, reportError } from './utils.js';

type SearchWaitResult =
  | { kind: 'found'; option: HTMLLIElement }
  | { kind: 'no_results' };

export interface OrderRunnerDeps {
  onUiSync?: () => void;
  delayFn?: (ms: number) => Promise<void>;
  randomDelayFn?: (minMs: number, maxMs: number) => Promise<void>;
  alertFn?: (message: string) => void;
  isOrderEntryPageFn?: () => boolean;
  getOrderBarRootFn?: () => HTMLElement | null;
  timeouts?: {
    clearSelectedMs?: number;
    searchMs?: number;
    selectMs?: number;
    resetMs?: number;
    pollMs?: number;
  };
}

export interface OrderRunner {
  start: (text: string) => void;
  stop: () => void;
  resumeIfNeeded: () => void;
  processNext: (runId?: number) => Promise<void>;
  getActiveRunId: () => number;
}

export function createOrderRunner(deps: OrderRunnerDeps = {}): OrderRunner {
  const delayFn = deps.delayFn ?? delay;
  const randomDelayFn = deps.randomDelayFn ?? randomDelay;
  const alertFn = deps.alertFn ?? (msg => alert(msg));
  const isOrderEntryPageFn = deps.isOrderEntryPageFn ?? (() => isOrderEntryPage());
  const getOrderBarRootFn = deps.getOrderBarRootFn ?? (() => getOrderBarRoot());
  const timeouts = {
    clearSelectedMs: deps.timeouts?.clearSelectedMs ?? 4000,
    searchMs: deps.timeouts?.searchMs ?? 10000,
    selectMs: deps.timeouts?.selectMs ?? 6000,
    resetMs: deps.timeouts?.resetMs ?? 8000,
    pollMs: deps.timeouts?.pollMs ?? 200,
  };

  let activeRunId = 0;

  const isRunActive = (runId: number): boolean =>
    runId === activeRunId && Boolean(get()?.flags.isAddingProducts);

  const syncUi = () => deps.onUiSync?.();

  const handleError = (errorMessage: string): void => {
    activeRunId++;
    hideCooldown();
    reportError(errorMessage, { ui: true, level: 'error' });
    setFlags({ isAddingProducts: false });
    syncUi();
    alertFn(errorMessage);
  };

  const recordFailedLine = (rawLine: string, sourceEl: Element | null): void => {
    const st = get()!;
    const failedText = `${st.failed.text || ''}${rawLine}\n`;
    setFailed(failedText, st.failed.data);
    captureFailedProductData(sourceEl);
    showFailedProductsDetails();
  };

  const advanceQueue = (): void => {
    const st = get()!;
    const nextQueue = st.queue.products.slice();
    nextQueue.shift();
    setQueue(nextQueue);
    syncUi();
  };

  const failAndAdvance = async (
    runId: number,
    rawLine: string,
    message: string,
    sourceEl: Element | null,
    root: HTMLElement | null
  ): Promise<void> => {
    recordFailedLine(rawLine, sourceEl);
    reportError(message, { ui: true, level: 'warn', timeoutMs: 4500 });
    if (root) {
      await clearSelectedProduct(root, {
        timeoutMs: timeouts.clearSelectedMs,
        shouldAbort: () => !isRunActive(runId),
        delayFn,
      });
      await clearSearchInput(root, delayFn);
    }
    if (!isRunActive(runId)) return;
    advanceQueue();
    await randomDelayFn(500, 900);
    await processNext(runId);
  };

  const processNext = async (runId = activeRunId): Promise<void> => {
    if (!isRunActive(runId)) return;

    const st = get()!;
    const products = st.queue.products;
    if (products.length === 0) {
      setFlags({ isAddingProducts: false });
      syncUi();
      alertFn('¡Todos los productos de la cola han sido procesados!');
      return;
    }

    const rawLine = products[0];
    const { code, quantity, person } = parseEntryLine(rawLine);
    if (!code) {
      handleError('Código de producto inválido en la cola.');
      return;
    }
    if (!isOrderEntryPageFn()) {
      handleError('Abre https://oficinavirtual.novaventa.com/realizar-pedido para ejecutar la automatización.');
      return;
    }
    const root = getOrderBarRootFn();
    if (!root) {
      handleError('No se encontró la barra de búsqueda de pedidos en /realizar-pedido.');
      return;
    }

    const shouldAbort = () => !isRunActive(runId);
    const expectedCode = normalizeCode(code);
    setCurrentEntry({
      person: person || '',
      qtyFromLine: String(quantity || '1'),
      codeFromLine: expectedCode,
    });
    log('info', `Procesando código ${expectedCode} cantidad ${quantity} persona "${person}"`);

    // Stage 1: Ensure empty State 1
    if (getOrderBarState(root) === 'selected') {
      const cleared = await clearSelectedProduct(root, {
        timeoutMs: timeouts.clearSelectedMs,
        shouldAbort,
        delayFn,
      });
      if (shouldAbort()) return;
      if (!cleared) {
        handleError('No se pudo limpiar el producto seleccionado anterior.');
        return;
      }
    }

    // Stage 2: Clear leftover input/results, type code, wait for exact CL match
    await clearSearchInput(root, delayFn);
    await waitForCondition(
      () => !hasNoResults(root) && getTypeaheadOptions(root).length === 0,
      { timeoutMs: 1200, intervalMs: Math.min(100, timeouts.pollMs), shouldAbort, delayFn }
    );
    if (shouldAbort()) return;

    const searchInput = getSearchInput(root);
    if (!searchInput) {
      await failAndAdvance(runId, rawLine, `Buscador no disponible para ${expectedCode}`, null, root);
      return;
    }
    setReactInputValue(searchInput, expectedCode);

    let skipped = false;
    let searchResult: SearchWaitResult | null = null;
    try {
      setCooldown(`Buscando código ${expectedCode}...`, timeouts.searchMs, () => {
        skipped = true;
      });
      searchResult = await waitForCondition<SearchWaitResult>(
        () => {
          if (hasNoResults(root)) return { kind: 'no_results' };
          const matched = findTypeaheadOptionByCode(root, expectedCode);
          return matched ? { kind: 'found', option: matched } : null;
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

    if (shouldAbort()) return;

    if (skipped || !searchResult || searchResult.kind === 'no_results') {
      const reason = skipped
        ? `Producto saltado: ${expectedCode}`
        : searchResult?.kind === 'no_results'
          ? `Sin resultados para el código: ${expectedCode}`
          : `Tiempo agotado esperando resultado para: ${expectedCode}`;
      await failAndAdvance(runId, rawLine, reason, null, root);
      return;
    }

    // Stage 3: Defensive out-of-stock check
    const matchedOption = searchResult.option;
    if (isTypeaheadOptionOutOfStock(matchedOption)) {
      await failAndAdvance(runId, rawLine, `Producto agotado: ${expectedCode}`, matchedOption, root);
      return;
    }

    // Stage 4: Select option, wait for State 3 + enabled Add button, adjust quantity
    const optionBtn = getOptionButton(matchedOption);
    if (!optionBtn || optionBtn.disabled) {
      await failAndAdvance(runId, rawLine, `Opción no seleccionable para ${expectedCode}`, matchedOption, root);
      return;
    }
    optionBtn.click();

    const addReadyBtn = await waitForCondition<HTMLButtonElement>(
      () => {
        if (!getSelectedProductCard(root)) return null;
        if (getSelectedProductCl(root) !== expectedCode) return null;
        const btn = getAddProductButton(root);
        return btn && !btn.disabled ? btn : null;
      },
      { timeoutMs: timeouts.selectMs, intervalMs: Math.min(150, timeouts.pollMs), shouldAbort, delayFn }
    );
    if (shouldAbort()) return;

    if (!addReadyBtn) {
      const fallbackEl = getSelectedProductCard(root) || matchedOption;
      await failAndAdvance(runId, rawLine, `No se habilitó Agregar Producto para ${expectedCode}`, fallbackEl, root);
      return;
    }

    const quantityInt = Math.max(1, parseInt(quantity || '1', 10) || 1);
    const finalQty =
      quantityInt > 1
        ? await adjustQuantity(root, quantityInt, shouldAbort, { delayFn, randomDelayFn })
        : 1;
    if (shouldAbort()) return;

    // Stage 5: Final exact-CL & enabled guard, capture metadata, click Add, wait for State 1 reset
    const verifiedCl = getSelectedProductCl(root);
    const finalAddBtn = getAddProductButton(root);
    if (verifiedCl !== expectedCode || !finalAddBtn || finalAddBtn.disabled) {
      await failAndAdvance(
        runId,
        rawLine,
        `Verificación final fallida para ${expectedCode} (CL activo: ${verifiedCl || 'ninguno'})`,
        getSelectedProductCard(root),
        root
      );
      return;
    }

    captureProductData(finalQty, root);
    finalAddBtn.click();

    const resetDone = await waitForCondition(
      () => !getSelectedProductCard(root) && Boolean(getSearchInput(root)),
      { timeoutMs: timeouts.resetMs, intervalMs: timeouts.pollMs, shouldAbort, delayFn }
    );
    if (shouldAbort()) return;
    if (!resetDone) {
      log('warn', `La barra no volvió automáticamente a Estado 1 tras agregar ${expectedCode}`);
    }

    await randomDelayFn(1800, 3000);
    if (shouldAbort()) return;

    log('info', `Producto ${expectedCode} (x${finalQty}) agregado correctamente.`);
    advanceQueue();
    await processNext(runId);
  };

  return {
    start: (text: string) => {
      activeRunId++;
      const runId = activeRunId;
      setFlags({ isAddingProducts: true });
      setQueue(text.split('\n').map(s => s.trim()).filter(Boolean));
      syncUi();
      processNext(runId).catch(e => log('error', 'Error iniciando proceso maestro', e));
    },
    stop: () => {
      activeRunId++;
      hideCooldown();
      setFlags({ isAddingProducts: false });
      syncUi();
      alertFn('Automatización detenida por el usuario.');
    },
    resumeIfNeeded: () => {
      if (get()?.flags.isAddingProducts && isOrderEntryPageFn()) {
        activeRunId++;
        processNext(activeRunId).catch(e => log('error', 'Error en reanudación asíncrona', e));
      }
    },
    processNext,
    getActiveRunId: () => activeRunId,
  };
}
