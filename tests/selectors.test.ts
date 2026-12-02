// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { extractFromSelectedCard, extractFromTypeaheadOption } from '../src/capture.js';
import {
  extractWarningAgotadoInfo,
  findTypeaheadOptionByCode,
  getAddProductButton,
  getClearSelectionButton,
  getNoResultsElement,
  getOptionButton,
  getOrderBarRoot,
  getOrderBarState,
  getQtyDecrementButton,
  getQtyIncrementButton,
  getQtyInput,
  getSearchInput,
  getSelectedProductCard,
  getSelectedProductCl,
  getWarningAgotadoElement,
  hasNoResults,
  isOrderEntryPage,
  isTypeaheadOptionOutOfStock,
} from '../src/selectors.js';

const STATE_1_EMPTY = `<div class="producto-pedido-container-pagina_producto-pedido-container-pagina__Xm7E8"><div class="producto-pedido-container-pagina_container-buscador__boXak"> <div class="buscador_container__vu_CC buscador_container--mobile__b4XtK"><form class="buscador-input_form__lYH9X "><input data-testid="buscador-input" type="text" class="buscador-input_form__input__Jb9tM " placeholder="Busca por código, nombre de producto o premio"><button type="submit" class="buscador-input_form__btn__Ha2rK "><i class="fa-solid fa-search" role="img" title="Icon of search" aria-hidden="true"></i><span class="sr-only">Icon of search</span></button></form></div></div><div class="producto-pedido-container-pagina_container-cantidad-selector__8nmDL"><div class="cantidad-selector_cantidad-selector__FqYvS "><div class="cantidad-selector_cantidad-selector__number-container__M9J3z "><span>Cantidad</span><div class="numeric-up-down_numeric-up-down__KtxNy cantidad-selector_cantidad-selector__container__isLhv "><button data-testid="numeric-up-down__up" class="numeric-up-down_numeric-up-down__control__SZ_3H cantidad-selector_cantidad-selector__button__iC_NI" disabled=""><i class="fa-solid fa-minus" role="img" title="Icon of minus" aria-hidden="true"></i><span class="sr-only">Icon of minus</span></button><input data-testid="numeric-up-down-input" type="number" min="1" max="999" class="numeric-up-down_numeric-up-down__value__IBaKU cantidad-selector_cantidad-selector__value__ckUbH cantidad-selector_cantidad-selector__value__disabled__ocwzk" value="1" disabled=""><button data-testid="numeric-up-down__down" class="numeric-up-down_numeric-up-down__control__SZ_3H cantidad-selector_cantidad-selector__button__iC_NI" disabled=""><i class="fa-solid fa-plus" role="img" title="Icon of plus" aria-hidden="true"></i><span class="sr-only">Icon of plus</span></button></div></div><button class="cantidad-selector_agregar-producto__Pkx98 " disabled=""><span><i class="fa-solid fa-plus" role="img" title="Icon of plus" aria-hidden="true"></i><span class="sr-only">Icon of plus</span><span class="cantidad-selector_agregar-producto-texto__VTgsy ">&nbsp;Agregar Producto</span></span></button></div></div></div>`;

const STATE_2A_TYPEAHEAD_46654 = `<div class="producto-pedido-container-pagina_producto-pedido-container-pagina__Xm7E8"><div class="producto-pedido-container-pagina_container-buscador__boXak"> <div class="buscador_container__vu_CC buscador_container--mobile__b4XtK"><form class="buscador-input_form__lYH9X "><input data-testid="buscador-input" type="text" class="buscador-input_form__input__Jb9tM " placeholder="Busca por código, nombre de producto o premio"><button type="submit" class="buscador-input_form__btn__Ha2rK "><i class="fa-solid fa-search" role="img" title="Icon of search" aria-hidden="true"></i><span class="sr-only">Icon of search</span></button><ul class="buscador-typeahead_typeahead__f9VFO buscador-typeahead_typeahead__auto-width__k_0p1"><li class="buscador-option_option__XgR1i" role="option" aria-selected="true"><button data-testid="btn-buscador-option" type="button" class="buscador-option_option__btn__9uDkt buscador-option_option__btn--hovered__GOaBt"><div class="buscador-option_option__content_container__sdzD_"><img alt="Base líquida dream blend Ruby Rose F02 x 30ml 46654" loading="lazy" width="60" height="60" decoding="async" data-nimg="1" class="fallback-image_fallback-image__UbkGW  buscador-option_option__content_item__imagen__yz33f " srcset="/_next/image?url=https%3A%2F%2Fstorage.googleapis.com%2Fcdn-novaventa%2Ftienda_virtual%2F2026%2Fimages%2Fc18%2F300%2F46654.webp&amp;w=64&amp;q=75 1x, /_next/image?url=https%3A%2F%2Fstorage.googleapis.com%2Fcdn-novaventa%2Ftienda_virtual%2F2026%2Fimages%2Fc18%2F300%2F46654.webp&amp;w=128&amp;q=75 2x" src="https://oficinavirtual.novaventa.com/_next/image?url=https%3A%2F%2Fstorage.googleapis.com%2Fcdn-novaventa%2Ftienda_virtual%2F2026%2Fimages%2Fc18%2F300%2F46654.webp&amp;w=128&amp;q=75" style="color: transparent;"><div class="buscador-option_option__content_item__xsJJQ"><div class="buscador-option_option__content_item__nombre__3m9Yh"><span><span>Base líquida dream blend Ruby Rose F02 x 30ml</span></span></div><div class="etiqueta-agotado_agotado__roG2B etiqueta-agotado_agotado__hide__4h__w"></div><div class="buscador-option_option__content_item__cl__DzkFU"><strong>CL: 46654</strong></div><div class="buscador-option_option__content_item__precio__YNXof"><strong>$42.500</strong></div></div></div></button></li></ul></form></div></div><div class="producto-pedido-container-pagina_container-cantidad-selector__8nmDL"><div class="cantidad-selector_cantidad-selector__FqYvS "><div class="cantidad-selector_cantidad-selector__number-container__M9J3z "><span>Cantidad</span><div class="numeric-up-down_numeric-up-down__KtxNy cantidad-selector_cantidad-selector__container__isLhv "><button data-testid="numeric-up-down__up" class="numeric-up-down_numeric-up-down__control__SZ_3H cantidad-selector_cantidad-selector__button__iC_NI" disabled=""><i class="fa-solid fa-minus" role="img" title="Icon of minus" aria-hidden="true"></i><span class="sr-only">Icon of minus</span></button><input data-testid="numeric-up-down-input" type="number" min="1" max="999" class="numeric-up-down_numeric-up-down__value__IBaKU cantidad-selector_cantidad-selector__value__ckUbH cantidad-selector_cantidad-selector__value__disabled__ocwzk" value="1" disabled=""><button data-testid="numeric-up-down__down" class="numeric-up-down_numeric-up-down__control__SZ_3H cantidad-selector_cantidad-selector__button__iC_NI" disabled=""><i class="fa-solid fa-plus" role="img" title="Icon of plus" aria-hidden="true"></i><span class="sr-only">Icon of plus</span></button></div></div><button class="cantidad-selector_agregar-producto__Pkx98 " disabled=""><span><i class="fa-solid fa-plus" role="img" title="Icon of plus" aria-hidden="true"></i><span class="sr-only">Icon of plus</span><span class="cantidad-selector_agregar-producto-texto__VTgsy ">&nbsp;Agregar Producto</span></span></button></div></div></div>`;

const STATE_2B_LIST_53408 = `<ul class="buscador-typeahead_typeahead__f9VFO buscador-typeahead_typeahead__auto-width__k_0p1"><li class="buscador-option_option__XgR1i" role="option" aria-selected="true"><button data-testid="btn-buscador-option" type="button" class="buscador-option_option__btn__9uDkt buscador-option_option__btn--hovered__GOaBt"><div class="buscador-option_option__content_container__sdzD_"><img alt="Sombra Individual Atenea Tono Naked Mind x 2.2g 53408" loading="lazy" width="60" height="60" decoding="async" data-nimg="1" class="fallback-image_fallback-image__UbkGW  buscador-option_option__content_item__imagen__yz33f " srcset="/_next/image?url=https%3A%2F%2Fstorage.googleapis.com%2Fcdn-novaventa%2Ftienda_virtual%2F2026%2Fimages%2Fc18%2F300%2F53408.webp&amp;w=64&amp;q=75 1x, /_next/image?url=https%3A%2F%2Fstorage.googleapis.com%2Fcdn-novaventa%2Ftienda_virtual%2F2026%2Fimages%2Fc18%2F300%2F53408.webp&amp;w=128&amp;q=75 2x" src="https://oficinavirtual.novaventa.com/_next/image?url=https%3A%2F%2Fstorage.googleapis.com%2Fcdn-novaventa%2Ftienda_virtual%2F2026%2Fimages%2Fc18%2F300%2F53408.webp&amp;w=128&amp;q=75" style="color: transparent;"><div class="buscador-option_option__content_item__xsJJQ"><div class="buscador-option_option__content_item__nombre__3m9Yh"><span><span>Sombra Individual Atenea Tono Naked Mind x 2.2g</span></span></div><div class="etiqueta-agotado_agotado__roG2B etiqueta-agotado_agotado__hide__4h__w"></div><div class="buscador-option_option__content_item__cl__DzkFU"><strong>CL: 53408</strong></div><div class="buscador-option_option__content_item__precio__YNXof"><strong>$21.000</strong></div></div></div></button></li></ul>`;

const STATE_2C_NO_RESULTS = `<div class="producto-pedido-container-pagina_producto-pedido-container-pagina__Xm7E8"><div class="producto-pedido-container-pagina_container-buscador__boXak"><div class="buscador_container__vu_CC"><form class="buscador-input_form__lYH9X"><input data-testid="buscador-input" type="text" value="9999999"><ul class="buscador-typeahead_typeahead__f9VFO"><li class="buscador-input_no-results-found__xlGK2"><span>No encontramos resultados para tu búsqueda.<strong> Prueba con otro código o nombre de producto.</strong></span></li></ul></form></div></div></div>`;

const STATE_3_SELECTED_46654 = `<div class="producto-pedido-container-pagina_producto-pedido-container-pagina__Xm7E8"><div class="producto-pedido-container-pagina_container-buscador__boXak"> <div class="buscador_container__vu_CC buscador_container--mobile__b4XtK"><form class="buscador-input_form__lYH9X "><div class="producto-seleccionado_selection-container__7C8QG "><img alt="Base líquida dream blend Ruby Rose F02 x 30ml 46654" loading="lazy" width="38" height="38" decoding="async" data-nimg="1" class="fallback-image_fallback-image__UbkGW  producto-seleccionado_selection-container__item__img__75_iz " srcset="/_next/image?url=https%3A%2F%2Fstorage.googleapis.com%2Fcdn-novaventa%2Ftienda_virtual%2F2026%2Fimages%2Fc18%2F300%2F46654.webp&amp;w=48&amp;q=75 1x, /_next/image?url=https%3A%2F%2Fstorage.googleapis.com%2Fcdn-novaventa%2Ftienda_virtual%2F2026%2Fimages%2Fc18%2F300%2F46654.webp&amp;w=96&amp;q=75 2x" src="https://oficinavirtual.novaventa.com/_next/image?url=https%3A%2F%2Fstorage.googleapis.com%2Fcdn-novaventa%2Ftienda_virtual%2F2026%2Fimages%2Fc18%2F300%2F46654.webp&amp;w=96&amp;q=75" style="color: transparent;"><div class="producto-seleccionado_selection-container__item__container__F_rmQ "><div class="producto-seleccionado_selection-container__item__nombre__8A9ck producto-seleccionado_selection-container__item__nombre__pagina__zMBpu"><strong>Base líquida dream blend Ruby Rose F02 x 30ml</strong></div><div class="producto-seleccionado_selection-container__item__data__mEOTt"><div class="producto-seleccionado_selection-container__item__data__cl__vzcEV"><strong>CL: 46654</strong></div><div class="producto-seleccionado_selection-container__item__data__precio__jJJe_"><strong>$42.500</strong></div></div><button class="producto-seleccionado_selection-container__item__img-eliminar__bMHuF"><i class="fa-light fa-trash-can" role="img" title="Icon of trash-can" aria-hidden="true"></i><span class="sr-only">Icon of trash-can</span></button></div></div></form></div></div><div class="producto-pedido-container-pagina_container-cantidad-selector__8nmDL"><div class="cantidad-selector_cantidad-selector__FqYvS "><div class="cantidad-selector_cantidad-selector__number-container__M9J3z "><span>Cantidad</span><div class="numeric-up-down_numeric-up-down__KtxNy cantidad-selector_cantidad-selector__container__isLhv "><button data-testid="numeric-up-down__up" class="numeric-up-down_numeric-up-down__control__SZ_3H cantidad-selector_cantidad-selector__button__iC_NI"><i class="fa-solid fa-minus" role="img" title="Icon of minus" aria-hidden="true"></i><span class="sr-only">Icon of minus</span></button><input data-testid="numeric-up-down-input" type="number" min="1" max="999" class="numeric-up-down_numeric-up-down__value__IBaKU cantidad-selector_cantidad-selector__value__ckUbH " value="1"><button data-testid="numeric-up-down__down" class="numeric-up-down_numeric-up-down__control__SZ_3H cantidad-selector_cantidad-selector__button__iC_NI"><i class="fa-solid fa-plus" role="img" title="Icon of plus" aria-hidden="true"></i><span class="sr-only">Icon of plus</span></button></div></div><button class="cantidad-selector_agregar-producto__Pkx98 "><span><i class="fa-solid fa-plus" role="img" title="Icon of plus" aria-hidden="true"></i><span class="sr-only">Icon of plus</span><span class="cantidad-selector_agregar-producto-texto__VTgsy ">&nbsp;Agregar Producto</span></span></button></div></div></div>`;

function mountFixture(html: string): HTMLElement {
  document.body.innerHTML = html;
  return getOrderBarRoot(document)!;
}

describe('Novaventa /realizar-pedido selectors & state detection', () => {
  it('recognizes the exclusive /realizar-pedido route only', () => {
    expect(isOrderEntryPage({ hostname: 'oficinavirtual.novaventa.com', pathname: '/realizar-pedido' })).toBe(true);
    expect(isOrderEntryPage({ hostname: 'oficinavirtual.novaventa.com', pathname: '/realizar-pedido/' })).toBe(true);
    expect(isOrderEntryPage({ hostname: 'oficinavirtual.novaventa.com', pathname: '/search' })).toBe(false);
    expect(isOrderEntryPage({ hostname: 'comercio.novaventa.com.co', pathname: '/realizar-pedido' })).toBe(false);
  });

  it('detects State 1 (empty) accurately', () => {
    const root = mountFixture(STATE_1_EMPTY);
    expect(root).not.toBeNull();
    expect(getOrderBarState(root)).toBe('empty');
    expect(getSearchInput(root)).not.toBeNull();
    expect(getSelectedProductCard(root)).toBeNull();
    expect(hasNoResults(root)).toBe(false);
    expect(getAddProductButton(root)?.disabled).toBe(true);
  });

  it('detects State 2A/2B (typeahead), enforces exact full-CL match, and ignores stale options', () => {
    const root = mountFixture(STATE_2A_TYPEAHEAD_46654);
    expect(getOrderBarState(root)).toBe('typeahead');
    expect(hasNoResults(root)).toBe(false);

    const exact = findTypeaheadOptionByCode(root, '46654');
    expect(exact).not.toBeNull();
    expect(getOptionButton(exact!)).not.toBeNull();
    expect(isTypeaheadOptionOutOfStock(exact!)).toBe(false);

    // Partial substring must NOT match
    expect(findTypeaheadOptionByCode(root, '4665')).toBeNull();
    // Stale code must NOT match
    expect(findTypeaheadOptionByCode(root, '53408')).toBeNull();

    // State 2B sample
    document.body.innerHTML = `<div class="producto-pedido-container-pagina_wrapper">${STATE_2B_LIST_53408}</div>`;
    const root2b = getOrderBarRoot(document)!;
    const opt53408 = findTypeaheadOptionByCode(root2b, '53408');
    expect(opt53408).not.toBeNull();
    expect(findTypeaheadOptionByCode(root2b, '46654')).toBeNull();
    expect(extractFromTypeaheadOption(opt53408!, '53408', 2, 'Ana')).toEqual({
      code: '53408',
      name: 'Sombra Individual Atenea Tono Naked Mind x 2.2g',
      price: '$21.000',
      catalogPrice: '',
      brand: '',
      category: '',
      variant: '',
      offerType: '',
      quantity: 2,
      image: 'https://storage.googleapis.com/cdn-novaventa/tienda_virtual/2026/images/c18/300/53408.webp',
      person: 'Ana',
    });
  });

  it('detects State 2C (no-results found) cleanly', () => {
    const root = mountFixture(STATE_2C_NO_RESULTS);
    expect(getOrderBarState(root)).toBe('typeahead');
    expect(hasNoResults(root)).toBe(true);
    expect(findTypeaheadOptionByCode(root, '9999999')).toBeNull();
  });

  it('detects out-of-stock defensively when __hide__ is removed or button is disabled', () => {
    const root = mountFixture(STATE_2A_TYPEAHEAD_46654);
    const opt = findTypeaheadOptionByCode(root, '46654')!;
    expect(isTypeaheadOptionOutOfStock(opt)).toBe(false);

    const badge = opt.querySelector('[class*="etiqueta-agotado_agotado"]')!;
    badge.className = 'etiqueta-agotado_agotado__roG2B';
    badge.textContent = 'Agotado';
    expect(isTypeaheadOptionOutOfStock(opt)).toBe(true);

    // Also verify disabled-button variant
    const root2 = mountFixture(STATE_2A_TYPEAHEAD_46654);
    const opt2 = findTypeaheadOptionByCode(root2, '46654')!;
    getOptionButton(opt2)!.disabled = true;
    expect(isTypeaheadOptionOutOfStock(opt2)).toBe(true);
  });

  it('detects State 3 (selected), guards against inverted stepper testids, and extracts product metadata', () => {
    const root = mountFixture(STATE_3_SELECTED_46654);
    expect(getOrderBarState(root)).toBe('selected');
    expect(getSearchInput(root)).toBeNull();
    expect(getSelectedProductCl(root)).toBe('46654');
    expect(getClearSelectionButton(root)).not.toBeNull();

    const addBtn = getAddProductButton(root)!;
    expect(addBtn).not.toBeNull();
    expect(addBtn.disabled).toBe(false);
    expect(addBtn.textContent).toContain('Agregar Producto');

    // Inverted stepper guard: numeric-up-down__down holds .fa-plus, numeric-up-down__up holds .fa-minus
    const incBtn = getQtyIncrementButton(root)!;
    const decBtn = getQtyDecrementButton(root)!;
    expect(incBtn).not.toBeNull();
    expect(decBtn).not.toBeNull();
    expect(incBtn.getAttribute('data-testid')).toBe('numeric-up-down__down');
    expect(incBtn.querySelector('.fa-plus')).not.toBeNull();
    expect(incBtn).not.toBe(addBtn);
    expect(decBtn.getAttribute('data-testid')).toBe('numeric-up-down__up');
    expect(decBtn.querySelector('.fa-minus')).not.toBeNull();

    const qtyInput = getQtyInput(root)!;
    qtyInput.value = '3';
    expect(extractFromSelectedCard(root, '46654', 3, 'Juan')).toEqual({
      code: '46654',
      name: 'Base líquida dream blend Ruby Rose F02 x 30ml',
      price: '$42.500',
      catalogPrice: '',
      brand: '',
      category: '',
      variant: '',
      offerType: '',
      quantity: 3,
      image: 'https://storage.googleapis.com/cdn-novaventa/tienda_virtual/2026/images/c18/300/46654.webp',
      person: 'Juan',
    });
  });

  it('extracts getNoResultsElement and verbatim warning-agotado (CL 43451, Pág. 8) metadata', () => {
    const root = mountFixture(STATE_2C_NO_RESULTS);
    expect(getNoResultsElement(root)).not.toBeNull();

    document.body.innerHTML = `<div class="warning-agotado_warning-agotado__cCVgd"><div class="warning-agotado_warning-agotado__container-mensaje__14vmH"><div class="warning-agotado_warning-agotado__container-mensaje__badge__f46P2">AGOTADO</div><div class="warning-agotado_warning-agotado__container-mensaje__content__Mzp_A"><i class="fa-solid fa-face-frown warning-agotado_icon__mZBbT" role="img" title="Icon of face-frown" aria-hidden="true" style="font-size: 18px;"></i><span class="sr-only">Icon of face-frown</span><p class="warning-agotado_warning-agotado__container-mensaje__text__Mf_fk">El producto que intentas agregar no está disponible en este momento.</p></div></div><div class="warning-agotado_warning-agotado__producto__XIlqF"><span class="warning-agotado_warning-agotado__producto__marca__o5cYS">Crema Corporal Goicochea Semilla de Algodón x400ml</span><span class="warning-agotado_warning-agotado__producto__cl-container__1dsHu"><span class="warning-agotado_warning-agotado__producto__cl-container__cl__5b8DY">CL: 43451</span><i class="fa-solid fa-book-open warning-agotado_icon__mZBbT" role="img" title="Icon of book-open" aria-hidden="true" style="font-size: 13px;"></i><span class="sr-only">Icon of book-open</span><span class="warning-agotado_warning-agotado__producto__cl-container__pagina__2050U"> 8</span></span><p class="warning-agotado_warning-agotado__producto__descripcion__WCOtZ">Crema Corporal Goicochea Semilla de Algodón x400ml</p></div></div>`;

    const el = getWarningAgotadoElement(document);
    expect(el).not.toBeNull();
    const info = extractWarningAgotadoInfo(document);
    expect(info).toEqual({
      el,
      cl: '43451',
      name: 'Crema Corporal Goicochea Semilla de Algodón x400ml',
      page: '8',
    });
  });
});
