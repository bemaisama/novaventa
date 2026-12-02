import { exportBackup } from './exporters.js';
import { get, getUI, hardReset, setUI } from './state.js';
import { hideCooldown, setCooldown } from './ui/cooldown.js';
import {
  DEFAULT_DRAWER_WIDTH,
  applyDrawerVisibility,
  applyDrawerWidth,
  bindDrawerLayout,
  teardownDrawerLayout,
} from './ui/drawer-layout.js';
import { renderCapturedTab, renderFailedTab } from './ui/tab-lists.js';
import { renderQueueTab, syncQueueTabState } from './ui/tab-queue.js';
import { getLogLevel, log, setLogLevel } from './utils.js';

export { hideCooldown, setCooldown, teardownDrawerLayout };

let appCallbacks: Partial<AppCallbacks> = {};

function getCounts(): { queue: number; captured: number; failed: number } {
  const st = get();
  return {
    queue: st?.queue.products.length || 0,
    captured: st?.capturedProducts.length || 0,
    failed: st?.failed.data.length || 0,
  };
}

function updateBadgesAndPill(): void {
  const counts = getCounts();
  const isAdding = Boolean(get()?.flags.isAddingProducts);

  const setTabText = (tab: DrawerTab, label: string) => {
    const btn = document.querySelector<HTMLButtonElement>(`[data-nv-tab="${tab}"]`);
    if (btn) btn.textContent = label;
  };
  setTabText('queue', `Cola (${counts.queue})`);
  setTabText('captured', `Capturados (${counts.captured})`);
  setTabText('failed', `Fallidos (${counts.failed})`);

  const pill = document.getElementById('nvFloatingPill');
  if (pill) {
    pill.textContent = isAdding
      ? `Novaventa (${counts.queue} en cola)`
      : `Novaventa (${counts.captured})`;
  }
}

function applyActiveTabUI(activeTab: DrawerTab): void {
  const tabs: DrawerTab[] = ['queue', 'captured', 'failed'];
  tabs.forEach(tab => {
    const btn = document.querySelector<HTMLButtonElement>(`[data-nv-tab="${tab}"]`);
    btn?.classList.toggle('nv-tab-btn--active', tab === activeTab);
    const panel = document.getElementById(`nvPanel_${tab}`);
    panel?.classList.toggle('nv-hidden', tab !== activeTab);
  });
}

export function switchDrawerTab(tab: DrawerTab): void {
  setUI({ activeTab: tab });
  applyActiveTabUI(tab);
}

export function collapseDrawer(): void {
  const drawer = document.getElementById('nvDrawerRoot');
  const pill = document.getElementById('nvFloatingPill');
  setUI({ isCollapsed: true });
  if (drawer && pill) applyDrawerVisibility(drawer, pill, true);
}

export function expandDrawer(callbacks: Partial<AppCallbacks> = appCallbacks): void {
  const drawer = document.getElementById('nvDrawerRoot');
  const pill = document.getElementById('nvFloatingPill');
  setUI({ isCollapsed: false });
  if (!drawer || !pill) {
    injectUI(callbacks);
    return;
  }
  applyDrawerVisibility(drawer, pill, false);
}

export const minimizeWindow = collapseDrawer;
export const restoreWindow = expandDrawer;

export function resetDrawerLayout(callbacks: Partial<AppCallbacks> = appCallbacks): void {
  setUI({ isCollapsed: false, drawerWidth: DEFAULT_DRAWER_WIDTH, activeTab: 'queue' });
  const drawer = document.getElementById('nvDrawerRoot');
  const pill = document.getElementById('nvFloatingPill');
  if (!drawer || !pill) {
    injectUI(callbacks);
    return;
  }
  applyDrawerWidth(drawer, DEFAULT_DRAWER_WIDTH);
  applyDrawerVisibility(drawer, pill, false);
  applyActiveTabUI('queue');
}

function createHeaderButton(text: string, title: string, onClick: () => void, id?: string): HTMLButtonElement {
  const btn = document.createElement('button');
  btn.type = 'button';
  if (id) btn.id = id;
  btn.className = 'nv-header-btn';
  btn.textContent = text;
  btn.title = title;
  btn.addEventListener('click', onClick);
  return btn;
}

export function showCapturedProducts(): void {
  const panel = document.getElementById('nvPanel_captured');
  if (panel) renderCapturedTab(panel, appCallbacks);
  updateBadgesAndPill();
}

export function showFailedProductsDetails(): void {
  const panel = document.getElementById('nvPanel_failed');
  if (panel) {
    renderFailedTab(panel, appCallbacks, () => {
      const queuePanel = document.getElementById('nvPanel_queue');
      if (queuePanel) syncQueueTabState(queuePanel);
      switchDrawerTab('queue');
      showFailedProductsDetails();
    });
  }
  updateBadgesAndPill();
}

function ensureFloatingPill(isCollapsed: boolean): HTMLButtonElement {
  let pill = document.getElementById('nvFloatingPill') as HTMLButtonElement | null;
  if (!pill) {
    pill = document.createElement('button');
    pill.id = 'nvFloatingPill';
    pill.type = 'button';
    pill.title = 'Abrir panel Novaventa';
    pill.addEventListener('click', () => expandDrawer(appCallbacks));
    (document.body || document.documentElement).prepend(pill);
  }
  pill.classList.toggle('nv-hidden', !isCollapsed);
  return pill;
}

function pauseObserverBriefly(fn: () => void): void {
  try { window.__nvUiObserverPaused = true; } catch (e) { log('debug', 'Failed to pause observer', e); }
  try {
    fn();
  } finally {
    setTimeout(() => {
      try { window.__nvUiObserverPaused = false; } catch (e) { log('debug', 'Failed to unpause observer', e); }
    }, 0);
  }
}

export function injectUI(callbacks: Partial<AppCallbacks>): void {
  appCallbacks = callbacks || {};
  pauseObserverBriefly(() => {
    const uiSt = getUI();
    const pill = ensureFloatingPill(uiSt.isCollapsed);
    const existing = document.getElementById('nvDrawerRoot');

    if (existing) {
      applyDrawerWidth(existing, uiSt.drawerWidth);
      applyDrawerVisibility(existing, pill, uiSt.isCollapsed);
      applyActiveTabUI(uiSt.activeTab);
      const queuePanel = document.getElementById('nvPanel_queue');
      if (queuePanel) syncQueueTabState(queuePanel);
      updateBadgesAndPill();
      return;
    }

    const drawer = document.createElement('aside');
    drawer.id = 'nvDrawerRoot';
    applyDrawerWidth(drawer, uiSt.drawerWidth);
    applyDrawerVisibility(drawer, pill, uiSt.isCollapsed);

    const handle = document.createElement('div');
    handle.id = 'nvResizeHandle';
    handle.className = 'nv-resize-handle';
    handle.title = 'Arrastra para ajustar el ancho';
    drawer.appendChild(handle);

    const shell = document.createElement('div');
    shell.className = 'nv-drawer-shell';

    const header = document.createElement('header');
    header.className = 'nv-drawer-header';
    const title = document.createElement('span');
    title.className = 'nv-drawer-title';
    title.textContent = 'Novaventa Pedidos';
    header.appendChild(title);

    const actions = document.createElement('div');
    actions.className = 'nv-header-actions';
    actions.appendChild(createHeaderButton('↺', 'Restaurar ancho por defecto', () => resetDrawerLayout(appCallbacks), 'nvResetWidthBtn'));

    const refreshLogLabel = (btn: HTMLButtonElement) => {
      btn.textContent = getLogLevel() === 'debug' ? 'Depurar' : 'Log';
    };
    const logBtn = createHeaderButton('Log', 'Alternar nivel de registro', () => {
      setLogLevel(getLogLevel() === 'debug' ? 'info' : 'debug');
      refreshLogLabel(logBtn);
    }, 'nvLogButton');
    refreshLogLabel(logBtn);
    actions.appendChild(logBtn);

    actions.appendChild(createHeaderButton('JSON', 'Exportar respaldo JSON', () => {
      const current = get();
      if (current) exportBackup(current);
    }));
    actions.appendChild(createHeaderButton('Reset', 'Borrar historial y configuración', () => {
      if (confirm('¿Estás seguro de borrar TODO el historial de productos y la configuración? Esta acción no se puede deshacer.')) {
        hardReset();
        window.location.reload();
      }
    }));
    actions.appendChild(createHeaderButton('»', 'Minimizar panel', collapseDrawer, 'nvCollapseBtn'));
    header.appendChild(actions);
    shell.appendChild(header);

    const tabBar = document.createElement('nav');
    tabBar.className = 'nv-tab-bar';
    (['queue', 'captured', 'failed'] as DrawerTab[]).forEach(tab => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'nv-tab-btn';
      btn.dataset.nvTab = tab;
      btn.addEventListener('click', () => switchDrawerTab(tab));
      tabBar.appendChild(btn);
    });
    shell.appendChild(tabBar);

    const cooldownBar = document.createElement('div');
    cooldownBar.id = 'nvCooldown';
    cooldownBar.className = 'nv-cooldown nv-hidden';
    shell.appendChild(cooldownBar);

    const body = document.createElement('div');
    body.className = 'nv-tab-body';
    const queuePanel = document.createElement('div');
    queuePanel.id = 'nvPanel_queue';
    const capturedPanel = document.createElement('div');
    capturedPanel.id = 'nvPanel_captured';
    const failedPanel = document.createElement('div');
    failedPanel.id = 'nvPanel_failed';
    body.append(queuePanel, capturedPanel, failedPanel);
    shell.appendChild(body);
    drawer.appendChild(shell);

    (document.body || document.documentElement).prepend(drawer);

    renderQueueTab(queuePanel, appCallbacks);
    applyActiveTabUI(uiSt.activeTab);
    bindDrawerLayout(drawer, handle, width => setUI({ drawerWidth: width }));
    showCapturedProducts();
    showFailedProductsDetails();
    appCallbacks.onInit?.();
    updateBadgesAndPill();
  });
}
