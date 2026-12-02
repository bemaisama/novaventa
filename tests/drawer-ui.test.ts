// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { get, getUI, hardReset, init as initState, setCaptured, setFailed, setQueue } from '../src/state.js';
import {
  collapseDrawer,
  expandDrawer,
  injectUI,
  resetDrawerLayout,
  switchDrawerTab,
  teardownDrawerLayout,
} from '../src/ui.js';
import { DEFAULT_DRAWER_WIDTH, clampDrawerWidth } from '../src/ui/drawer-layout.js';

describe('Docked Side Drawer UI & UIState migration', () => {
  beforeEach(() => {
    teardownDrawerLayout();
    localStorage.clear();
    document.body.innerHTML = '';
    initState();
    hardReset();
  });

  it('clamps drawer width safely across desktop and narrow (<368px) viewports without inverting bounds', () => {
    expect(clampDrawerWidth(370, 1440)).toBe(370);
    expect(clampDrawerWidth(120, 1440)).toBe(320);
    expect(clampDrawerWidth(999, 1440)).toBe(720);

    // Narrow viewports where vw - 48 < 320 must never produce NaN or invert min/max
    expect(clampDrawerWidth(370, 360)).toBe(312);
    expect(clampDrawerWidth(200, 360)).toBe(312);
    expect(clampDrawerWidth(500, 260)).toBe(240);
    expect(clampDrawerWidth(500, 200)).toBe(200);
  });

  it('mounts Side Drawer + Pill, handles collapse/expand, tabs, width reset, and omits retired Capture button', () => {
    setQueue(['46654-2 Ana']);
    setCaptured([{ code: '46654', name: 'Base', price: '$42.500', quantity: 2, person: 'Ana' }]);
    setFailed('99999 Test\n', [{ code: '99999', name: '', price: '', quantity: 1, person: 'Test' }]);

    injectUI({
      onStartAdding: vi.fn(),
      onStopAdding: vi.fn(),
      onClearFailed: vi.fn(),
      onClearCaptured: vi.fn(),
    });

    const drawer = document.getElementById('nvDrawerRoot')!;
    const pill = document.getElementById('nvFloatingPill')!;
    expect(drawer).not.toBeNull();
    expect(pill).not.toBeNull();
    expect(drawer.style.width).toBe(`${DEFAULT_DRAWER_WIDTH}px`);
    expect(pill.classList.contains('nv-hidden')).toBe(true);

    // Retired "Capturar productos visibles" must NOT exist
    expect(drawer.textContent).not.toContain('Capturar productos visibles');

    // Tab badges
    expect(drawer.querySelector('[data-nv-tab="queue"]')?.textContent).toBe('Cola (1)');
    expect(drawer.querySelector('[data-nv-tab="captured"]')?.textContent).toBe('Capturados (1)');
    expect(drawer.querySelector('[data-nv-tab="failed"]')?.textContent).toBe('Fallidos (1)');

    // Collapse & expand
    collapseDrawer();
    expect(getUI().isCollapsed).toBe(true);
    expect(drawer.classList.contains('nv-hidden')).toBe(true);
    expect(pill.classList.contains('nv-hidden')).toBe(false);

    expandDrawer();
    expect(getUI().isCollapsed).toBe(false);
    expect(drawer.classList.contains('nv-hidden')).toBe(false);
    expect(pill.classList.contains('nv-hidden')).toBe(true);

    // Switch tab & reset layout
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

  it('tears down prior window resize listeners via AbortController across remounts', () => {
    const callbacks = {
      onStartAdding: vi.fn(),
      onClearFailed: vi.fn(),
      onClearCaptured: vi.fn(),
    };
    const originalWidth = window.innerWidth;
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1200 });

    injectUI(callbacks);
    const staleDrawer = document.getElementById('nvDrawerRoot')!;
    staleDrawer.style.width = '650px';

    // Simulate SPA wiping drawer and remounting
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

  it('migrates legacy floating UIState cleanly and never writes unprefixed localStorage keys', () => {
    localStorage.setItem(
      'nv_state',
      JSON.stringify({
        version: 1,
        ui: {
          isMinimized: true,
          isPinned: true,
          windowPosition: { left: '-500px', top: '-300px', width: '400px', height: '300px' },
        },
        flags: { isAddingProducts: false },
        queue: { products: ['46654 Ana'] },
        capturedProducts: [{ code: '53408', quantity: 1, price: '$21.000' }],
        failed: { text: '', data: [] },
        currentEntry: { person: '', qtyFromLine: '1', codeFromLine: '' },
      })
    );

    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem');
    initState();

    expect(getUI()).toEqual({
      isCollapsed: true,
      drawerWidth: DEFAULT_DRAWER_WIDTH,
      activeTab: 'queue',
    });
    expect(get()?.queue.products).toEqual(['46654 Ana']);
    expect(get()?.capturedProducts).toHaveLength(1);

    injectUI({
      onStartAdding: vi.fn(),
      onClearFailed: vi.fn(),
      onClearCaptured: vi.fn(),
    });
    switchDrawerTab('failed');

    const writtenKeys = setItemSpy.mock.calls.map(c => c[0]);
    expect(writtenKeys.every(k => k === 'nv_state' || k === 'nv_log_level')).toBe(true);
    setItemSpy.mockRestore();
  });
});
