import { isOrderEntryPage } from '../selectors.js';
import { get } from '../state.js';

export function syncQueueTabState(container: HTMLElement): void {
  const st = get();
  const isAdding = Boolean(st?.flags.isAddingProducts);
  const textarea = container.querySelector<HTMLTextAreaElement>('#productsInput');
  if (textarea) {
    textarea.disabled = isAdding;
    if (document.activeElement !== textarea) {
      textarea.value = (st?.queue.products || []).join('\n');
    }
  }
  const startBtn = container.querySelector<HTMLButtonElement>('#startAdding');
  const stopBtn = container.querySelector<HTMLButtonElement>('#stopAdding');
  startBtn?.classList.toggle('nv-hidden', isAdding);
  stopBtn?.classList.toggle('nv-hidden', !isAdding);
}

export function renderQueueTab(
  container: HTMLElement,
  callbacks: Partial<AppCallbacks>
): void {
  container.replaceChildren();
  container.className = 'nv-tab-panel';

  if (!isOrderEntryPage()) {
    const banner = document.createElement('div');
    banner.className = 'nv-route-banner';
    banner.textContent =
      'Abre https://oficinavirtual.novaventa.com/realizar-pedido para iniciar la automatización.';
    container.appendChild(banner);
  }

  const label = document.createElement('label');
  label.className = 'nv-label';
  label.htmlFor = 'productsInput';
  label.textContent = 'Lista de productos (codigo[-cantidad] persona):';
  container.appendChild(label);

  const st = get();
  const isAdding = Boolean(st?.flags.isAddingProducts);

  const textarea = document.createElement('textarea');
  textarea.id = 'productsInput';
  textarea.className = 'nv-textarea';
  textarea.rows = 8;
  textarea.value = (st?.queue.products || []).join('\n');
  textarea.disabled = isAdding;
  container.appendChild(textarea);

  const actionRow = document.createElement('div');
  actionRow.className = 'nv-action-row';

  const startBtn = document.createElement('button');
  startBtn.id = 'startAdding';
  startBtn.type = 'button';
  startBtn.className = 'nv-btn nv-btn--primary nv-btn--full';
  startBtn.textContent = 'Agregar productos';
  startBtn.classList.toggle('nv-hidden', isAdding);
  startBtn.addEventListener('click', () => callbacks.onStartAdding?.(textarea.value));

  const stopBtn = document.createElement('button');
  stopBtn.id = 'stopAdding';
  stopBtn.type = 'button';
  stopBtn.className = 'nv-btn nv-btn--danger nv-btn--full';
  stopBtn.textContent = 'Detener automatización';
  stopBtn.classList.toggle('nv-hidden', !isAdding);
  stopBtn.addEventListener('click', () => callbacks.onStopAdding?.());

  actionRow.appendChild(startBtn);
  actionRow.appendChild(stopBtn);
  container.appendChild(actionRow);
}
