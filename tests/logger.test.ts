// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearLogEntries,
  formatLogsForClipboard,
  getLogEntries,
  getLogLevel,
  isDebugEnabled,
  log,
  reloadLogsFromStorage,
  setLogLevel,
  subscribeLogs,
} from '../src/logger.js';
import { hardReset, init as initState } from '../src/state.js';

describe('persistent ring-buffer logger', () => {
  beforeEach(() => {
    localStorage.clear();
    clearLogEntries();
    setLogLevel('info');
  });

  it('retains only the most recent 200 entries (FIFO ring buffer eviction)', () => {
    for (let i = 1; i <= 215; i++) {
      log('info', `msg-${i}`);
    }
    const entries = getLogEntries();
    expect(entries).toHaveLength(200);
    expect(entries[0].message).toBe('msg-16');
    expect(entries[199].message).toBe('msg-215');
  });

  it('filters debug logs when Log: OFF and captures them when Log: ON', () => {
    expect(getLogLevel()).toBe('info');
    expect(isDebugEnabled()).toBe(false);

    log('debug', 'hidden-debug');
    log('info', 'visible-info');
    expect(getLogEntries().map(e => e.message)).toEqual(['visible-info']);

    setLogLevel('debug');
    expect(isDebugEnabled()).toBe(true);
    log('debug', 'shown-debug');
    expect(getLogEntries().map(e => e.message)).toEqual(['visible-info', 'shown-debug']);
  });

  it('notifies subscribers, unsubscribes cleanly, and formats clipboard output', () => {
    const listener = vi.fn();
    const unsubscribe = subscribeLogs(listener);

    log('warn', 'alerta-1', { code: '43451' });
    expect(listener).toHaveBeenCalledTimes(1);

    const formatted = formatLogsForClipboard();
    expect(formatted).toMatch(/^\[\d{2}:\d{2}:\d{2}\.\d{3}\] \[WARN\] alerta-1 \{"code":"43451"\}$/);

    unsubscribe();
    log('error', 'after-unsub');
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('persists entries under namespaced nv_logs and hydrates them across simulated reloads', () => {
    log('info', 'Arrancando en /realizar-pedido');
    log('info', 'Producto 46654 agregado');

    const raw = localStorage.getItem('nv_logs');
    expect(raw).not.toBeNull();
    expect(JSON.parse(raw!)).toHaveLength(2);

    const reloaded = reloadLogsFromStorage();
    expect(reloaded.map(e => e.message)).toEqual([
      'Arrancando en /realizar-pedido',
      'Producto 46654 agregado',
    ]);

    log('info', 'Arrancando en /BUSQUEDA?query=43937');
    expect(getLogEntries().map(e => e.message)).toEqual([
      'Arrancando en /realizar-pedido',
      'Producto 46654 agregado',
      'Arrancando en /BUSQUEDA?query=43937',
    ]);
  });

  it('enforces the 200-entry cap on oversized persisted nv_logs data', () => {
    const oversized = Array.from({ length: 230 }, (_, idx) => ({
      ts: '09:00:00.000',
      level: 'info',
      message: `persisted-${idx + 1}`,
    }));
    localStorage.setItem('nv_logs', JSON.stringify(oversized));

    const hydrated = reloadLogsFromStorage();
    expect(hydrated).toHaveLength(200);
    expect(hydrated[0].message).toBe('persisted-31');
    expect(hydrated[199].message).toBe('persisted-230');
  });

  it('recovers safely from corrupted JSON in nv_logs without throwing', () => {
    localStorage.setItem('nv_logs', '{broken-json');
    expect(() => reloadLogsFromStorage()).not.toThrow();
    expect(getLogEntries()).toEqual([]);

    localStorage.setItem('nv_logs', JSON.stringify({ notAnArray: true }));
    expect(reloadLogsFromStorage()).toEqual([]);
  });

  it('clears both memory and persisted nv_logs on clearLogEntries() and hardReset()', () => {
    initState();
    log('info', 'before-clear');
    expect(localStorage.getItem('nv_logs')).not.toBeNull();

    clearLogEntries();
    expect(getLogEntries()).toEqual([]);
    expect(localStorage.getItem('nv_logs')).toBeNull();

    log('warn', 'before-hard-reset');
    expect(localStorage.getItem('nv_logs')).not.toBeNull();

    hardReset();
    expect(getLogEntries()).toEqual([]);
    expect(localStorage.getItem('nv_logs')).toBeNull();
  });

  it('writes strictly namespaced storage keys (zero unprefixed localStorage writes)', () => {
    const setItemSpy = vi.spyOn(localStorage, 'setItem');
    setLogLevel('debug');
    log('info', 'namespaced-only');

    const keys = setItemSpy.mock.calls.map(c => c[0]);
    expect(keys.length).toBeGreaterThan(0);
    expect(keys.every(k => k === 'nv_logs' || k === 'nv_log_level')).toBe(true);
    setItemSpy.mockRestore();
  });
});
