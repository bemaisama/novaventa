// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';
import {
  adjustQuantity,
  clearSelectedProduct,
  setReactInputValue,
  waitForCondition,
} from '../src/dom-actions.js';
import { getAddProductButton, getOrderBarRoot, getQtyDecrementButton, getQtyIncrementButton, getQtyInput, getSearchInput } from '../src/selectors.js';

const STATE_1_HTML = `<div class="producto-pedido-container-pagina_producto-pedido-container-pagina__Xm7E8"><div class="producto-pedido-container-pagina_container-buscador__boXak"><div class="buscador_container__vu_CC"><form class="buscador-input_form__lYH9X"><input data-testid="buscador-input" type="text" value=""></form></div></div></div>`;

const STATE_3_HTML = `<div class="producto-pedido-container-pagina_producto-pedido-container-pagina__Xm7E8"><div class="producto-pedido-container-pagina_container-buscador__boXak"><div class="buscador_container__vu_CC"><form class="buscador-input_form__lYH9X"><div class="producto-seleccionado_selection-container__7C8QG"><div class="producto-seleccionado_selection-container__item__container__F_rmQ"><div class="producto-seleccionado_selection-container__item__nombre__8A9ck"><strong>Producto Test</strong></div><div class="producto-seleccionado_selection-container__item__data__mEOTt"><div class="producto-seleccionado_selection-container__item__data__cl__vzcEV"><strong>CL: 46654</strong></div><div class="producto-seleccionado_selection-container__item__data__precio__jJJe_"><strong>$42.500</strong></div></div><button class="producto-seleccionado_selection-container__item__img-eliminar__bMHuF"><i class="fa-light fa-trash-can"></i></button></div></div></form></div></div><div class="producto-pedido-container-pagina_container-cantidad-selector__8nmDL"><div class="cantidad-selector_cantidad-selector__FqYvS"><div class="cantidad-selector_cantidad-selector__number-container__M9J3z"><span>Cantidad</span><div class="numeric-up-down_numeric-up-down__KtxNy"><button data-testid="numeric-up-down__up"><i class="fa-solid fa-minus"></i></button><input data-testid="numeric-up-down-input" type="number" min="1" max="999" value="1"><button data-testid="numeric-up-down__down"><i class="fa-solid fa-plus"></i></button></div></div><button class="cantidad-selector_agregar-producto__Pkx98"><span><i class="fa-solid fa-plus"></i><span> Agregar Producto</span></span></button></div></div></div>`;

const instantDelay = async () => Promise.resolve();

describe('dom-actions', () => {
  it('setReactInputValue focuses, sets value, resets _valueTracker, and dispatches bubbling events', () => {
    document.body.innerHTML = STATE_1_HTML;
    const input = getSearchInput(document)! as ReactTrackedInput;
    const trackerSet = vi.fn();
    input._valueTracker = { setValue: trackerSet };
    const focusSpy = vi.spyOn(input, 'focus');
    const events: string[] = [];
    input.addEventListener('input', () => events.push('input'));
    input.addEventListener('change', () => events.push('change'));

    setReactInputValue(input, '46654');
    expect(focusSpy).toHaveBeenCalledTimes(1);
    expect(input.value).toBe('46654');
    expect(trackerSet).toHaveBeenCalledWith('');
    expect(events).toEqual(['input', 'change']);

    setReactInputValue(input, '');
    expect(trackerSet).toHaveBeenCalledWith('__nv_reset__');
    expect(input.value).toBe('');
  });

  it('waitForCondition resolves truthy values, aborts immediately, and returns null on timeout', async () => {
    let ticks = 0;
    const found = await waitForCondition(() => (++ticks >= 3 ? 'ready' : null), {
      timeoutMs: 500,
      intervalMs: 10,
      delayFn: instantDelay,
    });
    expect(found).toBe('ready');
    expect(ticks).toBe(3);

    const aborted = await waitForCondition(() => null, {
      timeoutMs: 500,
      intervalMs: 10,
      shouldAbort: () => true,
      delayFn: instantDelay,
    });
    expect(aborted).toBeNull();

    const timedOut = await waitForCondition(() => false, {
      timeoutMs: 0,
      intervalMs: 10,
      delayFn: instantDelay,
    });
    expect(timedOut).toBeNull();
  });

  it('clearSelectedProduct clicks trash button and waits for State 1', async () => {
    document.body.innerHTML = STATE_3_HTML;
    const root = getOrderBarRoot(document)!;
    const trashBtn = root.querySelector<HTMLButtonElement>('button[class*="img-eliminar"]')!;
    trashBtn.addEventListener('click', () => {
      root.innerHTML = `<div class="producto-pedido-container-pagina_container-buscador__boXak"><form><input data-testid="buscador-input" type="text" value=""></form></div>`;
    });

    const cleared = await clearSelectedProduct(root, { timeoutMs: 200, delayFn: instantDelay });
    expect(cleared).toBe(true);
    expect(getSearchInput(root)).not.toBeNull();
  });

  it('adjustQuantity clicks scoped .fa-plus stepper (ignoring inverted testids and Add button) and falls back cleanly', async () => {
    document.body.innerHTML = STATE_3_HTML;
    const root = getOrderBarRoot(document)!;
    const qtyInput = getQtyInput(root)!;
    const plusBtn = getQtyIncrementButton(root)!;
    const minusBtn = getQtyDecrementButton(root)!;
    const addBtn = getAddProductButton(root)!;

    let addClicks = 0;
    let minusClicks = 0;
    addBtn.addEventListener('click', () => { addClicks++; });
    minusBtn.addEventListener('click', () => { minusClicks++; });
    plusBtn.addEventListener('click', () => {
      qtyInput.value = String((parseInt(qtyInput.value, 10) || 1) + 1);
    });

    const finalQty = await adjustQuantity(root, 4, undefined, {
      delayFn: instantDelay,
      randomDelayFn: instantDelay,
    });
    expect(finalQty).toBe(4);
    expect(qtyInput.value).toBe('4');
    expect(addClicks).toBe(0);
    expect(minusClicks).toBe(0);

    // Fallback when stepper is disabled
    plusBtn.disabled = true;
    const fallbackQty = await adjustQuantity(root, 7, undefined, {
      delayFn: instantDelay,
      randomDelayFn: instantDelay,
    });
    expect(fallbackQty).toBe(7);
    expect(qtyInput.value).toBe('7');
  });
});
