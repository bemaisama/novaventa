import {
  openDocsPNG,
  openFailedReport,
  openPrintableDoc,
  openSubtotalsTable,
} from '../exporters.js';
import { renderProductItem, renderSummary } from '../renderers.js';
import { get, setCaptured, setFailed, setQueue, setQueueMode } from '../state.js';
import { dedupeProducts, parsePrice } from '../utils.js';

function createEmptyState(message: string): HTMLParagraphElement {
  const p = document.createElement('p');
  p.className = 'nv-empty-state';
  p.textContent = message;
  return p;
}

function sortProductsByMode(list: Product[], mode: string): Product[] {
  const copy = list.slice();
  if (mode === 'name') {
    copy.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  } else if (mode === 'price') {
    copy.sort((a, b) => parsePrice(a.price) - parsePrice(b.price));
  } else if (mode === 'price_desc') {
    copy.sort((a, b) => parsePrice(b.price) - parsePrice(a.price));
  }
  return copy;
}

function createSortSelect(onSelect: (mode: string) => void): HTMLSelectElement {
  const select = document.createElement('select');
  select.className = 'nv-select';
  [
    { value: '', text: 'Ordenar...' },
    { value: 'name', text: 'Nombre (A-Z)' },
    { value: 'price', text: 'Precio (asc)' },
    { value: 'price_desc', text: 'Precio (desc)' },
  ].forEach(opt => {
    const option = document.createElement('option');
    option.value = opt.value;
    option.textContent = opt.text;
    select.appendChild(option);
  });
  select.addEventListener('change', () => onSelect(select.value));
  return select;
}

function createButton(
  text: string,
  variant: 'primary' | 'secondary' | 'danger',
  onClick: () => void,
  id?: string
): HTMLButtonElement {
  const btn = document.createElement('button');
  btn.type = 'button';
  if (id) btn.id = id;
  btn.className = `nv-btn nv-btn--${variant} nv-btn--sm`;
  btn.textContent = text;
  btn.addEventListener('click', onClick);
  return btn;
}

export function renderCapturedTab(
  container: HTMLElement,
  callbacks: Partial<AppCallbacks>
): void {
  container.replaceChildren();
  container.className = 'nv-tab-panel';

  const capturedProducts = (get()?.capturedProducts || []).slice();
  const controls = document.createElement('div');
  controls.className = 'nv-list-controls';

  controls.appendChild(
    createSortSelect(mode => {
      if (!mode) return;
      setCaptured(sortProductsByMode(get()?.capturedProducts || [], mode));
      renderCapturedTab(container, callbacks);
    })
  );

  controls.appendChild(
    createButton('Docs (HTML)', 'primary', () => {
      void openPrintableDoc(dedupeProducts(capturedProducts));
    })
  );

  controls.appendChild(
    createButton('Docs (PNG)', 'primary', () => {
      void openDocsPNG(dedupeProducts(capturedProducts));
    })
  );

  controls.appendChild(
    createButton('Tabla de Subtotales', 'secondary', () => {
      openSubtotalsTable(dedupeProducts(capturedProducts, { perPerson: true }));
    })
  );

  controls.appendChild(
    createButton(
      'Limpiar capturados',
      'danger',
      () => callbacks.onClearCaptured?.(),
      'clearCapturedProducts'
    )
  );

  container.appendChild(controls);

  if (capturedProducts.length === 0) {
    container.appendChild(createEmptyState('No hay productos capturados.'));
    return;
  }

  const productMap = dedupeProducts(capturedProducts, { perPerson: true });
  let totalQty = 0;
  let totalValue = 0;
  productMap.forEach(p => {
    totalQty += p.quantity;
    totalValue += parsePrice(p.price) * p.quantity;
  });

  const frag = document.createDocumentFragment();
  frag.appendChild(renderSummary(totalQty, totalValue));
  let index = 1;
  productMap.forEach(product => {
    frag.appendChild(renderProductItem(product, index++, 'Producto'));
  });
  container.appendChild(frag);
}

export function renderFailedTab(
  container: HTMLElement,
  callbacks: Partial<AppCallbacks>,
  onRetryRedirect: () => void
): void {
  container.replaceChildren();
  container.className = 'nv-tab-panel';

  const st = get();
  const details = (st?.failed.data || []).slice();
  const controls = document.createElement('div');
  controls.className = 'nv-list-controls';

  controls.appendChild(
    createSortSelect(mode => {
      if (!mode) return;
      const current = get();
      if (!current) return;
      setFailed(current.failed.text, sortProductsByMode(current.failed.data, mode));
      renderFailedTab(container, callbacks, onRetryRedirect);
    })
  );

  const reportBtn = createButton('Reporte de Agotados', 'primary', async () => {
    reportBtn.textContent = 'Generando...';
    try {
      await openFailedReport(dedupeProducts(details, { perPerson: true }));
    } finally {
      reportBtn.textContent = 'Reporte de Agotados';
    }
  });
  controls.appendChild(reportBtn);

  controls.appendChild(
    createButton('Reintentar fallidos → cola', 'secondary', () => {
      const current = get();
      const failedText = (current?.failed.text || '').trim();
      if (!failedText) {
        alert('No hay fallidos');
        return;
      }
      const lines = failedText.split('\n').filter(Boolean);
      setQueue([...lines, ...(current?.queue.products || [])]);
      setQueueMode('edit');
      setFailed('', []);
      alert(`Reinyectados ${lines.length} productos a la cola`);
      onRetryRedirect();
    })
  );

  controls.appendChild(
    createButton(
      'Limpiar fallidos',
      'danger',
      () => callbacks.onClearFailed?.(),
      'clearFailedProducts'
    )
  );

  container.appendChild(controls);

  const detailsDiv = document.createElement('div');
  detailsDiv.id = 'failedProductsDetails';
  container.appendChild(detailsDiv);

  if (details.length === 0) {
    detailsDiv.appendChild(createEmptyState('No hay productos fallidos.'));
    return;
  }

  const productMap = dedupeProducts(details, { perPerson: true });
  let totalQty = 0;
  let totalValue = 0;
  productMap.forEach(p => {
    const qty = p.quantity || 1;
    totalQty += qty;
    totalValue += (parsePrice(p.price) || 0) * qty;
  });

  const frag = document.createDocumentFragment();
  frag.appendChild(renderSummary(totalQty, totalValue));
  let index = 1;
  productMap.forEach(product => {
    frag.appendChild(renderProductItem(product, index++, { type: 'failed', label: 'Fallido' }));
  });
  detailsDiv.appendChild(frag);
}
