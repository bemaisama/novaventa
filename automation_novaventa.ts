import './content.css';
import { captureFailedProductData, captureProductData, captureVisibleFromGrid } from './src/capture.js';
import {
  adjustQuantity,
  clearSearchInput,
  clearSelectedProduct,
  installUiObserver,
  registerKeyboardShortcuts,
  setReactInputValue,
  waitForCondition,
} from './src/dom-actions.js';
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
} from './src/selectors.js';
import {
  get,
  init as initState,
  setCaptured,
  setCurrentEntry,
  setFailed,
  setFlags,
  setQueue,
  setUI,
} from './src/state.js';
import {
  hideCooldown,
  injectUI,
  setCooldown,
  showCapturedProducts,
  showFailedProductsDetails,
} from './src/ui.js';
import { log, parseEntryLine, randomDelay, reportError, waitForBody } from './src/utils.js';

const LOGP = '[NV TM]';
let activeRunId = 0;

type SearchWaitResult =
  | { kind: 'found'; option: HTMLLIElement }
  | { kind: 'no_results' };

function isRunActive(runId: number): boolean {
  return runId === activeRunId && Boolean(get()?.flags.isAddingProducts);
}

function recordFailedLine(rawLine: string, sourceEl: Element | null): void {
  const st = get()!;
  const failedText = `${st.failed.text || ''}${rawLine}\n`;
  setFailed(failedText, st.failed.data);
  captureFailedProductData(sourceEl);
  showFailedProductsDetails();
}

function advanceQueue(): void {
  const st = get()!;
  const nextQueue = st.queue.products.slice();
  nextQueue.shift();
  setQueue(nextQueue);
  injectUI(appCallbacks);
}

async function failAndAdvance(
  runId: number,
  rawLine: string,
  message: string,
  sourceEl: Element | null,
  root: HTMLElement | null
): Promise<void> {
  recordFailedLine(rawLine, sourceEl);
  reportError(message, { ui: true, level: 'warn', timeoutMs: 4500 });
  if (root) {
    await clearSelectedProduct(root, { timeoutMs: 2500, shouldAbort: () => !isRunActive(runId) });
    await clearSearchInput(root);
  }
  if (!isRunActive(runId)) return;
  advanceQueue();
  await randomDelay(500, 900);
  await processNextProduct(runId);
}

async function processNextProduct(runId = activeRunId): Promise<void> {
  if (!isRunActive(runId)) return;

  const st = get()!;
  const products = st.queue.products;
  if (products.length === 0) {
    setFlags({ isAddingProducts: false });
    injectUI(appCallbacks);
    alert('¡Todos los productos de la cola han sido procesados!');
    return;
  }

  const rawLine = products[0];
  const { code, quantity, person } = parseEntryLine(rawLine);
  if (!code) {
    handleError('Código de producto inválido en la cola.');
    return;
  }

  if (!isOrderEntryPage()) {
    handleError('Abre https://oficinavirtual.novaventa.com/realizar-pedido para ejecutar la automatización.');
    return;
  }

  const root = getOrderBarRoot();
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

  // Stage 1: Ensure empty State 1 before typing next product code
  if (getOrderBarState(root) === 'selected') {
    const cleared = await clearSelectedProduct(root, { timeoutMs: 4000, shouldAbort });
    if (shouldAbort()) return;
    if (!cleared) {
      handleError('No se pudo limpiar el producto seleccionado anterior.');
      return;
    }
  }

  // Stage 2: Clear residual input/dropdown, type code without clicking submit, wait for exact CL
  await clearSearchInput(root);
  await waitForCondition(
    () => !hasNoResults(root) && getTypeaheadOptions(root).length === 0,
    { timeoutMs: 1200, intervalMs: 100, shouldAbort }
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
    setCooldown(`Buscando código ${expectedCode}...`, 10000, () => {
      skipped = true;
    });
    searchResult = await waitForCondition<SearchWaitResult>(
      () => {
        if (hasNoResults(root)) return { kind: 'no_results' };
        const matched = findTypeaheadOptionByCode(root, expectedCode);
        return matched ? { kind: 'found', option: matched } : null;
      },
      {
        timeoutMs: 10000,
        intervalMs: 250,
        shouldAbort: () => skipped || shouldAbort(),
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

  // Stage 3: Defensive out-of-stock check while State 2 option metadata is visible
  const matchedOption = searchResult.option;
  if (isTypeaheadOptionOutOfStock(matchedOption)) {
    await failAndAdvance(runId, rawLine, `Producto agotado: ${expectedCode}`, matchedOption, root);
    return;
  }

  // Stage 4: Click exact CL option, wait for State 3 + enabled Add button, adjust quantity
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
    { timeoutMs: 6000, intervalMs: 150, shouldAbort }
  );
  if (shouldAbort()) return;

  if (!addReadyBtn) {
    const fallbackEl = getSelectedProductCard(root) || matchedOption;
    await failAndAdvance(runId, rawLine, `No se habilitó Agregar Producto para ${expectedCode}`, fallbackEl, root);
    return;
  }

  const quantityInt = Math.max(1, parseInt(quantity || '1', 10) || 1);
  const finalQty = quantityInt > 1 ? await adjustQuantity(root, quantityInt, shouldAbort) : 1;
  if (shouldAbort()) return;

  // Stage 5: Final CL & button guard, capture metadata, click Add, wait for State 1 reset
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
    { timeoutMs: 8000, intervalMs: 200, shouldAbort }
  );
  if (shouldAbort()) return;
  if (!resetDone) {
    log('warn', `La barra no volvió automáticamente a Estado 1 tras agregar ${expectedCode}`);
  }

  await randomDelay(1800, 3000);
  if (shouldAbort()) return;

  log('info', `Producto ${expectedCode} (x${finalQty}) agregado correctamente.`);
  advanceQueue();
  await processNextProduct(runId);
}

function handleError(errorMessage: string): void {
  activeRunId++;
  hideCooldown();
  reportError(errorMessage, { ui: true, level: 'error' });
  console.error(LOGP, errorMessage);
  setFlags({ isAddingProducts: false });
  injectUI(appCallbacks);
  alert(errorMessage);
}

const appCallbacks: AppCallbacks = {
  onStartAdding: (text: string) => {
    activeRunId++;
    const runId = activeRunId;
    setFlags({ isAddingProducts: true });
    setQueue(text.split('\n').map((s: string) => s.trim()).filter(Boolean));
    injectUI(appCallbacks);
    processNextProduct(runId).catch(e => log('error', 'Error iniciando proceso maestro', e));
  },
  onStopAdding: () => {
    activeRunId++;
    hideCooldown();
    setFlags({ isAddingProducts: false });
    injectUI(appCallbacks);
    alert('Automatización detenida por el usuario.');
  },
  onClearFailed: () => {
    setFailed('', []);
    showFailedProductsDetails();
  },
  onClearCaptured: () => {
    setCaptured([]);
    showCapturedProducts();
  },
  onInit: () => {
    showCapturedProducts();
    showFailedProductsDetails();
  },
  onCaptureVisible: captureVisibleFromGrid,
};

// ========= Arranque =========
(async () => {
  try {
    initState();
    await waitForBody();
    log('info', 'Arrancando en', location.href);
    injectUI(appCallbacks);

    // Segundo intento por si Next.js hidrata/reemplaza nodos iniciales
    setTimeout(() => injectUI(appCallbacks), 1200);

    // Reanudación automática en /realizar-pedido usando el flujo de estados
    setTimeout(() => {
      if (get()?.flags.isAddingProducts && isOrderEntryPage()) {
        activeRunId++;
        processNextProduct(activeRunId).catch(e => log('error', 'Error en reanudación asíncrona', e));
      }
    }, 1500);

    installUiObserver(() => injectUI(appCallbacks));
    registerKeyboardShortcuts(captureVisibleFromGrid, () => {
      document.getElementById('productsInputContainer')?.remove();
      document.getElementById('minimizedBar')?.remove();
      setUI({ isMinimized: false, windowPosition: null, isPinned: false });
      injectUI(appCallbacks);
      alert('UI reiniciada (Alt+R).');
    });
  } catch (e) {
    console.error(LOGP, 'Fallo de arranque:', e);
    try { injectUI(appCallbacks); } catch (err) { log('error', 'Fallo crítico al inyectar UI en fallback', err); }
  }
})();
