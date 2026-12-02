import { toJPEGDataURL } from '../image-loader.js';
import { get } from '../state.js';
import { parsePrice, reportError, toMoney } from '../utils.js';

export interface PersonGroup {
  name: string;
  items: Map<string, Product>;
  units: number;
  value: number;
}

const HTML_ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function escapeHtml(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, ch => HTML_ESCAPE_MAP[ch] || ch);
}

export function openHtmlBlobTab(html: string): Window | null {
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const win = window.open(url, '_blank', 'noopener,noreferrer');
  if (!win) {
    URL.revokeObjectURL(url);
    reportError(
      'El navegador bloqueó la ventana emergente del reporte. Permite ventanas emergentes para este sitio e intenta de nuevo.',
      { ui: true, level: 'warn', timeoutMs: 7000 }
    );
    return null;
  }
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return win;
}

export function buildCopyScript(
  buttonId: string,
  targetId: string,
  successMsg: string,
  fallbackMsg: string
): string {
  return `<script>(function(){var btn=document.getElementById(${JSON.stringify(buttonId)});if(!btn)return;btn.addEventListener('click',function(){try{var sel=window.getSelection();var range=document.createRange();range.selectNodeContents(document.getElementById(${JSON.stringify(targetId)}));sel.removeAllRanges();sel.addRange(range);var ok=document.execCommand('copy');if(!ok)throw new Error('copy failed');alert(${JSON.stringify(successMsg)});}catch(e){alert(${JSON.stringify(fallbackMsg)});}});})();<\/script>`;
}

export function groupProductsByPerson(list: Iterable<Product>): PersonGroup[] {
  const norm = (s: string | undefined) => String(s || '').trim().replace(/\s+/g, ' ');
  const groups = new Map<string, PersonGroup>();

  for (const p of list) {
    const pname = norm(p.person);
    const key = pname || '(Sin nombre)';
    if (!groups.has(key)) {
      groups.set(key, { name: key, items: new Map(), units: 0, value: 0 });
    }
    const g = groups.get(key)!;
    const code = p.code || 'N/A';
    const qty = Number(p.quantity || 1);
    const value = (parsePrice(p.price) || 0) * qty;
    const prev = g.items.get(code) || { ...p, quantity: 0, person: pname };
    prev.quantity += qty;
    prev.name ||= p.name;
    prev.price ||= p.price;
    prev.catalogPrice ||= p.catalogPrice;
    prev.image ||= p.image;
    prev.person = pname;
    g.items.set(code, prev);
    g.units += qty;
    g.value += value;
  }

  return Array.from(groups.values()).sort((a, b) => a.name.localeCompare(b.name));
}

export async function openPrintableDoc(productMap: Map<string, Product>): Promise<Window | null> {
  let totalQty = 0;
  let totalValue = 0;
  productMap.forEach(p => {
    const q = p.quantity || 1;
    totalQty += q;
    totalValue += (parsePrice(p.price) || 0) * q;
  });

  const allCaptured = get()?.capturedProducts || [];
  const sourceList = allCaptured.length > 0 ? allCaptured : Array.from(productMap.values());
  const orderedGroups = groupProductsByPerson(sourceList);
  const namedGroups = orderedGroups.filter(g => g.name !== '(Sin nombre)');

  const buildCardHTML = async (p: Product, idx: number) => {
    const price = p.price ? toMoney(parsePrice(p.price)) : '';
    const cat = p.catalogPrice ? toMoney(parsePrice(p.catalogPrice)) : '';
    const jpgSrc = p.image ? await toJPEGDataURL(p.image, 88, 88, { scale: 1.8, quality: 0.92 }) : '';
    return `<div class="card" style="display:grid;grid-template-columns:88px 1fr;gap:8px;padding:8px;border:1px solid #e5e5e5;border-radius:10px;box-shadow:0 2px 6px rgba(0,0,0,.06);background:#fff;"><img src="${escapeHtml(jpgSrc)}" width="88" height="88" onerror="this.style.visibility='hidden'" style="width:88px;height:88px;object-fit:cover;border-radius:8px;border:1px solid #ddd;background:#fff;"><div><p style="margin:0;line-height:1.15;font-size:13px;"><strong>Producto ${idx}</strong> – <strong>Código:</strong> ${escapeHtml(p.code || '')} ${p.quantity > 1 ? `<strong>X${p.quantity}</strong>` : ''}<br><strong>Nombre:</strong> ${escapeHtml(p.name || '')}<br><strong>Precio:</strong> ${escapeHtml(price)} ${cat ? `<small>(Cat: ${escapeHtml(cat)})</small>` : ''}</p></div></div>`;
  };

  let bodyGridHTML = '';
  if (orderedGroups.length > 0) {
    const sections = await Promise.all(
      orderedGroups.map(async g => {
        const cards = await Promise.all(Array.from(g.items.values()).map((p, i) => buildCardHTML(p, i + 1)));
        return `<section class="person-section" style="margin:12px 0 8px 0;"><p class="person-h" style="margin:0 0 6px 0;line-height:1.15;font-size:14px;font-weight:700;">${escapeHtml(g.name)} – ${g.units} und – ${escapeHtml(toMoney(g.value))}</p><div class="grid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:8px;">${cards.join('\n')}</div></section>`;
      })
    );
    bodyGridHTML = sections.join('\n');
  } else {
    const cards = await Promise.all(Array.from(productMap.values()).map((p, i) => buildCardHTML(p, i + 1)));
    bodyGridHTML = `<div class="grid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:8px;">${cards.join('\n')}</div>`;
  }

  const perPersonHTML = namedGroups.length
    ? `<div class="perperson" style="margin:6px 0 8px 0;font-size:13px;"><p style="margin:0;line-height:1.15;"><strong>Totales por persona:</strong></p>${namedGroups.map(x => `<p style="margin:0;line-height:1.15;">• <span class="pp-name">${escapeHtml(x.name)}</span> – ${x.units} und – ${escapeHtml(toMoney(x.value))}</p>`).join('')}</div>`
    : '';

  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Productos capturados</title><style>html,body,div,section,p,ul,li{margin:0;padding:0}*{box-sizing:border-box}body{font-family:Arial,Helvetica,sans-serif;margin:16px;background:#fafafa;color:#222;line-height:1.15}.header{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:8px;flex-wrap:wrap}.header .btn{padding:6px 10px;border-radius:8px;border:1px solid #ccc;background:#fff;cursor:pointer}.summary{margin:4px 0 8px 0;font-size:13px}@media print{.header{display:none}}</style></head><body><div class="header"><div><strong>Productos capturados</strong></div><div><button class="btn" id="copy">Copiar todo</button><button class="btn" onclick="window.print()">Imprimir / PDF</button></div></div><div id="content"><div class="summary"><p style="margin:0;line-height:1.15;"><strong>Total unidades:</strong> ${totalQty}&nbsp;&nbsp;<strong>Total estimado:</strong> ${escapeHtml(toMoney(totalValue))}</p></div>${perPersonHTML}${bodyGridHTML}</div>${buildCopyScript('copy', 'content', 'Copiado. Ahora pégalo en Google Docs (Ctrl+V).', 'No se pudo copiar automáticamente. Selecciona el contenido y copia (Ctrl+C).')}</body></html>`;

  return openHtmlBlobTab(html);
}

export function openSubtotalsTable(productMap: Map<string, Product>): Window | null {
  const sortedGroups = groupProductsByPerson(productMap.values());
  let globalTotal = 0;
  let globalQty = 0;
  sortedGroups.forEach(g => {
    globalQty += g.units;
    globalTotal += g.value;
  });

  const rows = sortedGroups
    .map(
      g =>
        `<tr><td style="padding:8px; border:1px solid #ccc;">${escapeHtml(g.name)}</td><td style="padding:8px; border:1px solid #ccc; text-align:center;">${g.units}</td><td style="padding:8px; border:1px solid #ccc; text-align:right;">${escapeHtml(toMoney(g.value))}</td></tr>`
    )
    .join('');

  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Tabla de Subtotales</title><style>body{font-family:Arial,sans-serif;margin:24px;background:#fff;color:#222}table{border-collapse:collapse;width:100%;max-width:600px;margin-bottom:20px}th{background-color:#f5f5f5;padding:10px;border:1px solid #ccc;text-align:left}.header{display:flex;gap:8px;align-items:center;margin-bottom:12px}.btn{padding:8px 12px;border-radius:8px;border:1px solid #ccc;background:#fff;cursor:pointer}</style></head><body><div class="header"><button class="btn" id="copyBtn">Copiar Tabla</button><button class="btn" onclick="window.close()">Cerrar</button></div><table id="subtotalsTable"><thead><tr><th>Persona</th><th style="text-align:center;">Unidades</th><th style="text-align:right;">Subtotal</th></tr></thead><tbody>${rows}</tbody><tfoot><tr style="font-weight:bold; background-color:#f9f9f9;"><td style="padding:8px; border:1px solid #ccc;">TOTAL</td><td style="padding:8px; border:1px solid #ccc; text-align:center;">${globalQty}</td><td style="padding:8px; border:1px solid #ccc; text-align:right;">${escapeHtml(toMoney(globalTotal))}</td></tr></tfoot></table>${buildCopyScript('copyBtn', 'subtotalsTable', 'Tabla copiada al portapapeles. Pégala en Excel o Docs.', 'Error al copiar.')}</body></html>`;

  return openHtmlBlobTab(html);
}

export async function openFailedReport(productMap: Map<string, Product>): Promise<Window | null> {
  let totalQty = 0;
  productMap.forEach(p => {
    totalQty += Number(p.quantity || 1);
  });

  const orderedGroups = groupProductsByPerson(productMap.values());
  const hasNamedGroups = orderedGroups.some(g => g.name !== '(Sin nombre)');

  const buildCardHTML = async (p: Product) => {
    const jpgSrc = p.image ? await toJPEGDataURL(p.image, 88, 88, { scale: 1.8, quality: 0.92 }) : '';
    return `<div class="card" style="display:grid;grid-template-columns:88px 1fr;gap:8px;padding:8px;border:1px solid #f5c6c6;border-radius:10px;background:#fffafa;"><img src="${escapeHtml(jpgSrc)}" width="88" height="88" onerror="this.style.visibility='hidden'" style="width:88px;height:88px;object-fit:cover;border-radius:8px;border:1px solid #fcc;background:#fff;"><div><p style="margin:0;line-height:1.15;font-size:13px;color:#333;"><strong>Código:</strong> ${escapeHtml(p.code || '')} ${p.quantity > 1 ? `<strong style="color:#c00">X${p.quantity}</strong>` : ''}<br><strong>Nombre:</strong> ${escapeHtml(p.name || '')}<br><span style="display:inline-block;margin-top:4px;padding:2px 6px;background:#fee;color:#c00;border-radius:4px;font-size:11px;font-weight:bold;">Agotado / No disponible</span></p></div></div>`;
  };

  let bodyGridHTML = '';
  if (orderedGroups.length > 0 && hasNamedGroups) {
    const sections = await Promise.all(
      orderedGroups.map(async g => {
        const cards = await Promise.all(Array.from(g.items.values()).map(p => buildCardHTML(p)));
        return `<section class="person-section" style="margin:12px 0 8px 0;"><p class="person-h" style="margin:0 0 6px 0;line-height:1.15;font-size:14px;font-weight:700;color:#c00;">${escapeHtml(g.name)}</p><div class="grid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:8px;">${cards.join('\n')}</div></section>`;
      })
    );
    bodyGridHTML = sections.join('\n');
  } else {
    const cards = await Promise.all(Array.from(productMap.values()).map(p => buildCardHTML(p)));
    bodyGridHTML = `<div class="grid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:8px;">${cards.join('\n')}</div>`;
  }

  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Reporte de Agotados</title><style>html,body,div,section,p{margin:0;padding:0}*{box-sizing:border-box}body{font-family:Arial,sans-serif;margin:16px;background:#fafafa;color:#222;line-height:1.15}.header{display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;gap:8px;flex-wrap:wrap}.header .btn{padding:6px 10px;border-radius:8px;border:1px solid #ccc;background:#fff;cursor:pointer}@media print{.header{display:none}}</style></head><body><div class="header"><div><strong style="color:#c00;font-size:18px;">Reporte de Productos Agotados</strong></div><div><button class="btn" id="copy">Copiar para WhatsApp/Docs</button></div></div><div id="content"><p style="margin-bottom:12px;font-size:14px;"><strong>Total de productos no disponibles:</strong> ${totalQty}</p>${bodyGridHTML}</div>${buildCopyScript('copy', 'content', 'Copiado. Ahora pégalo en WhatsApp o Docs.', 'Error al copiar.')}</body></html>`;

  return openHtmlBlobTab(html);
}
