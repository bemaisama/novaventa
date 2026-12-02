// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearLogEntries,
  formatLogsForClipboard,
  getLogEntries,
  getLogLevel,
  isDebugEnabled,
  log,
  setLogLevel,
  subscribeLogs,
} from '../src/logger.js';

describe('ring-buffer logger', () => {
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

  it('notifies subscribers, unsubscribes cleanly, clears, and formats clipboard output', () => {
    const listener = vi.fn();
    const unsubscribe = subscribeLogs(listener);

    log('warn', 'alerta-1', { code: '43451' });
    expect(listener).toHaveBeenCalledTimes(1);

    const formatted = formatLogsForClipboard();
    expect(formatted).toMatch(/^\[\d{2}:\d{2}:\d{2}\.\d{3}\] \[WARN\] alerta-1 \{"code":"43451"\}$/);

    unsubscribe();
    log('error', 'after-unsub');
    expect(listener).toHaveBeenCalledTimes(1);

    clearLogEntries();
    expect(getLogEntries()).toEqual([]);
  });
});
