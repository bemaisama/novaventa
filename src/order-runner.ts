import {
  captureAgotadoProductData,
  captureFailedProductData,
  commitCapturedProduct,
  extractFromSelectedCard,
} from './capture.js';
import {
  adjustQuantity,
  clearSearchInput,
  clearSelectedProduct,
  waitForCondition,
} from './dom-actions.js';
import {
  StageTimeouts,
  submitSelectedAndAwaitOutcome,
  waitForTypeaheadResult,
} from './order-stages.js';
import {
  getAddProductButton,
  getOptionButton,
  getOrderBarRoot,
  getOrderBarState,
  getSelectedProductCard,
  getSelectedProductCl,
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
  startQueueTracking,
  updateQueueItemStatus,
} from './state.js';
import { hideCooldown, showFailedProductsDetails } from './ui.js';
import { delay, log, parseEntryLine, randomDelay, reportError } from './utils.js';

export interface OrderRunnerDeps {
  onUiSync?: () => void;
  delayFn?: (ms: number) => Promise<void>;
  randomDelayFn?: (minMs: number, maxMs: number) => Promise<void>;
  alertFn?: (message: string) => void;
  isOrderEntryPageFn?: () => boolean;
  getOrderBarRootFn?: () => HTMLElement | null;
  timeouts?: Partial<StageTimeouts>;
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
  const timeouts: StageTimeouts = {
    clearSelectedMs: deps.timeouts?.clearSelectedMs ?? 4000,
    searchMs: deps.timeouts?.searchMs ?? 10000,
    selectMs: deps.timeouts?.selectMs ?? 6000,
    resetMs: deps.timeouts?.resetMs ?? 8000,
    pollMs: deps.timeouts?.pollMs ?? 200,
    staleNoResultsGraceMs: deps.timeouts?.staleNoResultsGraceMs ?? 4500,
    postResetSettleMs: deps.timeouts?.postResetSettleMs ?? 400,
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

  const appendFailedLine = (rawLine: string): void => {
    const st = get()!;
    setFailed(`${st.failed.text || ''}${rawLine}\n`, st.failed.data);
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
    itemId: number | null,
    rawLine: string,
    message: string,
    status: 'error' | 'agotado',
    detail: string,
    sourceEl: Element | null,
    root: HTMLElement | null,
    agotadoFallback?: { base: Product; warning: WarningAgotadoInfo }
  ): Promise<void> => {
    appendFailedLine(rawLine);
    if (agotadoFallback) {
      captureAgotadoProductData(agotadoFallback.base, agotadoFallback.warning);
    } else {
      captureFailedProductData(sourceEl);
    }
    showFailedProductsDetails();
    if (itemId !== null) updateQueueItemStatus(itemId, status, detail);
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

  const resolveActiveItem = (): { rawLine: string; itemId: number | null } | null => {
    const st = get()!;
    if (st.queue.products.length === 0) return null;
    if (st.queue.items.length === 0) {
      startQueueTracking(st.queue.products, parseEntryLine);
    }
    const items = get()!.queue.items;
    const active = items.find(i => i.status === 'pending' || i.status === 'processing');
    return { rawLine: get()!.queue.products[0], itemId: active ? active.id : null };
  };

  const processNext = async (runId = activeRunId): Promise<void> => {
    if (!isRunActive(runId)) return;
    const active = resolveActiveItem();
    if (!active) {
      setFlags({ isAddingProducts: false });
      syncUi();
      alertFn('¡Todos los productos de la cola han sido procesados!');
      return;
    }

    const { rawLine, itemId } = active;
    const { code, quantity, person } = parseEntryLine(rawLine);
    if (!code) {
      if (itemId !== null) updateQueueItemStatus(itemId, 'error', 'Código inválido');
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
    setCurrentEntry({ person: person || '', qtyFromLine: String(quantity || '1'), codeFromLine: expectedCode });
    if (itemId !== null) {
      updateQueueItemStatus(itemId, 'processing');
      syncUi();
    }
    log('info', `Procesando código ${expectedCode} cantidad ${quantity} persona "${person}"`);

    // Stage 1: Ensure State 1
    if (getOrderBarState(root) === 'selected') {
      const cleared = await clearSelectedProduct(root, { timeoutMs: timeouts.clearSelectedMs, shouldAbort, delayFn });
      if (shouldAbort()) return;
      if (!cleared) {
        if (itemId !== null) updateQueueItemStatus(itemId, 'error', 'No se pudo limpiar selección');
        handleError('No se pudo limpiar el producto seleccionado anterior.');
        return;
      }
    }

    // Stage 2: Anti-domino search & wait
    const searchRes = await waitForTypeaheadResult(root, expectedCode, { timeouts, shouldAbort, delayFn });
    if (searchRes.kind === 'aborted' || shouldAbort()) return;
    if (searchRes.kind !== 'found') {
      const msgMap: Record<string, [string, string]> = {
        missing_input: [`Buscador no disponible para ${expectedCode}`, 'Sin buscador'],
        skipped: [`Producto saltado: ${expectedCode}`, 'Saltado'],
        no_results: [`Sin resultados para el código: ${expectedCode}`, 'Sin resultados'],
        timeout: [`Tiempo agotado esperando resultado para: ${expectedCode}`, 'Tiempo agotado'],
      };
      const [msg, detail] = msgMap[searchRes.kind] || [`Error buscando ${expectedCode}`, 'Error'];
      await failAndAdvance(runId, itemId, rawLine, msg, 'error', detail, null, root);
      return;
    }

    // Stage 3: Defensive State 2 out-of-stock check
    const matchedOption = searchRes.option;
    if (isTypeaheadOptionOutOfStock(matchedOption)) {
      await failAndAdvance(runId, itemId, rawLine, `Producto agotado: ${expectedCode}`, 'agotado', 'Agotado', matchedOption, root);
      return;
    }

    // Stage 4: Select option & adjust quantity
    const optionBtn = getOptionButton(matchedOption);
    if (!optionBtn || optionBtn.disabled) {
      await failAndAdvance(runId, itemId, rawLine, `Opción no seleccionable para ${expectedCode}`, 'error', 'No seleccionable', matchedOption, root);
      return;
    }
    optionBtn.click();

    const addReadyBtn = await waitForCondition<HTMLButtonElement>(
      () => {
        if (!getSelectedProductCard(root) || getSelectedProductCl(root) !== expectedCode) return null;
        const btn = getAddProductButton(root);
        return btn && !btn.disabled ? btn : null;
      },
      { timeoutMs: timeouts.selectMs, intervalMs: Math.min(150, timeouts.pollMs), shouldAbort, delayFn }
    );
    if (shouldAbort()) return;
    if (!addReadyBtn) {
      await failAndAdvance(runId, itemId, rawLine, `No se habilitó Agregar Producto para ${expectedCode}`, 'error', 'Botón deshabilitado', getSelectedProductCard(root) || matchedOption, root);
      return;
    }

    const quantityInt = Math.max(1, parseInt(quantity || '1', 10) || 1);
    const finalQty = quantityInt > 1 ? await adjustQuantity(root, quantityInt, shouldAbort, { delayFn, randomDelayFn }) : 1;
    if (shouldAbort()) return;

    // Stage 5: Verify exact CL, extract pending product (deferred commit), click Add, race warning-agotado vs State 1 reset
    const verifiedCl = getSelectedProductCl(root);
    const finalAddBtn = getAddProductButton(root);
    if (verifiedCl !== expectedCode || !finalAddBtn || finalAddBtn.disabled) {
      await failAndAdvance(runId, itemId, rawLine, `Verificación final fallida para ${expectedCode}`, 'error', 'CL no coincide', getSelectedProductCard(root), root);
      return;
    }

    const pendingProduct = extractFromSelectedCard(root, expectedCode, finalQty, person || '');
    const outcome = await submitSelectedAndAwaitOutcome(root, expectedCode, finalAddBtn, { timeouts, shouldAbort, delayFn });
    if (outcome.outcome === 'aborted' || shouldAbort()) return;

    if (outcome.outcome === 'agotado') {
      const pageTxt = outcome.warningInfo.page ? `Pág. ${outcome.warningInfo.page}` : 'Agotado';
      await failAndAdvance(runId, itemId, rawLine, `Producto agotado (${pageTxt}): ${expectedCode}`, 'agotado', pageTxt, null, root, { base: pendingProduct, warning: outcome.warningInfo });
      return;
    }

    if (outcome.resetTimedOut) {
      log('warn', `La barra no volvió automáticamente a Estado 1 tras agregar ${expectedCode}`);
    }
    commitCapturedProduct(pendingProduct);
    if (itemId !== null) updateQueueItemStatus(itemId, 'added', `x${finalQty}`);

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
      const lines = text.split('\n').map(s => s.trim()).filter(Boolean);
      setFlags({ isAddingProducts: true });
      startQueueTracking(lines, parseEntryLine);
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
