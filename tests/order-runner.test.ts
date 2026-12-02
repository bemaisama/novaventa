// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createOrderRunner } from '../src/order-runner.js';
import { getOrderBarRoot, getQtyDecrementButton, getQtyIncrementButton, getQtyInput, getSearchInput } from '../src/selectors.js';
import { get, hardReset, init as initState } from '../src/state.js';

interface HarnessOptions {
  outOfStockCodes?: string[];
  initialSelectedCode?: string;
}

const CATALOG: Record<string, { name: string; price: string; img: string }> = {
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
};

function mountReactiveOrderPage(opts: HarnessOptions = {}) {
  const oos = new Set(opts.outOfStockCodes || []);
  const addedLog: Array<{ code: string; qty: number }> = [];

  document.body.innerHTML = `<div class="producto-pedido-container-pagina_producto-pedido-container-pagina__Xm7E8"></div>`;
  const root = getOrderBarRoot(document)!;

  function renderEmptyOrTypeahead(query = '') {
    let dropdownHtml = '';
    if (query) {
      const exact = CATALOG[query];
      if (exact) {
        const badgeCls = oos.has(query)
          ? 'etiqueta-agotado_agotado__roG2B'
          : 'etiqueta-agotado_agotado__roG2B etiqueta-agotado_agotado__hide__4h__w';
        const badgeText = oos.has(query) ? 'Agotado' : '';
        dropdownHtml = `<ul class="buscador-typeahead_typeahead__f9VFO"><li class="buscador-option_option__XgR1i" role="option"><button data-testid="btn-buscador-option" type="button"><div class="buscador-option_option__content_container__sdzD_"><img src="${exact.img}"><div class="buscador-option_option__content_item__xsJJQ"><div class="buscador-option_option__content_item__nombre__3m9Yh"><span><span>${exact.name}</span></span></div><div class="${badgeCls}">${badgeText}</div><div class="buscador-option_option__content_item__cl__DzkFU"><strong>CL: ${query}</strong></div><div class="buscador-option_option__content_item__precio__YNXof"><strong>${exact.price}</strong></div></div></div></button></li></ul>`;
      } else {
        // Return a partial/stale option when searching '4665' to verify exact-CL guard
        if (query === '4665') {
          dropdownHtml = `<ul class="buscador-typeahead_typeahead__f9VFO"><li class="buscador-option_option__XgR1i" role="option"><button data-testid="btn-buscador-option" type="button"><div class="buscador-option_option__content_item__cl__DzkFU"><strong>CL: 46654</strong></div></button></li></ul>`;
        } else {
          dropdownHtml = `<ul class="buscador-typeahead_typeahead__f9VFO"><li class="buscador-input_no-results-found__xlGK2"><span>No encontramos resultados</span></li></ul>`;
        }
      }
    }

    root.innerHTML = `<div class="producto-pedido-container-pagina_container-buscador__boXak"><div class="buscador_container__vu_CC"><form class="buscador-input_form__lYH9X"><input data-testid="buscador-input" type="text" value="${query}">${dropdownHtml}</form></div></div><div class="producto-pedido-container-pagina_container-cantidad-selector__8nmDL"><div class="cantidad-selector_cantidad-selector__FqYvS"><div class="numeric-up-down_numeric-up-down__KtxNy"><button data-testid="numeric-up-down__up" disabled><i class="fa-solid fa-minus"></i></button><input data-testid="numeric-up-down-input" type="number" value="1" disabled><button data-testid="numeric-up-down__down" disabled><i class="fa-solid fa-plus"></i></button></div><button class="cantidad-selector_agregar-producto__Pkx98" disabled>Agregar Producto</button></div></div>`;

    const input = getSearchInput(root)!;
    input.addEventListener('input', () => {
      renderEmptyOrTypeahead(input.value.trim());
    });

    const optBtn = root.querySelector<HTMLButtonElement>('button[data-testid="btn-buscador-option"]');
    if (optBtn) {
      optBtn.addEventListener('click', () => {
        const clText = root.querySelector('[class*="content_item__cl"]')?.textContent || '';
        const cl = clText.replace(/CL:\s*/i, '').trim();
        renderSelected(cl);
      });
    }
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
      addedLog.push({ code, qty: parseInt(qtyInput.value, 10) || 1 });
      renderEmptyOrTypeahead('');
    });
  }

  if (opts.initialSelectedCode) {
    renderSelected(opts.initialSelectedCode);
  } else {
    renderEmptyOrTypeahead('');
  }

  return { root, addedLog };
}

const instantDelay = async () => Promise.resolve();

describe('order-runner 5-stage /realizar-pedido state machine', () => {
  beforeEach(() => {
    localStorage.clear();
    initState();
    hardReset();
    document.body.innerHTML = '';
  });

  it('executes happy path multi-qty flow, captures final qty, adds product, and resets to State 1', async () => {
    const { addedLog } = mountReactiveOrderPage();
    const alerts: string[] = [];
    const runner = createOrderRunner({
      delayFn: instantDelay,
      randomDelayFn: instantDelay,
      alertFn: m => alerts.push(m),
      isOrderEntryPageFn: () => true,
      timeouts: { clearSelectedMs: 200, searchMs: 200, selectMs: 200, resetMs: 200, pollMs: 5 },
    });

    runner.start('46654-3 Ana\n53408 Juan');
    await vi.waitFor(() => expect(get()?.flags.isAddingProducts).toBe(false));

    expect(addedLog).toEqual([
      { code: '46654', qty: 3 },
      { code: '53408', qty: 1 },
    ]);
    const captured = get()!.capturedProducts;
    expect(captured).toHaveLength(2);
    expect(captured[0]).toMatchObject({
      code: '46654',
      quantity: 3,
      person: 'Ana',
      price: '$42.500',
      image: 'https://storage.googleapis.com/cdn-novaventa/tienda_virtual/2026/images/c18/300/46654.webp',
    });
    expect(alerts).toContain('¡Todos los productos de la cola han sido procesados!');
  });

  it('handles State 3 pre-clear, no-results fast-fail, defensive out-of-stock capture, and exact-CL guard', async () => {
    const { addedLog } = mountReactiveOrderPage({
      initialSelectedCode: '53408',
      outOfStockCodes: ['53408'],
    });
    const alerts: string[] = [];
    const runner = createOrderRunner({
      delayFn: instantDelay,
      randomDelayFn: instantDelay,
      alertFn: m => alerts.push(m),
      isOrderEntryPageFn: () => true,
      timeouts: { clearSelectedMs: 200, searchMs: 80, selectMs: 200, resetMs: 200, pollMs: 5 },
    });

    // 4665 must NOT match CL 46654; 9999999 hits no-results; 53408 captures OOS metadata from State 2; 46654 succeeds
    runner.start('4665 TestPartial\n9999999 Missing\n53408 Maria\n46654 Pedro');
    await vi.waitFor(() => expect(get()?.flags.isAddingProducts).toBe(false));

    expect(addedLog).toEqual([{ code: '46654', qty: 1 }]);
    const failed = get()!.failed;
    expect(failed.text).toContain('4665 TestPartial');
    expect(failed.text).toContain('9999999 Missing');
    expect(failed.text).toContain('53408 Maria');
    expect(failed.data.find(d => d.code === '53408')).toMatchObject({
      code: '53408',
      name: 'Sombra Individual Atenea Tono Naked Mind x 2.2g',
      price: '$21.000',
      person: 'Maria',
    });
  });

  it('aborts cleanly when off-route or stopped mid-flight', async () => {
    const { addedLog } = mountReactiveOrderPage();
    const alerts: string[] = [];
    const offRouteRunner = createOrderRunner({
      delayFn: instantDelay,
      randomDelayFn: instantDelay,
      alertFn: m => alerts.push(m),
      isOrderEntryPageFn: () => false,
    });
    offRouteRunner.start('46654 Ana');
    await vi.waitFor(() => expect(alerts.length).toBeGreaterThan(0));
    expect(alerts[0]).toContain('/realizar-pedido');
    expect(addedLog).toEqual([]);

    // Active stop mid-run guard
    const stopRunner = createOrderRunner({
      delayFn: () => new Promise(res => setTimeout(res, 30)),
      randomDelayFn: instantDelay,
      alertFn: m => alerts.push(m),
      isOrderEntryPageFn: () => true,
      timeouts: { searchMs: 500, pollMs: 20 },
    });
    stopRunner.start('46654 Ana');
    stopRunner.stop();
    await new Promise(res => setTimeout(res, 50));
    expect(get()?.flags.isAddingProducts).toBe(false);
    expect(addedLog).toEqual([]);
  });
});
