import { isOrderEntryPage } from '../selectors.js';
import { get, setFailed, setQueueMode } from '../state.js';

const STATUS_LABELS: Record<QueueItemStatus, string> = {
  pending: 'Pendiente',
  processing: 'Procesando',
  added: 'Agregado',
  agotado: 'Agotado',
  error: 'Error',
};

function appendRouteBannerIfNeeded(container: HTMLElement): void {
  if (isOrderEntryPage()) return;
  const banner = document.createElement('div');
  banner.className = 'nv-route-banner';
  banner.textContent =
    'Abre https://oficinavirtual.novaventa.com/realizar-pedido para iniciar la automatización.';
  container.appendChild(banner);
}

function getEditableQueueText(): string {
  const q = get()?.queue;
  if (!q) return '';
  if (q.items.length > 0) return q.items.map(i => i.raw).join('\n');
  return q.products.join('\n');
}

function renderEditMode(
  container: HTMLElement,
  callbacks: Partial<AppCallbacks>
): void {
  const label = document.createElement('label');
  label.className = 'nv-label';
  label.htmlFor = 'productsInput';
  label.textContent = 'Lista de productos (codigo[-cantidad] persona):';
  container.appendChild(label);

  const isAdding = Boolean(get()?.flags.isAddingProducts);
  const textarea = document.createElement('textarea');
  textarea.id = 'productsInput';
  textarea.className = 'nv-textarea';
  textarea.rows = 8;
  textarea.value = getEditableQueueText();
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

  actionRow.append(startBtn, stopBtn);
  container.appendChild(actionRow);
}

function renderTrackMode(
  container: HTMLElement,
  callbacks: Partial<AppCallbacks>
): void {
  const st = get();
  const items = st?.queue.items || [];
  const isAdding = Boolean(st?.flags.isAddingProducts);

  const counts = { pending: 0, processing: 0, added: 0, agotado: 0, error: 0 };
  items.forEach(item => { counts[item.status]++; });

  const summary = document.createElement('div');
  summary.className = 'nv-queue-summary';
  summary.textContent =
    `Total: ${items.length} · Agregados: ${counts.added} · Agotados: ${counts.agotado} · Errores: ${counts.error} · Pendientes: ${counts.pending + counts.processing}`;
  container.appendChild(summary);

  const actionRow = document.createElement('div');
  actionRow.className = 'nv-action-row';

  if (isAdding) {
    const stopBtn = document.createElement('button');
    stopBtn.id = 'stopAdding';
    stopBtn.type = 'button';
    stopBtn.className = 'nv-btn nv-btn--danger nv-btn--full';
    stopBtn.textContent = 'Detener automatización';
    stopBtn.addEventListener('click', () => callbacks.onStopAdding?.());
    actionRow.appendChild(stopBtn);
  } else {
    const editBtn = document.createElement('button');
    editBtn.id = 'nvEditQueueBtn';
    editBtn.type = 'button';
    editBtn.className = 'nv-btn nv-btn--secondary nv-btn--sm';
    editBtn.textContent = 'Editar / Nueva lista';
    editBtn.addEventListener('click', () => {
      setQueueMode('edit');
      renderQueueTab(container, callbacks);
    });
    actionRow.appendChild(editBtn);

    const retryItems = items.filter(i => i.status === 'agotado' || i.status === 'error');
    if (retryItems.length > 0) {
      const retryBtn = document.createElement('button');
      retryBtn.id = 'nvRetryTrackFailedBtn';
      retryBtn.type = 'button';
      retryBtn.className = 'nv-btn nv-btn--primary nv-btn--sm';
      retryBtn.textContent = `Reintentar fallidos (${retryItems.length})`;
      retryBtn.addEventListener('click', () => {
        setFailed('', []);
        callbacks.onStartAdding?.(retryItems.map(i => i.raw).join('\n'));
      });
      actionRow.appendChild(retryBtn);
    }
  }
  container.appendChild(actionRow);

  const list = document.createElement('div');
  list.className = 'nv-queue-list';
  items.forEach(item => {
    const row = document.createElement('div');
    row.className = `nv-queue-row nv-status--${item.status}`;
    row.dataset.nvQueueId = String(item.id);

    const main = document.createElement('div');
    main.className = 'nv-queue-row-main';

    const title = document.createElement('span');
    title.className = 'nv-queue-row-title';
    title.textContent = `${item.code}${item.quantity > 1 ? ` ×${item.quantity}` : ''}${item.person ? ` · ${item.person}` : ''}`;
    main.appendChild(title);

    if (item.detail) {
      const sub = document.createElement('span');
      sub.className = 'nv-queue-row-sub';
      sub.textContent = item.detail;
      main.appendChild(sub);
    }

    const badge = document.createElement('span');
    badge.className = 'nv-queue-badge';
    badge.textContent = STATUS_LABELS[item.status];

    row.append(main, badge);
    list.appendChild(row);
  });
  container.appendChild(list);
}

export function syncQueueTabState(
  container: HTMLElement,
  callbacks: Partial<AppCallbacks> = {}
): void {
  const st = get();
  const mode = st?.queue.mode === 'track' && (st.queue.items.length > 0) ? 'track' : 'edit';
  if (mode === 'track' || container.dataset.nvQueueMode !== mode) {
    renderQueueTab(container, callbacks);
    return;
  }

  const isAdding = Boolean(st?.flags.isAddingProducts);
  const textarea = container.querySelector<HTMLTextAreaElement>('#productsInput');
  if (textarea) {
    textarea.disabled = isAdding;
    if (document.activeElement !== textarea) {
      textarea.value = getEditableQueueText();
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
  const st = get();
  const mode = st?.queue.mode === 'track' && (st.queue.items.length > 0) ? 'track' : 'edit';
  container.replaceChildren();
  container.className = 'nv-tab-panel';
  container.dataset.nvQueueMode = mode;

  appendRouteBannerIfNeeded(container);
  if (mode === 'track') {
    renderTrackMode(container, callbacks);
  } else {
    renderEditMode(container, callbacks);
  }
}
