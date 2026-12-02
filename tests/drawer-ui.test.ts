// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clearLogEntries, log, setLogLevel } from '../src/logger.js';
import {
  get,
  getUI,
  hardReset,
  init as initState,
  setCaptured,
  setFailed,
  setQueue,
  startQueueTracking,
  updateQueueItemStatus,
} from '../src/state.js';
import {
  collapseDrawer,
  expandDrawer,
  injectUI,
  resetDrawerLayout,
  switchDrawerTab,
  teardownDrawerLayout,
} from '../src/ui.js';
import { DEFAULT_DRAWER_WIDTH, clampDrawerWidth } from '../src/ui/drawer-layout.js';
import { parseEntryLine } from '../src/utils.js';

describe('Docked Side Drawer UI, Logs Tab & Traffic-Light Queue Tracker', () => {
  beforeEach(() => {
    teardownDrawerLayout();
    localStorage.clear();
    clearLogEntries();
    setLogLevel('info');
    document.body.innerHTML = '';
    initState();
    hardReset();
  });

  it('clamps drawer width safely across desktop and narrow (<368px) viewports without inverting bounds', () => {
    expect(clampDrawerWidth(370, 1440)).toBe(370);
    expect(clampDrawerWidth(120, 1440)).toBe(320);
    expect(clampDrawerWidth(999, 1440)).toBe(720);
    expect(clampDrawerWidth(370, 360)).toBe(312);
    expect(clampDrawerWidth(500, 260)).toBe(240);
    expect(clampDrawerWidth(500, 200)).toBe(200);
  });

  it('mounts Side Drawer + Pill with 4 tabs, badges, and omits retired Capture button', () => {
    setQueue(['46654-2 Ana']);
    setCaptured([{ code: '46654', name: 'Base', price: '$42.500', quantity: 2, person: 'Ana' }]);
    setFailed('99999 Test\n', [{ code: '99999', name: '', price: '', quantity: 1, person: 'Test' }]);

    injectUI({ onStartAdding: vi.fn(), onStopAdding: vi.fn(), onClearFailed: vi.fn(), onClearCaptured: vi.fn() });

    const drawer = document.getElementById('nvDrawerRoot')!;
    const pill = document.getElementById('nvFloatingPill')!;
    expect(drawer).not.toBeNull();
    expect(pill).not.toBeNull();
    expect(drawer.style.width).toBe(`${DEFAULT_DRAWER_WIDTH}px`);
    expect(drawer.textContent).not.toContain('Capturar productos visibles');
    expect(drawer.querySelector('[data-nv-tab="queue"]')?.textContent).toBe('Cola (1)');
    expect(drawer.querySelector('[data-nv-tab="captured"]')?.textContent).toBe('Capturados (1)');
    expect(drawer.querySelector('[data-nv-tab="failed"]')?.textContent).toBe('Fallidos (1)');
    expect(drawer.querySelector('[data-nv-tab="logs"]')?.textContent).toMatch(/^Logs \(\d+\)$/);
  });

  it('collapses to pill, expands, switches tabs, and resets width via resetDrawerLayout', () => {
    injectUI({ onStartAdding: vi.fn(), onClearFailed: vi.fn(), onClearCaptured: vi.fn() });
    const drawer = document.getElementById('nvDrawerRoot')!;
    const pill = document.getElementById('nvFloatingPill')!;

    collapseDrawer();
    expect(getUI().isCollapsed).toBe(true);
    expect(drawer.classList.contains('nv-hidden')).toBe(true);
    expect(pill.classList.contains('nv-hidden')).toBe(false);

    expandDrawer();
    expect(getUI().isCollapsed).toBe(false);
    expect(drawer.classList.contains('nv-hidden')).toBe(false);

    switchDrawerTab('captured');
    expect(getUI().activeTab).toBe('captured');
    expect(document.getElementById('nvPanel_captured')?.classList.contains('nv-hidden')).toBe(false);
    expect(document.getElementById('nvPanel_queue')?.classList.contains('nv-hidden')).toBe(true);

    drawer.style.width = '580px';
    resetDrawerLayout();
    expect(drawer.style.width).toBe(`${DEFAULT_DRAWER_WIDTH}px`);
    expect(getUI().activeTab).toBe('queue');
    expect(getUI().isCollapsed).toBe(false);
  });

  it('toggles explicit Log: ON / Log: OFF header button state cleanly', () => {
    injectUI({ onStartAdding: vi.fn(), onClearFailed: vi.fn(), onClearCaptured: vi.fn() });
    const logBtn = document.getElementById('nvLogButton')!;

    expect(logBtn.textContent).toBe('Log: OFF');
    expect(logBtn.classList.contains('nv-header-btn--active')).toBe(false);

    logBtn.click();
    expect(logBtn.textContent).toBe('Log: ON');
    expect(logBtn.classList.contains('nv-header-btn--active')).toBe(true);

    logBtn.click();
    expect(logBtn.textContent).toBe('Log: OFF');
    expect(logBtn.classList.contains('nv-header-btn--active')).toBe(false);
  });

  it('renders 4th Logs tab live updates, 1-click Copy to clipboard, and Clear (nv_logs)', async () => {
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: writeTextMock },
    });

    injectUI({ onStartAdding: vi.fn(), onClearFailed: vi.fn(), onClearCaptured: vi.fn() });
    document.getElementById('nvLogButton')!.click();

    log('debug', 'Traza debug visible');
    switchDrawerTab('logs');
    const logsPanel = document.getElementById('nvPanel_logs')!;
    expect(logsPanel.textContent).toContain('Traza debug visible');

    document.getElementById('nvCopyLogsBtn')!.click();
    await vi.waitFor(() => expect(writeTextMock).toHaveBeenCalledTimes(1));
    expect(writeTextMock.mock.calls[0][0]).toContain('Traza debug visible');

    document.getElementById('nvClearLogsBtn')!.click();
    expect(logsPanel.textContent).toContain('No hay registros en esta sesión.');
    expect(localStorage.getItem('nv_logs')).toBeNull();
  });

  it('renders Cola tab dual-mode Edit <-> Tracking with all 5 traffic-light statuses', () => {
    startQueueTracking(
      ['46654-1 Ana', '53408 Juan', '43451 Maria', '99999 Pedro', '11111 Luis'],
      parseEntryLine
    );
    updateQueueItemStatus(1, 'added', 'x1');
    updateQueueItemStatus(2, 'processing');
    updateQueueItemStatus(3, 'agotado', 'Pág. 8');
    updateQueueItemStatus(4, 'error', 'Sin resultados');

    injectUI({ onStartAdding: vi.fn(), onStopAdding: vi.fn(), onClearFailed: vi.fn(), onClearCaptured: vi.fn() });
    const queuePanel = document.getElementById('nvPanel_queue')!;

    expect(queuePanel.querySelector('[data-nv-queue-id="1"]')?.classList.contains('nv-status--added')).toBe(true);
    expect(queuePanel.querySelector('[data-nv-queue-id="2"]')?.classList.contains('nv-status--processing')).toBe(true);
    expect(queuePanel.querySelector('[data-nv-queue-id="3"]')?.classList.contains('nv-status--agotado')).toBe(true);
    expect(queuePanel.querySelector('[data-nv-queue-id="4"]')?.classList.contains('nv-status--error')).toBe(true);
    expect(queuePanel.querySelector('[data-nv-queue-id="5"]')?.classList.contains('nv-status--pending')).toBe(true);

    document.getElementById('nvEditQueueBtn')!.click();
    const textarea = document.getElementById('productsInput') as HTMLTextAreaElement;
    expect(textarea).not.toBeNull();
    expect(textarea.value).toContain('46654-1 Ana');
    expect(textarea.value).toContain('43451 Maria');
  });

  it('tears down prior window resize listeners via AbortController across remounts', () => {
    const callbacks = { onStartAdding: vi.fn(), onClearFailed: vi.fn(), onClearCaptured: vi.fn() };
    const originalWidth = window.innerWidth;
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1200 });

    injectUI(callbacks);
    const staleDrawer = document.getElementById('nvDrawerRoot')!;
    staleDrawer.style.width = '650px';

    staleDrawer.remove();
    injectUI(callbacks);
    const activeDrawer = document.getElementById('nvDrawerRoot')!;
    activeDrawer.style.width = '650px';

    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 400 });
    window.dispatchEvent(new Event('resize'));
    expect(activeDrawer.style.width).toBe('352px');
    expect(staleDrawer.style.width).toBe('650px');

    Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalWidth });
  });

  it('migrates legacy floating UIState cleanly and writes strictly namespaced storage keys', () => {
    localStorage.setItem(
      'nv_state',
      JSON.stringify({
        version: 1,
        ui: { isMinimized: true, isPinned: true, windowPosition: { left: '-500px', top: '-300px', width: '400px', height: '300px' } },
        flags: { isAddingProducts: false },
        queue: { products: ['46654 Ana'] },
        capturedProducts: [{ code: '53408', quantity: 1, price: '$21.000' }],
        failed: { text: '', data: [] },
        currentEntry: { person: '', qtyFromLine: '1', codeFromLine: '' },
      })
    );

    const setItemSpy = vi.spyOn(localStorage, 'setItem');
    initState();

    expect(getUI()).toEqual({ isCollapsed: true, drawerWidth: DEFAULT_DRAWER_WIDTH, activeTab: 'queue' });
    expect(get()?.queue).toEqual({ products: ['46654 Ana'], items: [], mode: 'edit' });

    injectUI({ onStartAdding: vi.fn(), onClearFailed: vi.fn(), onClearCaptured: vi.fn() });
    switchDrawerTab('logs');
    log('info', 'storage-check');

    const writtenKeys = setItemSpy.mock.calls.map(c => c[0]);
    expect(writtenKeys.length).toBeGreaterThan(0);
    expect(writtenKeys.every(k => k === 'nv_state' || k === 'nv_log_level' || k === 'nv_logs')).toBe(true);
    setItemSpy.mockRestore();
  });
});
