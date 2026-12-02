import { loadImageBypassingCORS } from '../image-loader.js';
import { log, parsePrice, toMoney } from '../utils.js';
import { buildCopyScript, escapeHtml, openHtmlBlobTab } from './html-reports.js';

export function drawLine(
  ctx: CanvasRenderingContext2D,
  txt: string,
  x: number,
  y: number
): number {
  ctx.fillText(txt, x, y);
  return ctx.measureText(txt).width;
}

export function drawWrap(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
): { endY: number; maxWidthUsed: number } {
  const words = String(text).split(/\s+/);
  let line = '';
  let yy = y;
  let maxUsed = 0;
  for (let n = 0; n < words.length; n++) {
    const test = `${line}${words[n]} `;
    if (ctx.measureText(test).width > maxWidth && n > 0) {
      ctx.fillText(line, x, yy);
      maxUsed = Math.max(maxUsed, ctx.measureText(line).width);
      line = `${words[n]} `;
      yy += lineHeight;
    } else {
      line = test;
    }
  }
  ctx.fillText(line, x, yy);
  maxUsed = Math.max(maxUsed, ctx.measureText(line).width);
  return { endY: yy, maxWidthUsed: maxUsed };
}

export async function renderCardToPNG(p: Product, i = 1): Promise<string> {
  const PAD = 18;
  const IMG = 120;
  const W = 1100;
  const H = 520;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Failed to get 2D context');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);

  const imgX = PAD;
  const imgY = PAD;
  const imgRight = imgX + IMG;
  const imgBottom = imgY + IMG;

  let drewImage = false;
  if (p.image) {
    try {
      const img = await loadImageBypassingCORS(p.image);
      ctx.drawImage(img, imgX, imgY, IMG, IMG);
      drewImage = true;
    } catch (e) {
      drewImage = false;
      log('debug', 'Failed to render image to PNG canvas', e);
    }
  }
  if (!drewImage) {
    ctx.fillStyle = '#f3f3f3';
    ctx.fillRect(imgX, imgY, IMG, IMG);
    ctx.strokeStyle = '#d0d0d0';
    ctx.strokeRect(imgX + 0.5, imgY + 0.5, IMG - 1, IMG - 1);
    ctx.fillStyle = '#999999';
    ctx.font = '14px Arial';
    ctx.fillText('sin imagen', imgX + 24, imgY + IMG / 2 + 5);
  }

  const X0 = imgX + IMG + 20;
  let tRight = X0;
  let y = PAD + 10;

  ctx.fillStyle = '#111111';
  ctx.font = 'bold 16px Arial';
  tRight = Math.max(tRight, X0 + drawLine(ctx, `Producto ${i}`, X0, y));

  y += 28;
  ctx.font = 'bold 18px Arial';
  const qtyTxt = p.quantity > 1 ? `  X${p.quantity}` : '';
  tRight = Math.max(tRight, X0 + drawLine(ctx, `Código: ${p.code || ''}${qtyTxt}`, X0, y));

  y += 28;
  ctx.font = '16px Arial';
  const wrap1 = drawWrap(ctx, `Nombre: ${p.name || ''}`, X0, y, W - X0 - PAD, 20);
  y = wrap1.endY;
  tRight = Math.max(tRight, X0 + wrap1.maxWidthUsed);

  y += 28;
  ctx.font = '16px Arial';
  const wrapP = drawWrap(ctx, `Persona: ${p.person || ''}`, X0, y, W - X0 - PAD, 20);
  y = wrapP.endY;
  tRight = Math.max(tRight, X0 + wrapP.maxWidthUsed);

  y += 28;
  const priceN = parsePrice(p.price);
  const catN = parsePrice(p.catalogPrice);
  ctx.font = '16px Arial';
  const priceLine = `Precio: ${priceN ? toMoney(priceN) : ''}${catN ? `  (Cat: ${toMoney(catN)})` : ''}`;
  tRight = Math.max(tRight, X0 + drawLine(ctx, priceLine, X0, y));

  const textBottom = y + 1;
  const contentLeft = Math.min(imgX, X0);
  const contentTop = PAD;
  const contentRight = Math.max(imgRight, tRight);
  const contentBottom = Math.max(imgBottom, textBottom);

  const OUTPAD = 14;
  const sx = Math.max(0, contentLeft - OUTPAD);
  const sy = Math.max(0, contentTop - OUTPAD);
  const sw = Math.min(W - sx, contentRight - contentLeft + OUTPAD * 2);
  const sh = Math.min(H - sy, contentBottom - contentTop + OUTPAD * 2);

  const out = document.createElement('canvas');
  out.width = Math.max(1, Math.round(sw));
  out.height = Math.max(1, Math.round(sh));
  const octx = out.getContext('2d');
  if (!octx) throw new Error('Failed to get 2D context');
  octx.fillStyle = '#ffffff';
  octx.fillRect(0, 0, out.width, out.height);
  octx.drawImage(canvas, sx, sy, sw, sh, 0, 0, out.width, out.height);
  octx.strokeStyle = '#e6e6e6';
  octx.strokeRect(0.5, 0.5, out.width - 1, out.height - 1);
  return out.toDataURL('image/png');
}

export async function openDocsPNG(productMap: Map<string, Product>): Promise<Window | null> {
  const promises = Array.from(productMap.values()).map(async (p, i) => {
    try {
      const dataURL = await renderCardToPNG(p, i + 1);
      return `<img src="${escapeHtml(dataURL)}" style="max-width:100%;display:block;margin:10px 0;border:1px solid #eee;border-radius:8px">`;
    } catch (e) {
      log('error', 'PNG embed fail', { code: p.code, e });
      return '<div style="padding:12px;border:1px solid #eee;border-radius:8px;background:#fafafa">Sin imagen (no compatible)</div>';
    }
  });
  const imgs = await Promise.all(promises);

  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Docs – PNG incrustado (recortado)</title><style>body{font-family:Arial,Helvetica,sans-serif;margin:24px;background:#fff;color:#222}.header{display:flex;gap:8px;align-items:center;margin-bottom:12px}.btn{padding:8px 12px;border-radius:8px;border:1px solid #ccc;background:#fff;cursor:pointer}@media print{.header{display:none}}</style></head><body><div class="header"><button class="btn" id="copy">Copiar todo</button><button class="btn" onclick="window.print()">Imprimir / PDF</button></div><div id="content">${imgs.join('\n')}</div>${buildCopyScript('copy', 'content', 'Copiado. Ahora pégalo en Google Docs (Ctrl+V).', 'No se pudo copiar automáticamente. Selecciona todo (Ctrl+A) y luego copia (Ctrl+C).')}</body></html>`;

  return openHtmlBlobTab(html);
}
