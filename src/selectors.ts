/**
 * Single Source of Truth for resilient DOM selectors on
 * https://oficinavirtual.novaventa.com/realizar-pedido.
 *
 * Uses stable `data-testid`, ARIA roles, `.fa-*` icons, and hash-free CSS Module
 * prefixes (`[class*="..."]`) so Next.js hash rotations never break automation.
 */

export function normalizeCode(code: string): string {
  return String(code || '').trim().toUpperCase();
}

export function extractClCode(text: string | null | undefined): string {
  const match = String(text || '').match(/CL:\s*([A-Z0-9_-]+)/i);
  return match ? normalizeCode(match[1]) : '';
}

export function isOrderEntryPage(
  loc: Pick<Location, 'hostname' | 'pathname'> = window.location
): boolean {
  return (
    loc.hostname === 'oficinavirtual.novaventa.com' &&
    loc.pathname.startsWith('/realizar-pedido')
  );
}

export function getOrderBarRoot(doc: ParentNode = document): HTMLElement | null {
  return (
    doc.querySelector<HTMLElement>('[class*="producto-pedido-container-pagina_producto-pedido-container-pagina"]') ||
    doc.querySelector<HTMLElement>('[class*="producto-pedido-container-pagina_"]')
  );
}

export function getSearchInput(root: ParentNode): HTMLInputElement | null {
  return root.querySelector<HTMLInputElement>('input[data-testid="buscador-input"]');
}

export function getTypeaheadList(root: ParentNode): HTMLUListElement | null {
  return root.querySelector<HTMLUListElement>('ul[class*="buscador-typeahead_typeahead"]');
}

export function getTypeaheadOptions(root: ParentNode): HTMLLIElement[] {
  return Array.from(root.querySelectorAll<HTMLLIElement>('li[role="option"]'));
}

export function getNoResultsElement(root: ParentNode): HTMLElement | null {
  return root.querySelector<HTMLElement>('[class*="buscador-input_no-results-found"]');
}

export function hasNoResults(root: ParentNode): boolean {
  return getNoResultsElement(root) !== null;
}

export function getWarningAgotadoElement(doc: ParentNode = document): HTMLElement | null {
  return doc.querySelector<HTMLElement>(
    '[class*="warning-agotado_warning-agotado"]:not([class*="__container-mensaje"]):not([class*="__producto"])'
  );
}

export function extractWarningAgotadoInfo(
  doc: ParentNode = document
): WarningAgotadoInfo | null {
  const el = getWarningAgotadoElement(doc);
  if (!el) return null;
  const cl = extractClCode(el.querySelector('[class*="__cl-container__cl"]')?.textContent);
  const name = (
    el.querySelector('[class*="__producto__descripcion"]')?.textContent ||
    el.querySelector('[class*="__producto__marca"]')?.textContent ||
    ''
  ).trim();
  const page = (el.querySelector('[class*="__cl-container__pagina"]')?.textContent || '').trim();
  return { el, cl, name, page };
}

export function getOptionButton(optionEl: Element): HTMLButtonElement | null {
  return optionEl.querySelector<HTMLButtonElement>('button[data-testid="btn-buscador-option"]');
}

export function getOptionClCode(optionEl: Element): string {
  const clNode = optionEl.querySelector('[class*="buscador-option_option__content_item__cl"]');
  return extractClCode(clNode?.textContent);
}

export function findTypeaheadOptionByCode(
  root: ParentNode,
  requestedCode: string
): HTMLLIElement | null {
  const target = normalizeCode(requestedCode);
  if (!target) return null;

  for (const option of getTypeaheadOptions(root)) {
    if (getOptionClCode(option) === target) {
      return option;
    }
  }
  return null;
}

export function isTypeaheadOptionOutOfStock(optionEl: Element): boolean {
  const badge = optionEl.querySelector('[class*="etiqueta-agotado_agotado"]');
  if (badge) {
    const className = badge.className || '';
    const hasHideClass =
      /etiqueta-agotado_agotado__hide/i.test(className) || /\bhide\b/i.test(className);
    const hasBadgeText = (badge.textContent || '').trim().length > 0;
    if (!hasHideClass || hasBadgeText) return true;
  }

  const btn = getOptionButton(optionEl);
  if (btn && (btn.disabled || btn.getAttribute('aria-disabled') === 'true')) {
    return true;
  }

  return optionEl.getAttribute('aria-disabled') === 'true';
}

export function getSelectedProductCard(root: ParentNode): HTMLElement | null {
  return root.querySelector<HTMLElement>(
    '[class*="producto-seleccionado_selection-container"]:not([class*="__item"])'
  );
}

export function getSelectedProductCl(root: ParentNode): string {
  const card = getSelectedProductCard(root);
  if (!card) return '';
  const clNode = card.querySelector('[class*="selection-container__item__data__cl"]');
  return extractClCode(clNode?.textContent);
}

export function getClearSelectionButton(root: ParentNode): HTMLButtonElement | null {
  const card = getSelectedProductCard(root);
  if (!card) return null;
  return (
    card.querySelector<HTMLButtonElement>('button[class*="img-eliminar"]') ||
    Array.from(card.querySelectorAll<HTMLButtonElement>('button')).find(
      btn => btn.querySelector('.fa-trash-can') !== null
    ) ||
    null
  );
}

export function getQtyInput(root: ParentNode): HTMLInputElement | null {
  return root.querySelector<HTMLInputElement>('input[data-testid="numeric-up-down-input"]');
}

export function getQtyStepperContainer(root: ParentNode): HTMLElement | null {
  return (
    root.querySelector<HTMLElement>(
      '[class*="numeric-up-down_numeric-up-down"]:not([class*="__control"]):not([class*="__value"])'
    ) ||
    (getQtyInput(root)?.parentElement ?? null)
  );
}

/**
 * Guard against Novaventa's inverted stepper testids (`numeric-up-down__up` has `.fa-minus`,
 * `numeric-up-down__down` has `.fa-plus`) and avoid colliding with `Agregar Producto`'s `.fa-plus`
 * by scoping strictly inside the stepper container and matching `.fa-plus`.
 */
export function getQtyIncrementButton(root: ParentNode): HTMLButtonElement | null {
  const stepper = getQtyStepperContainer(root);
  if (!stepper) return null;
  return (
    Array.from(stepper.querySelectorAll<HTMLButtonElement>('button')).find(
      btn => btn.querySelector('.fa-plus') !== null
    ) || null
  );
}

export function getQtyDecrementButton(root: ParentNode): HTMLButtonElement | null {
  const stepper = getQtyStepperContainer(root);
  if (!stepper) return null;
  return (
    Array.from(stepper.querySelectorAll<HTMLButtonElement>('button')).find(
      btn => btn.querySelector('.fa-minus') !== null
    ) || null
  );
}

export function getAddProductButton(root: ParentNode): HTMLButtonElement | null {
  const primary = root.querySelector<HTMLButtonElement>(
    'button[class*="cantidad-selector_agregar-producto"]'
  );
  if (primary) return primary;

  const container = root.querySelector('[class*="container-cantidad-selector"]');
  if (!container) return null;
  return (
    Array.from(container.querySelectorAll<HTMLButtonElement>('button')).find(btn => {
      if (btn.closest('[class*="numeric-up-down"]')) return false;
      return (btn.textContent || '').trim().toLowerCase().includes('agregar');
    }) || null
  );
}

export function getOrderBarState(root: ParentNode): OrderBarState {
  if (getSelectedProductCard(root)) return 'selected';
  if (getTypeaheadList(root) || getTypeaheadOptions(root).length > 0 || hasNoResults(root)) {
    return 'typeahead';
  }
  if (getSearchInput(root)) return 'empty';
  return 'unknown';
}
