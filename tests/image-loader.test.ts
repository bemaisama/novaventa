// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { extractImageSrcFromElement, normalizeNovaventaImageUrl } from '../src/image-loader.js';

const BASE = 'https://oficinavirtual.novaventa.com/realizar-pedido';

describe('normalizeNovaventaImageUrl', () => {
  it('unwraps absolute Next.js /_next/image URLs to the 300px GCS asset', () => {
    const raw =
      'https://oficinavirtual.novaventa.com/_next/image?url=https%3A%2F%2Fstorage.googleapis.com%2Fcdn-novaventa%2Ftienda_virtual%2F2026%2Fimages%2Fc18%2F300%2F46654.webp&w=96&q=75';
    expect(normalizeNovaventaImageUrl(raw, BASE)).toEqual({
      primaryUrl: 'https://storage.googleapis.com/cdn-novaventa/tienda_virtual/2026/images/c18/300/46654.webp',
      fallbackUrl: raw,
    });
  });

  it('unwraps relative Next.js /_next/image URLs using baseHref', () => {
    const raw =
      '/_next/image?url=https%3A%2F%2Fstorage.googleapis.com%2Fcdn-novaventa%2Ftienda_virtual%2F2026%2Fimages%2Fc18%2F300%2F53408.webp&w=128&q=75';
    expect(normalizeNovaventaImageUrl(raw, BASE)).toEqual({
      primaryUrl: 'https://storage.googleapis.com/cdn-novaventa/tienda_virtual/2026/images/c18/300/53408.webp',
      fallbackUrl: `https://oficinavirtual.novaventa.com${raw}`,
    });
  });

  it('preserves direct CDN and data URLs and rejects javascript: URLs', () => {
    const direct = 'https://storage.googleapis.com/cdn-novaventa/tienda_virtual/2026/images/c18/300/46654.webp';
    expect(normalizeNovaventaImageUrl(direct, BASE)).toEqual({
      primaryUrl: direct,
      fallbackUrl: direct,
    });

    const dataUri = 'data:image/png;base64,iVBORw0KGgo=';
    expect(normalizeNovaventaImageUrl(dataUri, BASE)).toEqual({
      primaryUrl: dataUri,
      fallbackUrl: dataUri,
    });

    expect(normalizeNovaventaImageUrl('', BASE)).toEqual({ primaryUrl: '', fallbackUrl: '' });
    expect(normalizeNovaventaImageUrl('javascript:alert(1)', BASE)).toEqual({ primaryUrl: '', fallbackUrl: '' });
  });
});

describe('extractImageSrcFromElement', () => {
  it('extracts and unwraps img src or srcset fallback strictly within the element', () => {
    const container = document.createElement('div');
    container.innerHTML =
      '<img src="/_next/image?url=https%3A%2F%2Fstorage.googleapis.com%2Fcdn-novaventa%2Ftienda_virtual%2F2026%2Fimages%2Fc18%2F300%2F46654.webp&w=96&q=75" />';
    expect(extractImageSrcFromElement(container, BASE)).toBe(
      'https://storage.googleapis.com/cdn-novaventa/tienda_virtual/2026/images/c18/300/46654.webp'
    );

    const placeholderContainer = document.createElement('div');
    placeholderContainer.innerHTML =
      '<img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" srcset="/_next/image?url=https%3A%2F%2Fstorage.googleapis.com%2Fcdn-novaventa%2Ftienda_virtual%2F2026%2Fimages%2Fc18%2F300%2F53408.webp&w=64&q=75 1x, /_next/image?url=https%3A%2F%2Fstorage.googleapis.com%2Fcdn-novaventa%2Ftienda_virtual%2F2026%2Fimages%2Fc18%2F300%2F53408.webp&w=128&q=75 2x" />';
    expect(extractImageSrcFromElement(placeholderContainer, BASE)).toBe(
      'https://storage.googleapis.com/cdn-novaventa/tienda_virtual/2026/images/c18/300/53408.webp'
    );
  });
});
