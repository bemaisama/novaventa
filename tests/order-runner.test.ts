// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createOrderRunner } from '../src/order-runner.js';
import {
  getOrderBarRoot,
  getQtyDecrementButton,
  getQtyIncrementButton,
  getQtyInput,
  getSearchInput,
} from '../src/selectors.js';
import { get, hardReset, init as initState } from '../src/state.js';

interface HarnessOptions {
  outOfStockStage2Codes?: string[];
  outOfStockStage5Codes?: string[];
  outOfStockStage5OnAttempt?: number;
  initialSelectedCode?: string;
  keepStaleNoResults?: boolean;
  keepStaleWarningAgotado?: boolean;
  delayedSearchMs?: number;
}

const CATALOG: Record<string, { name: string; price: string; img: string; page?: string }> = {
  '46654': {
    name: 'Base líquida dream blend Ruby Rose F02 x 30ml',
    price: '$42.500',
    img: 'https://oficinavirtual.novaventa.com/_next/image?url=https%3A%2F%2Fstorage.googleapis.com%2Fcdn-novaventa%2Ftienda_virtual%2F2026%2Fimages%2Fc18%2F300%2F46654.webp&w=128&q=75',
  },
  '53408': {
    name: 'Sombra Individual Atenea Tono Naked Mind x 2.2g',
    price: '$21.000',
    img: 'https://oficinavirtual.novaventa.com/_next/image?url=https%3A%2F%2Fstorage.googleapis.com%2Fcdn-novaventa%2Ftienda_virtual%2F2026%2Fimages%2Fc18%2F300%2F53408.webp&w=128&q=75',
  },
  '43451': {
    name: 'Crema Corporal Goicochea Semilla de Algodón x400ml',
    price: '$32.000',
    img: 'https://oficinavirtual.novaventa.com/_next/image?url=https%3A%2F%2Fstorage.googleapis.com%2Fcdn-novaventa%2Ftienda_virtual%2F2026%2Fimages%2Fc18%2F300%2F43451.webp&w=128&q=75',
    page: '8',
  },
};

function buildWarningAgotadoEl(code: string, name: string, page: string): HTMLElement {
  const wrap = document.createElement('div');
  wrap.className = 'warning-agotado_warning-agotado__cCVgd';
  wrap.innerHTML = `<div class="warning-agotado_warning-agotado__container-mensaje__14vmH"><div class="warning-agotado_warning-agotado__container-mensaje__badge__f46P2">AGOTADO</div><div class="warning-agotado_warning-agotado__container-mensaje__content__Mzp_A"><p class="warning-agotado_warning-agotado__container-mensaje__text__Mf_fk">El producto que intentas agregar no está disponible en este momento.</p></div></div><div class="warning-agotado_warning-agotado__producto__XIlqF"><span class="warning-agotado_warning-agotado__producto__marca__o5cYS">${name}</span><span class="warning-agotado_warning-agotado__producto__cl-container__1dsHu"><span class="warning-agotado_warning-agotado__producto__cl-container__cl__5b8DY">CL: ${code}</span><span class="warning-agotado_warning-agotado__producto__cl-container__pagina__2050U"> ${page}</span></span><p class="warning-agotado_warning-agotado__producto__descripcion__WCOtZ">${name}</p></div>`;
  return wrap;
}

function mountReactiveOrderPage(opts: HarnessOptions = {}) {
  const oos2 = new Set(opts.outOfStockStage2Codes || []);
  const oos5 = new Set(opts.outOfStockStage5Codes || []);
  const addedLog: Array<{ code: string; qty: number }> = [];
  let addClickAttempt = 0;

  document.body.innerHTML = `<div id="appHost"><div class="producto-pedido-container-pagina_producto-pedido-container-pagina__Xm7E8"></div><div id="warningsSlot"></div></div>`;
  const root = getOrderBarRoot(document)!;
  const warningsSlot = document.getElementById('warningsSlot')!;

  function renderDropdownInto(ul: HTMLUListElement, query: string) {
    if (!query) {
      if (!opts.keepStaleNoResults) ul.innerHTML = '';
      return;
    }
    const exact = CATALOG[query];
    if (exact) {
      const badgeCls = oos2.has(query)
        ? 'etiqueta-agotado_agotado__roG2B'
        : 'etiqueta-agotado_agotado__roG2B etiqueta-agotado_agotado__hide__4h__w';
      ul.innerHTML = `<li class="buscador-option_option__XgR1i" role="option"><button data-testid="btn-buscador-option" type="button"><div class="buscador-option_option__content_container__sdzD_"><img src="${exact.img}"><div class="buscador-option_option__content_item__xsJJQ"><div class="buscador-option_option__content_item__nombre__3m9Yh"><span><span>${exact.name}</span></span></div><div class="${badgeCls}">${oos2.has(query) ? 'Agotado' : ''}</div><div class="buscador-option_option__content_item__cl__DzkFU"><strong>CL: ${query}</strong></div><div class="buscador-option_option__content_item__precio__YNXof"><strong>${exact.price}</strong></div></div></div></button></li>`;
      const optBtn = ul.querySelector<HTMLButtonElement>('button[data-testid="btn-buscador-option"]')!;
      optBtn.addEventListener('click', () => renderSelected(query));
    } else if (query === '4665') {
      ul.innerHTML = `<li class="buscador-option_option__XgR1i" role="option"><button data-testid="btn-buscador-option" type="button"><div class="buscador-option_option__content_item__cl__DzkFU"><strong>CL: 46654</strong></div></button></li>`;
    } else {
      ul.innerHTML = `<li class="buscador-input_no-results-found__xlGK2"><span>No encontramos resultados</span></li>`;
    }
  }

  function renderEmptyOrTypeahead(query = '') {
    root.innerHTML = `<div class="producto-pedido-container-pagina_container-buscador__boXak"><div class="buscador_container__vu_CC"><form class="buscador-input_form__lYH9X"><input data-testid="buscador-input" type="text" value="${query}"><ul class="buscador-typeahead_typeahead__f9VFO"></ul></form></div></div><div class="producto-pedido-container-pagina_container-cantidad-selector__8nmDL"><div class="cantidad-selector_cantidad-selector__FqYvS"><div class="numeric-up-down_numeric-up-down__KtxNy"><button data-testid="numeric-up-down__up" disabled><i class="fa-solid fa-minus"></i></button><input data-testid="numeric-up-down-input" type="number" value="1" disabled><button data-testid="numeric-up-down__down" disabled><i class="fa-solid fa-plus"></i></button></div><button class="cantidad-selector_agregar-producto__Pkx98" disabled>Agregar Producto</button></div></div>`;

    const input = getSearchInput(root)!;
    const ul = root.querySelector<HTMLUListElement>('ul.buscador-typeahead_typeahead__f9VFO')!;
    renderDropdownInto(ul, query);

    input.addEventListener('input', () => {
      const val = input.value.trim();
      if (!val) {
        if (!opts.keepStaleNoResults) ul.innerHTML = '';
        return;
      }
      if (opts.delayedSearchMs && opts.delayedSearchMs > 0) {
        setTimeout(() => renderDropdownInto(ul, val), opts.delayedSearchMs);
      } else {
        renderDropdownInto(ul, val);
      }
    });
  }

  function renderSelected(code: string) {
    const item = CATALOG[code] || { name: code, price: '$0', img: '' };
    root.innerHTML = `<div class="producto-pedido-container-pagina_container-buscador__boXak"><div class="buscador_container__vu_CC"><form class="buscador-input_form__lYH9X"><div class="producto-seleccionado_selection-container__7C8QG"><img src="${item.img}"><div class="producto-seleccionado_selection-container__item__container__F_rmQ"><div class="producto-seleccionado_selection-container__item__nombre__8A9ck"><strong>${item.name}</strong></div><div class="producto-seleccionado_selection-container__item__data__mEOTt"><div class="producto-seleccionado_selection-container__item__data__cl__vzcEV"><strong>CL: ${code}</strong></div><div class="producto-seleccionado_selection-container__item__data__precio__jJJe_"><strong>${item.price}</strong></div></div><button class="producto-seleccionado_selection-container__item__img-eliminar__bMHuF"><i class="fa-light fa-trash-can"></i></button></div></div></form></div></div><div class="producto-pedido-container-pagina_container-cantidad-selector__8nmDL"><div class="cantidad-selector_cantidad-selector__FqYvS"><div class="numeric-up-down_numeric-up-down__KtxNy"><button data-testid="numeric-up-down__up"><i class="fa-solid fa-minus"></i></button><input data-testid="numeric-up-down-input" type="number" value="1"><button data-testid="numeric-up-down__down"><i class="fa-solid fa-plus"></i></button></div><button class="cantidad-selector_agregar-producto__Pkx98"><span><i class="fa-solid fa-plus"></i><span> Agregar Producto</span></span></button></div></div>`;

    const qtyInput = getQtyInput(root)!;
    getQtyIncrementButton(root)!.addEventListener('click', () => {
      qtyInput.value = String((parseInt(qtyInput.value, 10) || 1) + 1);
    });
    getQtyDecrementButton(root)!.addEventListener('click', () => {
      qtyInput.value = String(Math.max(1, (parseInt(qtyInput.value, 10) || 1) - 1));
    });
    root.querySelector<HTMLButtonElement>('button[class*="img-eliminar"]')!.addEventListener('click', () => {
      renderEmptyOrTypeahead('');
    });
    root.querySelector<HTMLButtonElement>('button[class*="agregar-producto"]')!.addEventListener('click', () => {
      addClickAttempt++;
      const triggerAttemptOos = opts.outOfStockStage5OnAttempt === addClickAttempt;
      if (oos5.has(code) || triggerAttemptOos) {
        if (!opts.keepStaleWarningAgotado) warningsSlot.replaceChildren();
        warningsSlot.appendChild(buildWarningAgotadoEl(code, item.name, item.page || '8'));
        renderEmptyOrTypeahead('');
        return;
      }
      addedLog.push({ code, qty: parseInt(qtyInput.value, 10) || 1 });
      renderEmptyOrTypeahead('');
    });
  }

  if (opts.initialSelectedCode) renderSelected(opts.initialSelectedCode);
  else renderEmptyOrTypeahead('');

  return { root, warningsSlot, addedLog };
}

const instantDelay = async () => Promise.resolve();
const FAST_TIMEOUTS = {
  clearSelectedMs: 150,
  searchMs: 300,
  selectMs: 150,
  resetMs: 150,
  pollMs: 5,
  staleNoResultsGraceMs: 80,
  postResetSettleMs: 5,
};

describe('order-runner 5-stage /realizar-pedido state machine', () => {
  beforeEach(() => {
    localStorage.clear();
    initState();
    hardReset();
    document.body.innerHTML = '';
  });

  it('executes happy path multi-qty flow and updates traffic-light tracker', async () => {
    const { addedLog } = mountReactiveOrderPage();
    const alerts: string[] = [];
    const seenStatuses: QueueItemStatus[] = [];
    const runner = createOrderRunner({
      onUiSync: () => {
        const s = get()?.queue.items[0]?.status;
        if (s && seenStatuses[seenStatuses.length - 1] !== s) seenStatuses.push(s);
      },
      delayFn: instantDelay,
      randomDelayFn: instantDelay,
      alertFn: m => alerts.push(m),
      isOrderEntryPageFn: () => true,
      timeouts: FAST_TIMEOUTS,
    });

    runner.start('46654-3 Ana\n53408 Juan');
    await vi.waitFor(() => expect(get()?.flags.isAddingProducts).toBe(false));

    expect(addedLog).toEqual([{ code: '46654', qty: 3 }, { code: '53408', qty: 1 }]);
    expect(seenStatuses).toEqual(['pending', 'processing', 'added']);
    expect(get()!.capturedProducts).toHaveLength(2);
    expect(get()!.capturedProducts[0]).toMatchObject({ code: '46654', quantity: 3, person: 'Ana' });
    expect(get()!.queue.items.map(i => i.status)).toEqual(['added', 'added']);
    expect(alerts).toContain('¡Todos los productos de la cola han sido procesados!');
  });

  it('prevents cascading domino failures when stale no-results-found persists during delayed valid search', async () => {
    const { addedLog } = mountReactiveOrderPage({
      keepStaleNoResults: true,
      delayedSearchMs: 35,
    });
    const runner = createOrderRunner({
      delayFn: ms => new Promise(res => setTimeout(res, Math.min(ms, 10))),
      randomDelayFn: instantDelay,
      alertFn: vi.fn(),
      isOrderEntryPageFn: () => true,
      timeouts: { ...FAST_TIMEOUTS, searchMs: 600, pollMs: 10, staleNoResultsGraceMs: 90 },
    });

    runner.start('9999999 Missing\n46654 Ana\n53408 Juan');
    await vi.waitFor(() => expect(get()?.flags.isAddingProducts).toBe(false), { timeout: 2500 });

    expect(addedLog).toEqual([{ code: '46654', qty: 1 }, { code: '53408', qty: 1 }]);
    expect(get()!.queue.items.map(i => i.status)).toEqual(['error', 'added', 'added']);
  });

  it('handles consecutive genuine not-found codes cleanly after grace window', async () => {
    const { addedLog } = mountReactiveOrderPage({ keepStaleNoResults: true });
    const runner = createOrderRunner({
      delayFn: ms => new Promise(res => setTimeout(res, Math.min(ms, 5))),
      randomDelayFn: instantDelay,
      alertFn: vi.fn(),
      isOrderEntryPageFn: () => true,
      timeouts: { ...FAST_TIMEOUTS, searchMs: 300, pollMs: 5, staleNoResultsGraceMs: 30 },
    });

    runner.start('9999991 Foo\n9999992 Bar');
    await vi.waitFor(() => expect(get()?.flags.isAddingProducts).toBe(false), { timeout: 2000 });

    expect(addedLog).toEqual([]);
    expect(get()!.queue.items.map(i => i.status)).toEqual(['error', 'error']);
    expect(get()!.failed.data).toHaveLength(2);
  });

  it('handles Stage 5 warning-agotado (CL 43451) without committing to capturedProducts', async () => {
    const { addedLog } = mountReactiveOrderPage({ outOfStockStage5Codes: ['43451'] });
    const runner = createOrderRunner({
      delayFn: instantDelay,
      randomDelayFn: instantDelay,
      alertFn: vi.fn(),
      isOrderEntryPageFn: () => true,
      timeouts: FAST_TIMEOUTS,
    });

    runner.start('43451 Ana');
    await vi.waitFor(() => expect(get()?.flags.isAddingProducts).toBe(false));

    expect(addedLog).toEqual([]);
    expect(get()!.capturedProducts).toEqual([]);
    expect(get()!.failed.data[0]).toMatchObject({
      code: '43451',
      name: 'Crema Corporal Goicochea Semilla de Algodón x400ml',
      variant: 'Pág. 8',
      person: 'Ana',
    });
    expect(get()!.queue.items[0]).toMatchObject({ code: '43451', status: 'agotado', detail: 'Pág. 8' });
  });

  it('ignores stale leftover warning-agotado banner on subsequent valid product', async () => {
    const { addedLog } = mountReactiveOrderPage({
      outOfStockStage5Codes: ['43451'],
      keepStaleWarningAgotado: true,
    });
    const runner = createOrderRunner({
      delayFn: instantDelay,
      randomDelayFn: instantDelay,
      alertFn: vi.fn(),
      isOrderEntryPageFn: () => true,
      timeouts: FAST_TIMEOUTS,
    });

    runner.start('43451 Ana\n46654 Pedro');
    await vi.waitFor(() => expect(get()?.flags.isAddingProducts).toBe(false));

    expect(addedLog).toEqual([{ code: '46654', qty: 1 }]);
    expect(get()!.capturedProducts.map(p => p.code)).toEqual(['46654']);
    expect(get()!.queue.items.map(i => i.status)).toEqual(['agotado', 'added']);
  });

  it('tracks duplicate product codes independently by unique id', async () => {
    const { addedLog } = mountReactiveOrderPage({ outOfStockStage5OnAttempt: 2 });
    const runner = createOrderRunner({
      delayFn: instantDelay,
      randomDelayFn: instantDelay,
      alertFn: vi.fn(),
      isOrderEntryPageFn: () => true,
      timeouts: FAST_TIMEOUTS,
    });

    runner.start('46654-1 Ana\n46654-2 Juan');
    await vi.waitFor(() => expect(get()?.flags.isAddingProducts).toBe(false));

    expect(addedLog).toEqual([{ code: '46654', qty: 1 }]);
    expect(get()!.queue.items.map(i => ({ id: i.id, person: i.person, status: i.status }))).toEqual([
      { id: 1, person: 'Ana', status: 'added' },
      { id: 2, person: 'Juan', status: 'agotado' },
    ]);
  });

  it('enforces exact-CL guard rejecting partial substring match (4665 vs 46654)', async () => {
    const { addedLog } = mountReactiveOrderPage();
    const runner = createOrderRunner({
      delayFn: instantDelay,
      randomDelayFn: instantDelay,
      alertFn: vi.fn(),
      isOrderEntryPageFn: () => true,
      timeouts: { ...FAST_TIMEOUTS, searchMs: 60 },
    });

    runner.start('4665 Partial');
    await vi.waitFor(() => expect(get()?.flags.isAddingProducts).toBe(false));

    expect(addedLog).toEqual([]);
    expect(get()!.queue.items[0].status).toBe('error');
  });

  it('pre-clears lingering State 3 selection via trash button before searching next item', async () => {
    const { addedLog } = mountReactiveOrderPage({ initialSelectedCode: '53408' });
    const runner = createOrderRunner({
      delayFn: instantDelay,
      randomDelayFn: instantDelay,
      alertFn: vi.fn(),
      isOrderEntryPageFn: () => true,
      timeouts: FAST_TIMEOUTS,
    });

    runner.start('46654 Exact');
    await vi.waitFor(() => expect(get()?.flags.isAddingProducts).toBe(false));

    expect(addedLog).toEqual([{ code: '46654', qty: 1 }]);
    expect(get()!.queue.items[0].status).toBe('added');
  });

  it('stops cleanly with alert when off /realizar-pedido route', async () => {
    const { addedLog } = mountReactiveOrderPage();
    const alerts: string[] = [];
    const runner = createOrderRunner({
      delayFn: instantDelay,
      randomDelayFn: instantDelay,
      alertFn: m => alerts.push(m),
      isOrderEntryPageFn: () => false,
    });

    runner.start('46654 Ana');
    await vi.waitFor(() => expect(alerts.length).toBeGreaterThan(0));

    expect(alerts[0]).toContain('/realizar-pedido');
    expect(addedLog).toEqual([]);
  });

  it('cancels in-flight execution immediately on stop() via activeRunId guard', async () => {
    const { addedLog } = mountReactiveOrderPage();
    const runner = createOrderRunner({
      delayFn: () => new Promise(res => setTimeout(res, 25)),
      randomDelayFn: instantDelay,
      alertFn: vi.fn(),
      isOrderEntryPageFn: () => true,
      timeouts: { ...FAST_TIMEOUTS, searchMs: 500, pollMs: 15 },
    });

    runner.start('46654 Ana');
    runner.stop();
    await new Promise(res => setTimeout(res, 40));

    expect(get()?.flags.isAddingProducts).toBe(false);
    expect(addedLog).toEqual([]);
  });
});
