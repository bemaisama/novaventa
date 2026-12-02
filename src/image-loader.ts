import { log } from './utils.js';

const DEFAULT_BASE_URL = 'https://oficinavirtual.novaventa.com/realizar-pedido';
const _jpegCache = new Map<string, Promise<string>>();

/**
 * Unwraps Next.js `/_next/image?url=...` proxy URLs to the underlying full-resolution
 * CDN image URL while preserving the resolved original URL as a fallback.
 */
export function normalizeNovaventaImageUrl(
  rawUrl: string,
  baseHref?: string
): NormalizedImageUrls {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed || trimmed.toLowerCase().startsWith('javascript:')) {
    return { primaryUrl: '', fallbackUrl: '' };
  }
  if (trimmed.startsWith('data:')) {
    return { primaryUrl: trimmed, fallbackUrl: trimmed };
  }

  const resolvedBase =
    baseHref || (typeof window !== 'undefined' ? window.location.href : DEFAULT_BASE_URL);

  let parsed: URL;
  try {
    parsed = new URL(trimmed, resolvedBase);
  } catch (e) {
    log('debug', 'Invalid image URL encountered during normalization', { rawUrl, e });
    return { primaryUrl: '', fallbackUrl: '' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { primaryUrl: '', fallbackUrl: '' };
  }

  if (parsed.pathname === '/_next/image') {
    const encodedInner = parsed.searchParams.get('url');
    if (encodedInner) {
      try {
        const innerUrl = new URL(encodedInner, parsed.origin);
        if (innerUrl.protocol === 'http:' || innerUrl.protocol === 'https:') {
          return { primaryUrl: innerUrl.href, fallbackUrl: parsed.href };
        }
      } catch (e) {
        log('debug', 'Failed to parse inner Next.js image URL', { encodedInner, e });
      }
    }
  }

  return { primaryUrl: parsed.href, fallbackUrl: parsed.href };
}

function pickHighestSrcsetUrl(srcset: string | null): string {
  if (!srcset) return '';
  const entries = srcset
    .split(',')
    .map(part => part.trim().split(/\s+/)[0])
    .filter(Boolean);
  return entries.length > 0 ? entries[entries.length - 1] : '';
}

export function extractImageSrcFromElement(el: Element | null, baseHref?: string): string {
  if (!el) return '';
  const img = el.querySelector<HTMLImageElement>('img');
  if (!img) return '';

  const srcAttr = (img.getAttribute('src') || '').trim();
  const isPlaceholder = !srcAttr || srcAttr.startsWith('data:image/gif');
  const raw = isPlaceholder ? pickHighestSrcsetUrl(img.getAttribute('srcset')) || srcAttr : srcAttr;
  return normalizeNovaventaImageUrl(raw, baseHref).primaryUrl;
}

function loadImageElement(src: string, useCrossOrigin: boolean, errorLabel: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (useCrossOrigin) {
      img.crossOrigin = 'anonymous';
      img.referrerPolicy = 'no-referrer';
    }
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(errorLabel));
    img.src = src;
  });
}

async function fetchBlobWithCORSBypass(absoluteUrl: string): Promise<Blob> {
  if (typeof GM_xmlhttpRequest !== 'undefined') {
    return await new Promise<Blob>((resolve, reject) => {
      GM_xmlhttpRequest<Blob>({
        method: 'GET',
        url: absoluteUrl,
        responseType: 'blob',
        timeout: 15000,
        onload: (res: Tampermonkey.Response<Blob>) => {
          if (res.status >= 200 && res.status < 300 && res.response) {
            resolve(res.response);
          } else {
            reject(new Error(`HTTP ${res.status}`));
          }
        },
        onerror: (err: Tampermonkey.ErrorResponse) => {
          reject(new Error(`GM_xmlhttpRequest error: ${err.error || err.statusText || 'unknown'}`));
        },
        ontimeout: () => reject(new Error('Timeout downloading image')),
      });
    });
  }

  const controller = new AbortController();
  const timerId = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(absoluteUrl, { mode: 'cors', signal: controller.signal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.blob();
  } finally {
    clearTimeout(timerId);
  }
}

async function loadSingleImageUrl(absoluteUrl: string): Promise<HTMLImageElement> {
  if (!absoluteUrl) throw new Error('Empty URL');
  if (absoluteUrl.startsWith('data:')) {
    return await loadImageElement(absoluteUrl, false, 'Base64 image load failed');
  }

  try {
    return await loadImageElement(absoluteUrl, true, 'CORS image load failed');
  } catch (err) {
    log('debug', `Primary image load failed, attempting CORS bypass: ${absoluteUrl}`, err);
  }

  const blob = await fetchBlobWithCORSBypass(absoluteUrl);
  const objUrl = URL.createObjectURL(blob);
  try {
    return await loadImageElement(objUrl, false, 'Blob image load failed');
  } finally {
    URL.revokeObjectURL(objUrl);
  }
}

export async function loadImageBypassingCORS(url: string): Promise<HTMLImageElement> {
  const { primaryUrl, fallbackUrl } = normalizeNovaventaImageUrl(url);
  if (!primaryUrl) throw new Error('Empty URL');

  try {
    return await loadSingleImageUrl(primaryUrl);
  } catch (primaryErr) {
    if (fallbackUrl && fallbackUrl !== primaryUrl) {
      log('debug', `Unwrapped CDN image failed, trying fallback URL: ${fallbackUrl}`, primaryErr);
      return await loadSingleImageUrl(fallbackUrl);
    }
    throw primaryErr;
  }
}

async function _toJPEGDataURL(
  src: string,
  cssW = 88,
  cssH = 88,
  scale = 3,
  quality = 0.95,
  bg = '#ffffff'
): Promise<string> {
  let img: HTMLImageElement;
  try {
    img = await loadImageBypassingCORS(src);
  } catch (e) {
    log('debug', `All load strategies failed for image: ${src}`, e);
    return src;
  }
  const outW = Math.max(1, Math.round(cssW * scale));
  const outH = Math.max(1, Math.round(cssH * scale));
  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Failed to get 2D context');

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, outW, outH);

  const ratio = Math.min(outW / img.naturalWidth, outH / img.naturalHeight);
  const dw = Math.round(img.naturalWidth * ratio);
  const dh = Math.round(img.naturalHeight * ratio);
  const dx = Math.round((outW - dw) / 2);
  const dy = Math.round((outH - dh) / 2);
  ctx.drawImage(img, dx, dy, dw, dh);
  return canvas.toDataURL('image/jpeg', quality);
}

export async function toJPEGDataURL(
  src: string,
  cssW = 88,
  cssH = 88,
  { scale = 3, quality = 0.95, bg = '#ffffff' } = {}
): Promise<string> {
  const key = `${src}|${cssW}|${cssH}|${scale}|${quality}|${bg}`;
  const cached = _jpegCache.get(key);
  if (cached) return await cached;

  const promise = _toJPEGDataURL(src, cssW, cssH, scale, quality, bg).then(res => {
    if (res === src) _jpegCache.delete(key);
    return res;
  });
  _jpegCache.set(key, promise);
  return await promise;
}
