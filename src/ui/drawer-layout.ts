export const DEFAULT_DRAWER_WIDTH = 370;
export const MIN_DRAWER_WIDTH = 320;
export const MAX_DRAWER_WIDTH = 720;
export const VIEWPORT_GUTTER = 48;
export const ABSOLUTE_MIN_FLOOR = 240;

let activeLayoutController: AbortController | null = null;

/**
 * Clamps drawer width to safe bounds for the current viewport without ever
 * inverting `min > max` on narrow screens (e.g. `viewportWidth < 368`).
 */
export function clampDrawerWidth(
  requestedWidth: number,
  viewportWidth: number = typeof window !== 'undefined' ? window.innerWidth : 1024
): number {
  const safeViewport =
    Number.isFinite(viewportWidth) && viewportWidth > 0 ? viewportWidth : 1024;
  const maxAllowed = Math.max(
    Math.min(ABSOLUTE_MIN_FLOOR, safeViewport),
    Math.min(MAX_DRAWER_WIDTH, safeViewport - VIEWPORT_GUTTER)
  );
  const minAllowed = Math.min(MIN_DRAWER_WIDTH, maxAllowed);
  const candidate =
    Number.isFinite(requestedWidth) && requestedWidth > 0
      ? requestedWidth
      : DEFAULT_DRAWER_WIDTH;
  return Math.round(Math.min(maxAllowed, Math.max(minAllowed, candidate)));
}

export function applyDrawerWidth(
  drawer: HTMLElement,
  requestedWidth: number,
  viewportWidth?: number
): number {
  const clamped = clampDrawerWidth(requestedWidth, viewportWidth);
  drawer.style.width = `${clamped}px`;
  return clamped;
}

export function applyDrawerVisibility(
  drawer: HTMLElement,
  pill: HTMLElement,
  isCollapsed: boolean
): void {
  drawer.classList.toggle('nv-hidden', isCollapsed);
  pill.classList.toggle('nv-hidden', !isCollapsed);
}

export function teardownDrawerLayout(): void {
  if (activeLayoutController) {
    activeLayoutController.abort();
    activeLayoutController = null;
  }
}

export function bindDrawerLayout(
  drawer: HTMLElement,
  handle: HTMLElement,
  onWidthCommit: (width: number) => void
): AbortController {
  teardownDrawerLayout();
  const controller = new AbortController();
  activeLayoutController = controller;
  const { signal } = controller;

  let dragging = false;

  const stopDrag = () => {
    if (!dragging) return;
    dragging = false;
    handle.classList.remove('nv-resize-handle--active');
    const parsed = parseInt(drawer.style.width, 10);
    const finalWidth = clampDrawerWidth(
      Number.isFinite(parsed) ? parsed : drawer.getBoundingClientRect().width,
      window.innerWidth
    );
    drawer.style.width = `${finalWidth}px`;
    onWidthCommit(finalWidth);
  };

  handle.addEventListener(
    'pointerdown',
    e => {
      e.preventDefault();
      dragging = true;
      handle.classList.add('nv-resize-handle--active');
    },
    { signal }
  );

  window.addEventListener(
    'pointermove',
    e => {
      if (!dragging) return;
      const nextWidth = clampDrawerWidth(window.innerWidth - e.clientX, window.innerWidth);
      drawer.style.width = `${nextWidth}px`;
    },
    { signal }
  );

  window.addEventListener('pointerup', stopDrag, { signal });
  window.addEventListener('pointercancel', stopDrag, { signal });

  window.addEventListener(
    'resize',
    () => {
      const currentWidth = parseInt(drawer.style.width, 10) || DEFAULT_DRAWER_WIDTH;
      applyDrawerWidth(drawer, currentWidth, window.innerWidth);
    },
    { signal }
  );

  return controller;
}
