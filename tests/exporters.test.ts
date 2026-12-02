// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  escapeHtml,
  exportBackup,
  groupProductsByPerson,
  openFailedReport,
  openHtmlBlobTab,
  openPrintableDoc,
  openSubtotalsTable,
} from '../src/exporters.js';
import { init as initState } from '../src/state.js';

describe('exporters (HTML reports, escaping, popup blocker & backup)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  it('groupProductsByPerson aggregates units and COP subtotals alphabetically', () => {
    const groups = groupProductsByPerson([
      { code: '53408', name: 'Sombra', price: '$21.000', quantity: 1, person: 'Carlos' },
      { code: '46654', name: 'Base', price: '$42.500', quantity: 2, person: 'Ana' },
      { code: '46654', name: 'Base', price: '$42.500', quantity: 1, person: ' Ana ' },
    ]);

    expect(groups).toHaveLength(2);
    expect(groups[0].name).toBe('Ana');
    expect(groups[0].units).toBe(3);
    expect(groups[0].value).toBe(127500);
    expect(groups[1].name).toBe('Carlos');
    expect(groups[1].units).toBe(1);
    expect(groups[1].value).toBe(21000);
  });

  it('escapeHtml neutralizes XSS characters inside generated HTML reports', async () => {
    expect(escapeHtml(`<script>alert("x")</script> & 'y'`)).toBe(
      '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; &#39;y&#39;'
    );

    const capturedBlobs: Blob[] = [];
    vi.spyOn(URL, 'createObjectURL').mockImplementation(obj => {
      capturedBlobs.push(obj as Blob);
      return 'blob:nv-test';
    });
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    vi.spyOn(window, 'open').mockImplementation(() => ({}) as Window);

    const map = new Map<string, Product>([
      [
        '46654@@xss',
        {
          code: '46654<img src=x>',
          name: '<script>alert(1)</script>',
          price: '$42.500',
          quantity: 1,
          person: 'Ana "Test" & <Bob>',
        },
      ],
    ]);

    initState();
    openSubtotalsTable(map);
    await openFailedReport(map);
    await openPrintableDoc(map);

    expect(capturedBlobs).toHaveLength(3);
    const [subtotalsHtml, failedHtml, printableHtml] = await Promise.all(
      capturedBlobs.map(b => b.text())
    );
    for (const html of [subtotalsHtml, failedHtml, printableHtml]) {
      expect(html).not.toContain('<script>alert(1)</script>');
      expect(html).toContain('Ana &quot;Test&quot; &amp; &lt;Bob&gt;');
    }
    expect(failedHtml).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(printableHtml).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
  });

  it('openHtmlBlobTab handles popup blockers gracefully with toast warning and URL cleanup', () => {
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:blocked');
    const revokeSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    vi.spyOn(window, 'open').mockReturnValue(null);

    const win = openHtmlBlobTab('<html><body>Test</body></html>');
    expect(win).toBeNull();
    expect(revokeSpy).toHaveBeenCalledWith('blob:blocked');
    expect(document.querySelector('.nv-toast')?.textContent).toContain('bloqueó la ventana emergente');
  });

  it('exportBackup triggers JSON download with serialized AppState', async () => {
    let savedBlob: Blob | null = null;
    vi.spyOn(URL, 'createObjectURL').mockImplementation(obj => {
      savedBlob = obj as Blob;
      return 'blob:backup';
    });
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    const st = initState();
    exportBackup(st);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(savedBlob).not.toBeNull();
    const parsed = JSON.parse(await savedBlob!.text()) as AppState;
    expect(parsed.version).toBe(1);
  });
});
