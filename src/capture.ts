import { extractImageSrcFromElement } from './image-loader.js';
import {
  getOptionClCode,
  getOrderBarRoot,
  getQtyInput,
  getSelectedProductCard,
  getSelectedProductCl,
  getTypeaheadOptions,
  normalizeCode,
} from './selectors.js';
import { get, setCaptured, setFailed } from './state.js';
import { showCapturedProducts, showFailedProductsDetails } from './ui.js';
import { log } from './utils.js';

function readVerifiedQty(root: ParentNode | null, fallbackQty: number): number {
  const base = Math.max(1, Math.floor(fallbackQty) || 1);
  if (!root) return base;
  const qtyInput = getQtyInput(root);
  if (!qtyInput) return base;
  const parsed = parseInt(qtyInput.value, 10);
  return Number.isFinite(parsed) && parsed >= 1 ? parsed : base;
}

export function extractFromSelectedCard(
  root: ParentNode | null,
  fallbackCode: string,
  qtyOverride: number,
  person: string
): Product {
  const card = root ? getSelectedProductCard(root) : null;
  const code = (root ? getSelectedProductCl(root) : '') || normalizeCode(fallbackCode);
  const name =
    card?.querySelector('[class*="selection-container__item__nombre"]')?.textContent?.trim() || '';
  const price =
    card?.querySelector('[class*="selection-container__item__data__precio"]')?.textContent?.trim() ||
    '';
  const image = extractImageSrcFromElement(card);
  const quantity = readVerifiedQty(root, qtyOverride);

  return {
    code,
    name,
    price,
    catalogPrice: '',
    brand: '',
    category: '',
    variant: '',
    offerType: '',
    quantity,
    image,
    person,
  };
}

export function extractFromTypeaheadOption(
  optionEl: Element,
  fallbackCode: string,
  qtyOverride: number,
  person: string
): Product {
  const code = getOptionClCode(optionEl) || normalizeCode(fallbackCode);
  const name =
    optionEl
      .querySelector('[class*="buscador-option_option__content_item__nombre"]')
      ?.textContent?.trim() || '';
  const price =
    optionEl
      .querySelector('[class*="buscador-option_option__content_item__precio"]')
      ?.textContent?.trim() || '';
  const image = extractImageSrcFromElement(optionEl);

  return {
    code,
    name,
    price,
    catalogPrice: '',
    brand: '',
    category: '',
    variant: '',
    offerType: '',
    quantity: Math.max(1, Math.floor(qtyOverride) || 1),
    image,
    person,
  };
}

export function captureProductData(quantity = 1, rootEl?: ParentNode | null): Product {
  const st = get()!;
  const person = st.currentEntry.person || '';
  const fallbackCode = st.currentEntry.codeFromLine || '';
  const parsedLineQty = Math.max(1, parseInt(st.currentEntry.qtyFromLine || '1', 10) || 1);
  const targetQty = Math.max(1, Math.floor(quantity) || parsedLineQty);
  const root = rootEl ?? getOrderBarRoot();

  const productData = extractFromSelectedCard(root, fallbackCode, targetQty, person);
  const capturedProducts = st.capturedProducts.slice();
  capturedProducts.push(productData);
  setCaptured(capturedProducts);
  showCapturedProducts();
  return productData;
}

export function captureFailedProductData(sourceEl?: Element | null): Product | null {
  try {
    const st = get()!;
    const person = st.currentEntry.person || '';
    const qty = Math.max(1, parseInt(st.currentEntry.qtyFromLine || '1', 10) || 1);
    const code = normalizeCode(st.currentEntry.codeFromLine || '');

    let productData: Product;
    if (sourceEl && sourceEl.matches('li[role="option"]')) {
      productData = extractFromTypeaheadOption(sourceEl, code, qty, person);
    } else {
      const root = getOrderBarRoot();
      const selectedCl = root ? getSelectedProductCl(root) : '';
      if (root && selectedCl && (!code || selectedCl === code)) {
        productData = extractFromSelectedCard(root, code, qty, person);
      } else {
        productData = {
          code,
          name: '',
          price: '',
          catalogPrice: '',
          brand: '',
          category: '',
          variant: '',
          offerType: '',
          quantity: qty,
          image: '',
          person,
        };
      }
    }

    const arr = st.failed.data.slice();
    arr.push(productData);
    setFailed(st.failed.text, arr);
    showFailedProductsDetails();
    log('info', 'Fallido capturado (datos)', productData);
    return productData;
  } catch (e) {
    log('warn', 'No fue posible capturar datos del fallido:', e);
    return null;
  }
}

export function captureVisibleFromGrid(): void {
  const root = getOrderBarRoot();
  if (!root) {
    alert('Abre la página de Realizar Pedido para capturar productos visibles.');
    return;
  }

  const capturedProducts = get()!.capturedProducts.slice();
  let added = 0;

  if (getSelectedProductCard(root)) {
    const pd = extractFromSelectedCard(root, '', 1, '');
    if (pd.code) {
      capturedProducts.push(pd);
      added++;
    }
  } else {
    const options = getTypeaheadOptions(root);
    options.forEach(opt => {
      const pd = extractFromTypeaheadOption(opt, '', 1, '');
      if (!pd.code) return;
      capturedProducts.push(pd);
      added++;
    });
  }

  if (added > 0) {
    setCaptured(capturedProducts);
    showCapturedProducts();
    log('info', `Capturados ${added} productos visibles en /realizar-pedido`);
    alert(`Capturados ${added} productos visibles`);
  } else {
    alert('Busca o selecciona un producto en /realizar-pedido antes de capturar.');
  }
}
