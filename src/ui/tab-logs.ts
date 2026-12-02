import {
  clearLogEntries,
  formatLogsForClipboard,
  getLogEntries,
} from '../logger.js';

async function copyTextWithFallback(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback to hidden textarea selection below
    }
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.className = 'nv-hidden';
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try {
    ok = typeof document.execCommand === 'function' ? document.execCommand('copy') : false;
  } finally {
    ta.remove();
  }
  return ok;
}

export function renderLogsTab(container: HTMLElement): void {
  container.replaceChildren();
  container.className = 'nv-tab-panel';

  const controls = document.createElement('div');
  controls.className = 'nv-log-controls';

  const copyBtn = document.createElement('button');
  copyBtn.id = 'nvCopyLogsBtn';
  copyBtn.type = 'button';
  copyBtn.className = 'nv-btn nv-btn--primary nv-btn--sm';
  copyBtn.textContent = 'Copiar todo';
  copyBtn.addEventListener('click', async () => {
    const text = formatLogsForClipboard();
    if (!text) return;
    const copied = await copyTextWithFallback(text);
    copyBtn.textContent = copied ? '¡Copiado!' : 'Error al copiar';
    setTimeout(() => {
      if (copyBtn.isConnected) copyBtn.textContent = 'Copiar todo';
    }, 1500);
  });

  const clearBtn = document.createElement('button');
  clearBtn.id = 'nvClearLogsBtn';
  clearBtn.type = 'button';
  clearBtn.className = 'nv-btn nv-btn--secondary nv-btn--sm';
  clearBtn.textContent = 'Limpiar';
  clearBtn.addEventListener('click', () => clearLogEntries());

  controls.append(copyBtn, clearBtn);
  container.appendChild(controls);

  const entries = getLogEntries();
  if (entries.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'nv-empty-state';
    empty.textContent = 'No hay registros en esta sesión.';
    container.appendChild(empty);
    return;
  }

  const list = document.createElement('div');
  list.className = 'nv-log-list';
  entries.forEach(entry => {
    const row = document.createElement('div');
    row.className = 'nv-log-row';

    const ts = document.createElement('span');
    ts.className = 'nv-log-ts';
    ts.textContent = `[${entry.ts}]`;

    const lvl = document.createElement('span');
    lvl.className = `nv-log-level nv-log-level--${entry.level}`;
    lvl.textContent = `[${entry.level.toUpperCase()}]`;

    const msg = document.createElement('span');
    msg.className = 'nv-log-msg';
    msg.textContent = entry.message;

    row.append(ts, lvl, msg);
    list.appendChild(row);
  });
  container.appendChild(list);
}
