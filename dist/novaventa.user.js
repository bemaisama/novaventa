// ==UserScript==
// @name         Automatización de Pedidos Novaventa — Full Plus (TM)
// @namespace    http://tampermonkey.net/
// @version      3.1.5
// @author
// @description  Vista para Docs (HTML/PNG recortado), UI flotante, captura ampliada, totales es-CO y atajos.
// @license      ISC
// @homepage     https://github.com/bemaisama/novaventa#readme
// @homepageURL  https://github.com/bemaisama/novaventa#readme
// @source       https://github.com/bemaisama/novaventa.git
// @supportURL   https://github.com/bemaisama/novaventa/issues
// @match        https://oficinavirtual.novaventa.com/*
// @connect      storage.googleapis.com
// @connect      oficinavirtual.novaventa.com
// @grant        GM_addStyle
// @grant        GM_deleteValue
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_xmlhttpRequest
// ==/UserScript==

(r=>{if(typeof GM_addStyle=="function"){GM_addStyle(r);return}const o=document.createElement("style");o.textContent=r,document.head.append(o)})(" :root{--nv-primary: #4CAF50;--nv-primary-hover: #45a049;--nv-bg: #f1f1f1;--nv-panel-bg: #fff;--nv-text: #333;--nv-subtext: #555;--nv-border: #ccc;--nv-card-border: #e0e0e0;--nv-thumb-border: #ddd;--nv-shadow: rgba(0,0,0,.3)}#productsInputContainer{position:fixed;top:100px;left:100px;width:380px;min-width:300px;min-height:220px;background-color:var(--nv-bg);padding:0;box-shadow:0 0 15px var(--nv-shadow);z-index:2147483647;border-radius:10px;font-family:Arial,sans-serif;overflow:hidden;display:flex;flex-direction:column}#productsInputContainer .titleBar{background-color:var(--nv-primary);color:#fff;cursor:move;padding:10px;display:flex;justify-content:space-between;align-items:center}#productsInputContainer .titleBar .title{font-size:16px;font-weight:700}#productsInputContainer .titleBar .buttons{display:flex;gap:5px}#productsInputContainer .titleBar button{background:none;border:none;color:#fff;font-size:18px;cursor:pointer}#productsInputContainer .content{display:flex;flex:1;overflow:hidden}#productsInputContainer .innerContainer{padding:15px;flex:1;overflow:auto}#productsInputContainer textarea{width:100%;border:1px solid var(--nv-border);border-radius:5px;padding:8px;resize:vertical;font-size:14px;box-sizing:border-box}#productsInputContainer button.actionButton{background-color:var(--nv-primary);color:#fff;border:none;padding:10px;margin-top:10px;width:100%;border-radius:5px;cursor:pointer;font-size:14px}#productsInputContainer button.actionButton:hover{background-color:var(--nv-primary-hover)}#productsInputContainer .productsContainer{margin-top:15px;border-top:1px solid var(--nv-border);padding-top:10px}#productsInputContainer .productsContainer h3{margin:0 0 10px;font-size:16px;color:var(--nv-text)}#productsInputContainer .productsContainer .productItem{margin-bottom:10px;border-bottom:1px solid var(--nv-card-border);padding-bottom:8px;display:grid;grid-template-columns:56px 1fr;gap:8px;align-items:start}#productsInputContainer .thumb{width:56px;height:56px;border-radius:6px;object-fit:cover;background:#fff;border:1px solid var(--nv-thumb-border)}#productsInputContainer .productsContainer .productItem p{margin:2px 0;font-size:13px;color:var(--nv-subtext)}#productsInputContainer .summary{margin:8px 0;font-size:13px}#minimizedBar{position:fixed;bottom:10px;left:10px;background-color:var(--nv-primary);color:#fff;padding:10px;box-shadow:0 0 10px #0003;z-index:2147483647;cursor:pointer;border-radius:5px;font-family:Arial,sans-serif}#capturedProductsPanel{width:320px;min-width:220px;background-color:var(--nv-panel-bg);border-left:1px solid var(--nv-border);padding:15px;display:flex;flex-direction:column}#capturedProductsContainer{flex:1;overflow-y:auto}#resizeHandle{width:15px;height:15px;background:transparent;position:absolute;bottom:0;right:0;cursor:se-resize}#nvCooldown{margin-top:10px;padding:8px 10px;border:1px dashed var(--nv-border);background:#fafafa;color:var(--nv-text);border-radius:6px;font-size:12px}.nv-toast{background:#fee;color:#900;border:1px solid #f5b5b5;padding:8px 10px;border-radius:6px;margin-top:8px;box-shadow:0 2px 8px #0000001f;max-width:320px;font-size:13px} ");

(function () {
  'use strict';

  const LOGP$1 = "[NV TM]";
  function waitForBody(maxMs = 1e4) {
    return new Promise((resolve, reject) => {
      if (document.body) return resolve();
      const t0 = performance.now();
      const iv = setInterval(() => {
        if (document.body) {
          clearInterval(iv);
          resolve();
        } else if (performance.now() - t0 > maxMs) {
          clearInterval(iv);
          reject(new Error("body timeout"));
        }
      }, 50);
    });
  }
  function parsePrice(val) {
    if (val == null) return 0;
    let s = String(val).trim();
    if (!s) return 0;
    try {
      s = s.replace(/\u00A0/g, " ");
    } catch (e) {
      console.debug(`${LOGP$1} parsePrice replace error`, e);
    }
    let negative = false;
    if (/^\(.*\)$/.test(s)) {
      negative = true;
      s = s.replace(/^[\(]|[\)]$/g, "");
    }
    if (/^-/.test(s)) {
      negative = true;
      s = s.replace(/^-+/, "");
    }
    s = s.replace(/[^0-9.,'\-\s]/g, "");
    s = s.replace(/[\s']/g, "");
    if (!s) return 0;
    const hasDot = s.includes(".");
    const hasComma = s.includes(",");
    const lastDot = s.lastIndexOf(".");
    const lastComma = s.lastIndexOf(",");
    function toNum(str) {
      const n = parseFloat(str);
      return isNaN(n) ? 0 : negative ? -n : n;
    }
    if (hasDot && hasComma) {
      if (lastDot > lastComma) {
        s = s.replace(/,/g, "");
      } else {
        s = s.replace(/\./g, "").replace(/,/g, ".");
      }
      return toNum(s);
    }
    if (!hasDot && hasComma) {
      const decLen = s.length - lastComma - 1;
      if (decLen === 3) {
        s = s.replace(/,/g, "");
        return toNum(s);
      } else {
        s = s.replace(/,/g, ".");
        return toNum(s);
      }
    }
    if (hasDot && !hasComma) {
      const decLen = s.length - lastDot - 1;
      if (decLen === 3) {
        s = s.replace(/\./g, "");
        return toNum(s);
      } else {
        return toNum(s);
      }
    }
    return toNum(s);
  }
  function toMoney(n) {
    const v = Math.round(Number(n) || 0);
    try {
      return v.toLocaleString("es-CO", {
        style: "currency",
        currency: "COP",
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
      });
    } catch (e) {
      return "$" + v.toLocaleString("es-CO");
    }
  }
  function parseEntryLine(line) {
    const s = String(line || "").trim();
    if (!s) return { code: "", quantity: "1", person: "" };
    const clean = (str) => String(str || "").replace(/[.,;:]+$/, "").trim();
    let m = s.match(/^(\S+?)\s*-\s*(\d+)(?:\s*(.*))?$/);
    if (m) return { code: clean(m[1]), quantity: clean(m[2]) || "1", person: clean(m[3]) };
    m = s.match(/^(\S+)(?:\s+(.*))?$/);
    return { code: clean(m == null ? void 0 : m[1]), quantity: "1", person: clean(m == null ? void 0 : m[2]) };
  }
  function dedupeProducts(list, { perPerson = false } = {}) {
    const map = /* @__PURE__ */ new Map();
    const norm = (s) => String(s || "").trim().replace(/\s+/g, " ");
    list.forEach((p) => {
      const code = p.code || "N/A";
      const person = perPerson ? norm(p.person) : "";
      const key = perPerson ? `${code}@@${person}` : code;
      if (map.has(key)) {
        const acc = map.get(key);
        acc.quantity += Number(p.quantity || 1);
        acc.name || (acc.name = p.name);
        acc.price || (acc.price = p.price);
        acc.catalogPrice || (acc.catalogPrice = p.catalogPrice);
        acc.image || (acc.image = p.image);
        acc.brand || (acc.brand = p.brand);
        acc.category || (acc.category = p.category);
        acc.variant || (acc.variant = p.variant);
        acc.offerType || (acc.offerType = p.offerType);
        acc.person = person;
      } else {
        map.set(key, { ...p, person, quantity: Number(p.quantity || 1) });
      }
    });
    return map;
  }
  const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const randomDelay = (minMs, maxMs) => delay(Math.floor(Math.random() * (maxMs - minMs + 1)) + minMs);
  function drawLine(ctx, txt, x, y) {
    ctx.fillText(txt, x, y);
    return ctx.measureText(txt).width;
  }
  function drawWrap(ctx, text, x, y, maxWidth, lineHeight) {
    const words = String(text).split(/\s+/);
    let line = "", yy = y, maxUsed = 0;
    for (let n = 0; n < words.length; n++) {
      const test = line + words[n] + " ";
      if (ctx.measureText(test).width > maxWidth && n > 0) {
        ctx.fillText(line, x, yy);
        maxUsed = Math.max(maxUsed, ctx.measureText(line).width);
        line = words[n] + " ";
        yy += lineHeight;
      } else {
        line = test;
      }
    }
    ctx.fillText(line, x, yy);
    maxUsed = Math.max(maxUsed, ctx.measureText(line).width);
    return { endY: yy, maxWidthUsed: maxUsed };
  }
  function reportError(message, { ctx = null, ui = true, level = "error", timeoutMs = 5e3 } = {}) {
    try {
      const prefix = LOGP$1 + " ";
      const payload = { message: String(message || ""), ctx };
      if (level === "warn") console.warn(prefix, payload);
      else console.error(prefix, payload);
    } catch (e) {
      console.error("Critical error in reportError logger", e);
    }
    if (!ui) return;
    try {
      let host = document.getElementById("nv_toast_container");
      if (!host) {
        host = document.createElement("div");
        host.id = "nv_toast_container";
        host.style.position = "fixed";
        host.style.top = "10px";
        host.style.right = "10px";
        host.style.zIndex = "2147483647";
        (document.body || document.documentElement).appendChild(host);
      }
      const toast = document.createElement("div");
      toast.className = "nv-toast";
      toast.style.marginBottom = "8px";
      toast.textContent = String(message || "Error");
      host.appendChild(toast);
      setTimeout(() => {
        try {
          toast.remove();
        } catch (e) {
          console.debug(`${LOGP$1} failed to remove toast`, e);
        }
      }, Math.max(1e3, timeoutMs | 0));
    } catch (e) {
      console.error(`${LOGP$1} failed to render error toast UI`, e);
    }
  }
  const LVL = { error: 0, warn: 1, info: 2, debug: 3 };
  function getLogLevel() {
    try {
      let raw = null;
      if (typeof GM_getValue !== "undefined") {
        raw = GM_getValue("nv_log_level");
      }
      if (raw == null) {
        raw = localStorage.getItem("nv_log_level");
      }
      const v = String(raw || "info").toLowerCase();
      return LVL[v] != null ? v : "info";
    } catch (e) {
      console.debug(`${LOGP$1} Failed to read log level`, e);
      return "info";
    }
  }
  function setLogLevel(l) {
    const normalized = String(l);
    if (typeof GM_setValue !== "undefined") {
      try {
        GM_setValue("nv_log_level", normalized);
      } catch (e) {
        console.warn(`${LOGP$1} Failed to save log level to GM_setValue`, e);
      }
    }
    try {
      localStorage.setItem("nv_log_level", normalized);
    } catch (e) {
      console.warn(`${LOGP$1} Failed to save log level to localStorage`, e);
    }
  }
  function log(level, ...args) {
    const cur = LVL[getLogLevel()];
    const want = LVL[(level || "info").toLowerCase()] ?? LVL.info;
    if (want > cur) return;
    const prefix = LOGP$1;
    try {
      if (want <= LVL.error) console.error(prefix, ...args);
      else if (want <= LVL.warn) console.warn(prefix, ...args);
      else if (want <= LVL.info) console.info(prefix, ...args);
      else console.debug(prefix, ...args);
    } catch (e) {
      console.error("Critical failure in logger", e);
    }
  }
  const DEFAULT_BASE_URL = "https://oficinavirtual.novaventa.com/realizar-pedido";
  const _jpegCache = /* @__PURE__ */ new Map();
  function normalizeNovaventaImageUrl(rawUrl, baseHref) {
    const trimmed = String(rawUrl || "").trim();
    if (!trimmed || trimmed.toLowerCase().startsWith("javascript:")) {
      return { primaryUrl: "", fallbackUrl: "" };
    }
    if (trimmed.startsWith("data:")) {
      return { primaryUrl: trimmed, fallbackUrl: trimmed };
    }
    const resolvedBase = typeof window !== "undefined" ? window.location.href : DEFAULT_BASE_URL;
    let parsed;
    try {
      parsed = new URL(trimmed, resolvedBase);
    } catch (e) {
      log("debug", "Invalid image URL encountered during normalization", { rawUrl, e });
      return { primaryUrl: "", fallbackUrl: "" };
    }
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return { primaryUrl: "", fallbackUrl: "" };
    }
    if (parsed.pathname === "/_next/image") {
      const encodedInner = parsed.searchParams.get("url");
      if (encodedInner) {
        try {
          const innerUrl = new URL(encodedInner, parsed.origin);
          if (innerUrl.protocol === "http:" || innerUrl.protocol === "https:") {
            return { primaryUrl: innerUrl.href, fallbackUrl: parsed.href };
          }
        } catch (e) {
          log("debug", "Failed to parse inner Next.js image URL", { encodedInner, e });
        }
      }
    }
    return { primaryUrl: parsed.href, fallbackUrl: parsed.href };
  }
  function pickHighestSrcsetUrl(srcset) {
    if (!srcset) return "";
    const entries = srcset.split(",").map((part) => part.trim().split(/\s+/)[0]).filter(Boolean);
    return entries.length > 0 ? entries[entries.length - 1] : "";
  }
  function extractImageSrcFromElement(el, baseHref) {
    if (!el) return "";
    const img = el.querySelector("img");
    if (!img) return "";
    const srcAttr = (img.getAttribute("src") || "").trim();
    const isPlaceholder = !srcAttr || srcAttr.startsWith("data:image/gif");
    const raw = isPlaceholder ? pickHighestSrcsetUrl(img.getAttribute("srcset")) || srcAttr : srcAttr;
    return normalizeNovaventaImageUrl(raw).primaryUrl;
  }
  function loadImageElement(src, useCrossOrigin, errorLabel) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      if (useCrossOrigin) {
        img.crossOrigin = "anonymous";
        img.referrerPolicy = "no-referrer";
      }
      img.decoding = "async";
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(errorLabel));
      img.src = src;
    });
  }
  async function fetchBlobWithCORSBypass(absoluteUrl) {
    if (typeof GM_xmlhttpRequest !== "undefined") {
      return await new Promise((resolve, reject) => {
        GM_xmlhttpRequest({
          method: "GET",
          url: absoluteUrl,
          responseType: "blob",
          timeout: 15e3,
          onload: (res) => {
            if (res.status >= 200 && res.status < 300 && res.response) {
              resolve(res.response);
            } else {
              reject(new Error(`HTTP ${res.status}`));
            }
          },
          onerror: (err) => {
            reject(new Error(`GM_xmlhttpRequest error: ${err.error || err.statusText || "unknown"}`));
          },
          ontimeout: () => reject(new Error("Timeout downloading image"))
        });
      });
    }
    const controller = new AbortController();
    const timerId = setTimeout(() => controller.abort(), 15e3);
    try {
      const response = await fetch(absoluteUrl, { mode: "cors", signal: controller.signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.blob();
    } finally {
      clearTimeout(timerId);
    }
  }
  async function loadSingleImageUrl(absoluteUrl) {
    if (!absoluteUrl) throw new Error("Empty URL");
    if (absoluteUrl.startsWith("data:")) {
      return await loadImageElement(absoluteUrl, false, "Base64 image load failed");
    }
    try {
      return await loadImageElement(absoluteUrl, true, "CORS image load failed");
    } catch (err) {
      log("debug", `Primary image load failed, attempting CORS bypass: ${absoluteUrl}`, err);
    }
    const blob = await fetchBlobWithCORSBypass(absoluteUrl);
    const objUrl = URL.createObjectURL(blob);
    try {
      return await loadImageElement(objUrl, false, "Blob image load failed");
    } finally {
      URL.revokeObjectURL(objUrl);
    }
  }
  async function loadImageBypassingCORS(url) {
    const { primaryUrl, fallbackUrl } = normalizeNovaventaImageUrl(url);
    if (!primaryUrl) throw new Error("Empty URL");
    try {
      return await loadSingleImageUrl(primaryUrl);
    } catch (primaryErr) {
      if (fallbackUrl && fallbackUrl !== primaryUrl) {
        log("debug", `Unwrapped CDN image failed, trying fallback URL: ${fallbackUrl}`, primaryErr);
        return await loadSingleImageUrl(fallbackUrl);
      }
      throw primaryErr;
    }
  }
  async function _toJPEGDataURL(src, cssW = 88, cssH = 88, scale = 3, quality = 0.95, bg = "#ffffff") {
    let img;
    try {
      img = await loadImageBypassingCORS(src);
    } catch (e) {
      log("debug", `All load strategies failed for image: ${src}`, e);
      return src;
    }
    const outW = Math.max(1, Math.round(cssW * scale));
    const outH = Math.max(1, Math.round(cssH * scale));
    const canvas = document.createElement("canvas");
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Failed to get 2D context");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, outW, outH);
    const ratio = Math.min(outW / img.naturalWidth, outH / img.naturalHeight);
    const dw = Math.round(img.naturalWidth * ratio);
    const dh = Math.round(img.naturalHeight * ratio);
    const dx = Math.round((outW - dw) / 2);
    const dy = Math.round((outH - dh) / 2);
    ctx.drawImage(img, dx, dy, dw, dh);
    return canvas.toDataURL("image/jpeg", quality);
  }
  async function toJPEGDataURL(src, cssW = 88, cssH = 88, { scale = 3, quality = 0.95, bg = "#ffffff" } = {}) {
    const key = `${src}|${cssW}|${cssH}|${scale}|${quality}|${bg}`;
    const cached = _jpegCache.get(key);
    if (cached) return await cached;
    const promise = _toJPEGDataURL(src, cssW, cssH, scale, quality, bg).then((res) => {
      if (res === src) _jpegCache.delete(key);
      return res;
    });
    _jpegCache.set(key, promise);
    return await promise;
  }
  function normalizeCode(code) {
    return String(code || "").trim().toUpperCase();
  }
  function extractClCode(text) {
    const match = String(text || "").match(/CL:\s*([A-Z0-9_-]+)/i);
    return match ? normalizeCode(match[1]) : "";
  }
  function isOrderEntryPage(loc = window.location) {
    return loc.hostname === "oficinavirtual.novaventa.com" && loc.pathname.startsWith("/realizar-pedido");
  }
  function getOrderBarRoot(doc = document) {
    return doc.querySelector('[class*="producto-pedido-container-pagina_producto-pedido-container-pagina"]') || doc.querySelector('[class*="producto-pedido-container-pagina_"]');
  }
  function getSearchInput(root) {
    return root.querySelector('input[data-testid="buscador-input"]');
  }
  function getTypeaheadList(root) {
    return root.querySelector('ul[class*="buscador-typeahead_typeahead"]');
  }
  function getTypeaheadOptions(root) {
    return Array.from(root.querySelectorAll('li[role="option"]'));
  }
  function hasNoResults(root) {
    return root.querySelector('[class*="buscador-input_no-results-found"]') !== null;
  }
  function getOptionButton(optionEl) {
    return optionEl.querySelector('button[data-testid="btn-buscador-option"]');
  }
  function getOptionClCode(optionEl) {
    const clNode = optionEl.querySelector('[class*="buscador-option_option__content_item__cl"]');
    return extractClCode(clNode == null ? void 0 : clNode.textContent);
  }
  function findTypeaheadOptionByCode(root, requestedCode) {
    const target = normalizeCode(requestedCode);
    if (!target) return null;
    for (const option of getTypeaheadOptions(root)) {
      if (getOptionClCode(option) === target) {
        return option;
      }
    }
    return null;
  }
  function isTypeaheadOptionOutOfStock(optionEl) {
    const badge = optionEl.querySelector('[class*="etiqueta-agotado_agotado"]');
    if (badge) {
      const className = badge.className || "";
      const hasHideClass = /etiqueta-agotado_agotado__hide/i.test(className) || /\bhide\b/i.test(className);
      const hasBadgeText = (badge.textContent || "").trim().length > 0;
      if (!hasHideClass || hasBadgeText) return true;
    }
    const btn = getOptionButton(optionEl);
    if (btn && (btn.disabled || btn.getAttribute("aria-disabled") === "true")) {
      return true;
    }
    return optionEl.getAttribute("aria-disabled") === "true";
  }
  function getSelectedProductCard(root) {
    return root.querySelector(
      '[class*="producto-seleccionado_selection-container"]:not([class*="__item"])'
    );
  }
  function getSelectedProductCl(root) {
    const card = getSelectedProductCard(root);
    if (!card) return "";
    const clNode = card.querySelector('[class*="selection-container__item__data__cl"]');
    return extractClCode(clNode == null ? void 0 : clNode.textContent);
  }
  function getClearSelectionButton(root) {
    const card = getSelectedProductCard(root);
    if (!card) return null;
    return card.querySelector('button[class*="img-eliminar"]') || Array.from(card.querySelectorAll("button")).find(
      (btn) => btn.querySelector(".fa-trash-can") !== null
    ) || null;
  }
  function getQtyInput(root) {
    return root.querySelector('input[data-testid="numeric-up-down-input"]');
  }
  function getQtyStepperContainer(root) {
    var _a;
    return root.querySelector(
      '[class*="numeric-up-down_numeric-up-down"]:not([class*="__control"]):not([class*="__value"])'
    ) || (((_a = getQtyInput(root)) == null ? void 0 : _a.parentElement) ?? null);
  }
  function getQtyIncrementButton(root) {
    const stepper = getQtyStepperContainer(root);
    if (!stepper) return null;
    return Array.from(stepper.querySelectorAll("button")).find(
      (btn) => btn.querySelector(".fa-plus") !== null
    ) || null;
  }
  function getAddProductButton(root) {
    const primary = root.querySelector(
      'button[class*="cantidad-selector_agregar-producto"]'
    );
    if (primary) return primary;
    const container = root.querySelector('[class*="container-cantidad-selector"]');
    if (!container) return null;
    return Array.from(container.querySelectorAll("button")).find((btn) => {
      if (btn.closest('[class*="numeric-up-down"]')) return false;
      return (btn.textContent || "").trim().toLowerCase().includes("agregar");
    }) || null;
  }
  function getOrderBarState(root) {
    if (getSelectedProductCard(root)) return "selected";
    if (getTypeaheadList(root) || getTypeaheadOptions(root).length > 0 || hasNoResults(root)) {
      return "typeahead";
    }
    if (getSearchInput(root)) return "empty";
    return "unknown";
  }
  const VERSION = 1;
  const KEY = "nv_state";
  const LEGACY_KEYS = [
    "isMinimized",
    "isPinned",
    "windowPosition",
    "isAddingProducts",
    "products",
    "capturedProducts",
    "failedProducts",
    "failedProductsData",
    "currentPerson",
    "currentQtyFromLine",
    "currentCodeFromLine",
    "nv_log_level"
  ];
  let currentState = null;
  function getStorage(key) {
    if (typeof GM_getValue !== "undefined") {
      try {
        const val = GM_getValue(key);
        if (val !== void 0 && val !== null) return String(val);
      } catch (e) {
        log("warn", `GM_getValue error for ${key}`, e);
      }
    }
    try {
      return localStorage.getItem(key);
    } catch (e) {
      log("warn", `localStorage getItem failed for ${key}`, e);
      return null;
    }
  }
  function setStorage(key, val) {
    if (typeof GM_setValue !== "undefined") {
      try {
        GM_setValue(key, val);
      } catch (e) {
        log("warn", `GM_setValue error for ${key}`, e);
      }
    }
    try {
      localStorage.setItem(key, val);
    } catch (e) {
      log("error", `localStorage setItem failed for ${key}`, e);
    }
  }
  function removeStorage(key) {
    if (typeof GM_deleteValue !== "undefined") {
      try {
        GM_deleteValue(key);
      } catch (e) {
        log("warn", `GM_deleteValue error for ${key}`, e);
      }
    }
    try {
      localStorage.removeItem(key);
    } catch (e) {
      log("warn", `localStorage removeItem failed for ${key}`, e);
    }
  }
  function migrateLocalStorageToGM() {
    if (typeof GM_getValue === "undefined" || typeof GM_setValue === "undefined") return;
    try {
      if (!GM_getValue(KEY)) {
        let migrated = false;
        const localData = localStorage.getItem(KEY);
        if (localData) {
          GM_setValue(KEY, localData);
          migrated = true;
        }
        LEGACY_KEYS.forEach((k) => {
          const v = localStorage.getItem(k);
          if (v !== null) {
            GM_setValue(k, v);
            migrated = true;
          }
        });
        if (migrated) log("info", "Estado migrado de localStorage a Tampermonkey (GM_setValue)");
      }
    } catch (e) {
      log("error", "Fallo al migrar datos a GM_setValue", e);
    }
  }
  function readLegacyJSON(key, fallback) {
    try {
      const v = getStorage(key);
      return v ? JSON.parse(v) : fallback;
    } catch (e) {
      log("warn", `Parse error for legacy key ${key}`, e);
      return fallback;
    }
  }
  function readLegacyString(key, fallback) {
    try {
      const v = getStorage(key);
      return v == null ? fallback : String(v);
    } catch (e) {
      log("debug", `Read string fallback for legacy key ${key}`, e);
      return fallback;
    }
  }
  function readLegacyBool(key, fallback) {
    try {
      const v = getStorage(key);
      return v == null ? fallback : String(v) === "true";
    } catch (e) {
      log("debug", `Read bool fallback for legacy key ${key}`, e);
      return fallback;
    }
  }
  function legacyToState() {
    const productsStr = readLegacyString("products", "");
    const products = productsStr.split("\n").map((s) => s.trim()).filter(Boolean);
    const capturedProducts = readLegacyJSON("capturedProducts", []) || [];
    const failedText = readLegacyString("failedProducts", "");
    const failedData = readLegacyJSON("failedProductsData", []) || [];
    const isMinimized = readLegacyBool("isMinimized", false);
    const isPinned = readLegacyBool("isPinned", false);
    const windowPosition = readLegacyJSON("windowPosition", null);
    const isAddingProducts = readLegacyBool("isAddingProducts", false);
    const currentPerson = readLegacyString("currentPerson", "");
    const currentQtyFromLine = readLegacyString("currentQtyFromLine", "1");
    const currentCodeFromLine = readLegacyString("currentCodeFromLine", "");
    return {
      version: VERSION,
      ui: { isMinimized, isPinned, windowPosition },
      flags: { isAddingProducts },
      queue: { products },
      capturedProducts,
      failed: { text: failedText, data: failedData },
      currentEntry: {
        person: currentPerson,
        qtyFromLine: currentQtyFromLine,
        codeFromLine: currentCodeFromLine
      }
    };
  }
  function createEmptyState() {
    return {
      version: VERSION,
      ui: { isMinimized: false, isPinned: false, windowPosition: null },
      flags: { isAddingProducts: false },
      queue: { products: [] },
      capturedProducts: [],
      failed: { text: "", data: [] },
      currentEntry: { person: "", qtyFromLine: "1", codeFromLine: "" }
    };
  }
  function migrate(raw) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j;
    if (!raw || typeof raw !== "object") return legacyToState();
    const data = raw;
    return {
      version: VERSION,
      ui: {
        isMinimized: Boolean((_a = data.ui) == null ? void 0 : _a.isMinimized),
        isPinned: Boolean((_b = data.ui) == null ? void 0 : _b.isPinned),
        windowPosition: ((_c = data.ui) == null ? void 0 : _c.windowPosition) ?? null
      },
      flags: {
        isAddingProducts: Boolean((_d = data.flags) == null ? void 0 : _d.isAddingProducts)
      },
      queue: {
        products: Array.isArray((_e = data.queue) == null ? void 0 : _e.products) ? data.queue.products.slice() : []
      },
      capturedProducts: Array.isArray(data.capturedProducts) ? data.capturedProducts.slice() : [],
      failed: {
        text: typeof ((_f = data.failed) == null ? void 0 : _f.text) === "string" ? data.failed.text : "",
        data: Array.isArray((_g = data.failed) == null ? void 0 : _g.data) ? data.failed.data.slice() : []
      },
      currentEntry: {
        person: String(((_h = data.currentEntry) == null ? void 0 : _h.person) || ""),
        qtyFromLine: String(((_i = data.currentEntry) == null ? void 0 : _i.qtyFromLine) || "1"),
        codeFromLine: String(((_j = data.currentEntry) == null ? void 0 : _j.codeFromLine) || "")
      }
    };
  }
  function saveAggregate(data) {
    try {
      setStorage(KEY, JSON.stringify(data));
    } catch (e) {
      log("error", `Failed to save ${KEY} to Storage`, e);
    }
  }
  function init() {
    migrateLocalStorageToGM();
    let raw = null;
    try {
      const rawStr = getStorage(KEY);
      raw = rawStr ? JSON.parse(rawStr) : null;
    } catch (e) {
      log("warn", `Failed to parse aggregate state ${KEY}`, e);
      raw = null;
    }
    const st = migrate(raw);
    currentState = st;
    saveAggregate(st);
    return st;
  }
  function get() {
    return currentState || null;
  }
  function getUI() {
    return (currentState == null ? void 0 : currentState.ui) || { isMinimized: false, isPinned: false, windowPosition: null };
  }
  function setUI(part) {
    const st = currentState || createEmptyState();
    st.ui = Object.assign({}, st.ui, part);
    currentState = st;
    saveAggregate(st);
  }
  function setFlags(part) {
    const st = currentState || createEmptyState();
    st.flags = Object.assign({}, st.flags, part);
    currentState = st;
    saveAggregate(st);
  }
  function setQueue(products) {
    const st = currentState || createEmptyState();
    st.queue = { products: Array.isArray(products) ? products.slice() : [] };
    currentState = st;
    saveAggregate(st);
  }
  function setCaptured(list) {
    const st = currentState || createEmptyState();
    st.capturedProducts = Array.isArray(list) ? list.slice() : [];
    currentState = st;
    saveAggregate(st);
  }
  function setFailed(text, data) {
    const st = currentState || createEmptyState();
    st.failed = {
      text: String(text || ""),
      data: Array.isArray(data) ? data.slice() : []
    };
    currentState = st;
    saveAggregate(st);
  }
  function setCurrentEntry(part) {
    const st = currentState || createEmptyState();
    st.currentEntry = Object.assign({}, st.currentEntry, part);
    currentState = st;
    saveAggregate(st);
  }
  function hardReset() {
    removeStorage(KEY);
    removeStorage("nv_log_level");
    if (typeof GM_deleteValue !== "undefined") {
      LEGACY_KEYS.forEach((k) => {
        try {
          GM_deleteValue(k);
        } catch (e) {
          log("warn", `Failed to delete GM legacy key ${k} on hard reset`, e);
        }
      });
    }
    const st = createEmptyState();
    currentState = st;
    saveAggregate(st);
  }
  function renderSummary(totalQty, totalValueNumber) {
    const summary = document.createElement("div");
    summary.className = "summary";
    const money = toMoney(totalValueNumber || 0);
    const spanQty = document.createElement("span");
    const strongQty = document.createElement("strong");
    strongQty.textContent = "Total unidades:";
    spanQty.appendChild(strongQty);
    spanQty.appendChild(document.createTextNode(" " + String(totalQty)));
    const spacer = document.createTextNode("   ");
    const spanVal = document.createElement("span");
    const strongVal = document.createElement("strong");
    strongVal.textContent = "Total estimado:";
    spanVal.appendChild(strongVal);
    spanVal.appendChild(document.createTextNode(" " + money));
    summary.appendChild(spanQty);
    summary.appendChild(spacer);
    summary.appendChild(spanVal);
    return summary;
  }
  function renderProductItem(p, index, labelOrOpts) {
    const o = typeof labelOrOpts === "string" ? { label: labelOrOpts } : labelOrOpts || {};
    const label = o.label || (o.type === "failed" ? "Fallido" : "Producto");
    const item = document.createElement("div");
    item.className = "productItem";
    const img = document.createElement("img");
    img.className = "thumb";
    img.loading = "lazy";
    img.decoding = "async";
    const safeImg = String(p.image || "").trim();
    img.src = safeImg.toLowerCase().startsWith("javascript:") ? "" : safeImg;
    img.alt = String(p.name || "");
    img.onerror = function() {
      this.style.visibility = "hidden";
    };
    item.appendChild(img);
    const right = document.createElement("div");
    item.appendChild(right);
    const pTitle = document.createElement("p");
    const strongTitle = document.createElement("strong");
    strongTitle.textContent = String(label) + " " + String(index) + ":";
    pTitle.appendChild(strongTitle);
    if (o.type === "failed" || /fallido/i.test(String(label))) {
      const small = document.createElement("small");
      small.style.color = "#c00";
      small.textContent = " no agregado al carrito";
      pTitle.appendChild(document.createTextNode(" "));
      pTitle.appendChild(small);
    }
    right.appendChild(pTitle);
    const pCode = document.createElement("p");
    const sCode = document.createElement("strong");
    sCode.textContent = "Codigo:";
    pCode.appendChild(sCode);
    pCode.appendChild(document.createTextNode(" " + String(p.code || "")));
    if (p.quantity && p.quantity > 1) {
      const sx = document.createElement("strong");
      sx.textContent = " X" + String(p.quantity);
      pCode.appendChild(document.createTextNode(" "));
      pCode.appendChild(sx);
    }
    right.appendChild(pCode);
    const pName = document.createElement("p");
    const sName = document.createElement("strong");
    sName.textContent = "Nombre:";
    pName.appendChild(sName);
    pName.appendChild(document.createTextNode(" " + String(p.name ?? "")));
    right.appendChild(pName);
    const pPerson = document.createElement("p");
    const sPerson = document.createElement("strong");
    sPerson.textContent = "Persona:";
    pPerson.appendChild(sPerson);
    pPerson.appendChild(document.createTextNode(" " + String(p.person ?? "")));
    right.appendChild(pPerson);
    const pPrice = document.createElement("p");
    const sPrice = document.createElement("strong");
    sPrice.textContent = "Precio:";
    pPrice.appendChild(sPrice);
    const priceFmt = p.price ? toMoney(parsePrice(p.price)) : "";
    const catFmt = p.catalogPrice ? toMoney(parsePrice(p.catalogPrice)) : "";
    pPrice.appendChild(document.createTextNode(" " + priceFmt));
    if (catFmt) {
      const smallCat = document.createElement("small");
      smallCat.textContent = `(Cat: ${catFmt})`;
      pPrice.appendChild(document.createTextNode(" "));
      pPrice.appendChild(smallCat);
    }
    right.appendChild(pPrice);
    if (p.category || p.offerType) {
      const pCat = document.createElement("p");
      const sCat = document.createElement("strong");
      sCat.textContent = "Categoria:";
      pCat.appendChild(sCat);
      pCat.appendChild(document.createTextNode(" " + String(p.category ?? "")));
      pCat.appendChild(document.createTextNode("  "));
      const sOff = document.createElement("strong");
      sOff.textContent = "Oferta:";
      pCat.appendChild(sOff);
      pCat.appendChild(document.createTextNode(" " + String(p.offerType ?? "")));
      right.appendChild(pCat);
    }
    return item;
  }
  async function renderCardToPNG(p, i = 1) {
    const PAD = 18, IMG = 120;
    const W = 1100, H = 520;
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Failed to get 2D context");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, H);
    const imgX = PAD, imgY = PAD;
    let imgRight = imgX + IMG, imgBottom = imgY + IMG;
    let drewImage = false;
    if (p.image) {
      try {
        const img = await loadImageBypassingCORS(p.image);
        ctx.drawImage(img, imgX, imgY, IMG, IMG);
        drewImage = true;
      } catch (e) {
        drewImage = false;
        log("debug", "Failed to render image to PNG canvas", e);
      }
    }
    if (!drewImage) {
      ctx.fillStyle = "#f3f3f3";
      ctx.fillRect(imgX, imgY, IMG, IMG);
      ctx.strokeStyle = "#d0d0d0";
      ctx.strokeRect(imgX + 0.5, imgY + 0.5, IMG - 1, IMG - 1);
      ctx.fillStyle = "#999";
      ctx.font = "14px Arial";
      ctx.fillText("sin imagen", imgX + 40, imgY + IMG / 2 + 5);
    }
    const X0 = imgX + IMG + 20;
    let tRight = X0;
    let y = PAD + 10;
    ctx.fillStyle = "#111";
    ctx.font = "bold 16px Arial";
    tRight = Math.max(tRight, X0 + drawLine(ctx, `Producto ${i}`, X0, y));
    y += 28;
    ctx.font = "bold 18px Arial";
    const qtyTxt = p.quantity > 1 ? `  X${p.quantity}` : "";
    tRight = Math.max(tRight, X0 + drawLine(ctx, `Código: ${p.code || ""}${qtyTxt}`, X0, y));
    y += 28;
    ctx.font = "16px Arial";
    const wrap1 = drawWrap(ctx, `Nombre: ${p.name || ""}`, X0, y, W - X0 - PAD, 20);
    y = wrap1.endY;
    tRight = Math.max(tRight, X0 + wrap1.maxWidthUsed);
    y += 28;
    ctx.font = "16px Arial";
    const wrapP = drawWrap(ctx, `Persona: ${p.person || ""}`, X0, y, W - X0 - PAD, 20);
    y = wrapP.endY;
    tRight = Math.max(tRight, X0 + wrapP.maxWidthUsed);
    y += 28;
    const priceN = parsePrice(p.price), catN = parsePrice(p.catalogPrice);
    ctx.font = "16px Arial";
    const priceLine = `Precio: ${priceN ? toMoney(priceN) : ""}${catN ? `  (Cat: ${toMoney(catN)})` : ""}`;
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
    const out = document.createElement("canvas");
    out.width = Math.max(1, Math.round(sw));
    out.height = Math.max(1, Math.round(sh));
    const octx = out.getContext("2d");
    if (!octx) throw new Error("Failed to get 2D context");
    octx.fillStyle = "#ffffff";
    octx.fillRect(0, 0, out.width, out.height);
    octx.drawImage(canvas, sx, sy, sw, sh, 0, 0, out.width, out.height);
    octx.strokeStyle = "#e6e6e6";
    octx.strokeRect(0.5, 0.5, out.width - 1, out.height - 1);
    return out.toDataURL("image/png");
  }
  async function openPrintableDoc(productMap) {
    var _a;
    let totalQty = 0;
    let totalValue = 0;
    productMap.forEach((p) => {
      const q = p.quantity || 1;
      const priceN = parsePrice(p.price);
      totalQty += q;
      totalValue += (priceN || 0) * q;
    });
    const norm = (s) => String(s || "").trim().replace(/\s+/g, " ");
    const allCaptured = ((_a = get()) == null ? void 0 : _a.capturedProducts) || [];
    const groups = /* @__PURE__ */ new Map();
    allCaptured.forEach((p) => {
      const pname = norm(p.person);
      const key = pname || "(Sin nombre)";
      if (!groups.has(key)) groups.set(key, { name: pname || "(Sin nombre)", items: /* @__PURE__ */ new Map(), units: 0, value: 0 });
      const g = groups.get(key);
      const code = p.code || "N/A";
      const q = Number(p.quantity || 1);
      const v = (parsePrice(p.price) || 0) * q;
      const prev = g.items.get(code) || { ...p, quantity: 0, person: pname };
      prev.quantity += q;
      if (!prev.name) prev.name = p.name;
      if (!prev.price) prev.price = p.price;
      if (!prev.catalogPrice) prev.catalogPrice = p.catalogPrice;
      if (!prev.image) prev.image = p.image;
      prev.person = pname;
      g.items.set(code, prev);
      g.units += q;
      g.value += v;
    });
    const perPersonList = Array.from(groups.values()).filter((g) => g.name && g.name !== "(Sin nombre)").sort((a, b) => (a.name || "").localeCompare(b.name || "")).map((g) => ({ name: g.name, units: g.units, value: g.value }));
    const buildCardHTML = async (p, idx) => {
      const price = p.price ? toMoney(parsePrice(p.price)) : "";
      const cat = p.catalogPrice ? toMoney(parsePrice(p.catalogPrice)) : "";
      const jpgSrc = p.image ? await toJPEGDataURL(p.image, 88, 88, { scale: 1.8, quality: 0.92 }) : "";
      return `
<div class="card" style="display:grid;grid-template-columns:88px 1fr;gap:8px;padding:8px;border:1px solid #e5e5e5;border-radius:10px;box-shadow:0 2px 6px rgba(0,0,0,.06);background:#fff;">
  <img src="${jpgSrc}" width="88" height="88" onerror="this.style.visibility='hidden'"
       style="width:88px;height:88px;object-fit:cover;border-radius:8px;border:1px solid #ddd;background:#fff;">
  <div>
    <p style="margin:0;line-height:1.15;font-size:13px;">
      <strong>Producto ${idx}</strong> – <strong>Código:</strong> ${p.code || ""} ${p.quantity > 1 ? `<strong>X${p.quantity}</strong>` : ""}
      <br><strong>Nombre:</strong> ${p.name || ""}
      <br><strong>Precio:</strong> ${price} ${cat ? `<small>(Cat: ${cat})</small>` : ""}
    </p>
  </div>
</div>`;
    };
    let bodyGridHTML = "";
    if (groups.size > 0) {
      const orderedGroups = Array.from(groups.values()).sort((a, b) => (a.name || "").localeCompare(b.name || ""));
      const sections = await Promise.all(orderedGroups.map(async (g) => {
        const itemsArr = Array.from(g.items.values());
        const cards = await Promise.all(itemsArr.map((p, i) => buildCardHTML(p, i + 1)));
        return `
<section class="person-section" style="margin:12px 0 8px 0;">
  <p class="person-h" style="margin:0 0 6px 0;line-height:1.15;font-size:14px;font-weight:700;">
    ${g.name} – ${g.units} und – ${toMoney(g.value)}
  </p>
  <div class="grid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:8px;">
    ${cards.join("\n")}
  </div>
</section>`;
      }));
      bodyGridHTML = sections.join("\n");
    } else {
      const itemsArr = Array.from(productMap.values());
      const cards = await Promise.all(itemsArr.map((p, i) => buildCardHTML(p, i + 1)));
      bodyGridHTML = `<div class="grid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:8px;">${cards.join("\n")}</div>`;
    }
    const perPersonHTML = perPersonList.length ? `
    <div class="perperson" style="margin:6px 0 8px 0;font-size:13px;">
      <p style="margin:0;line-height:1.15;"><strong>Totales por persona:</strong></p>
      ${perPersonList.map((x) => `
        <p style="margin:0;line-height:1.15;">• <span class="pp-name">${x.name}</span> – ${x.units} und – ${toMoney(x.value)}</p>
      `).join("")}
    </div>` : "";
    const html = `<!doctype html>
<html lang="es"><head><meta charset="utf-8">
<title>Productos capturados</title>
<style>
html,body,div,section,p,ul,li{margin:0;padding:0}
*{box-sizing:border-box}
body{font-family:Arial,Helvetica,sans-serif;margin:16px;background:#fafafa;color:#222;line-height:1.15}
.header{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:8px;flex-wrap:wrap}
.header .btn{padding:6px 10px;border-radius:8px;border:1px solid #ccc;background:#fff;cursor:pointer}
.summary{margin:4px 0 8px 0;font-size:13px}
@media print {.header{display:none}}
</style></head>
<body>
  <div class="header">
    <div><strong>Productos capturados</strong></div>
    <div>
      <button class="btn" id="copy">Copiar todo</button>
      <button class="btn" onclick="window.print()">Imprimir / PDF</button>
    </div>
  </div>
  <div id="content">
    <div class="summary">
      <p style="margin:0;line-height:1.15;">
        <strong>Total unidades:</strong> ${totalQty}
        &nbsp;&nbsp;
        <strong>Total estimado:</strong> ${toMoney(totalValue)}
      </p>
    </div>
    ${perPersonHTML}
    ${bodyGridHTML}
  </div>
  <script>
    (function(){
      const btn = document.getElementById('copy');
      btn.addEventListener('click', () => {
        try{
          const sel = window.getSelection();
          const range = document.createRange();
          range.selectNodeContents(document.getElementById('content'));
          sel.removeAllRanges(); sel.addRange(range);
          const ok = document.execCommand('copy');
          if (!ok) throw new Error('copy falló');
          alert('Copiado. Ahora pégalo en Google Docs (Ctrl+V).');
        } catch(e) {
          alert('No se pudo copiar automáticamente. Selecciona el contenido y copia (Ctrl+C).');
        }
      });
    })();
  <\/script>
</body></html>`;
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank", "noopener,noreferrer");
  }
  async function openDocsPNG(productMap) {
    const promises = Array.from(productMap.values()).map(async (p, i) => {
      try {
        const dataURL = await renderCardToPNG(p, i + 1);
        return `<img src="${dataURL}" style="max-width:100%;display:block;margin:10px 0;border:1px solid #eee;border-radius:8px">`;
      } catch (e) {
        log("error", "PNG embed fail", { code: p.code, e });
        return `<div style="padding:12px;border:1px solid #eee;border-radius:8px;background:#fafafa">Sin imagen (no compatible)</div>`;
      }
    });
    const imgs = await Promise.all(promises);
    const html = `<!doctype html>
<html lang="es"><head><meta charset="utf-8">
<title>Docs – PNG incrustado (recortado)</title>
<style>
  body{font-family:Arial,Helvetica,sans-serif;margin:24px;background:#fff;color:#222}
  .header{display:flex;gap:8px;align-items:center;margin-bottom:12px}
  .btn{padding:8px 12px;border-radius:8px;border:1px solid #ccc;background:#fff;cursor:pointer}
  @media print {.header{display:none}}
</style></head>
<body>
  <div class="header">
    <button class="btn" id="copy">Copiar todo</button>
    <button class="btn" onclick="window.print()">Imprimir / PDF</button>
  </div>
  <div id="content">
    ${imgs.join("\n")}
  </div>
  <script>
    (function(){
      const btn = document.getElementById('copy');
      btn.addEventListener('click', async () => {
        try{
          const sel = window.getSelection();
          const range = document.createRange();
          range.selectNodeContents(document.getElementById('content'));
          sel.removeAllRanges(); sel.addRange(range);
          const ok = document.execCommand('copy');
          if (!ok) throw new Error('execCommand(copy) falló');
          alert('Copiado. Ahora pégalo en Google Docs (Ctrl+V).');
        } catch(e) {
          alert('No se pudo copiar automáticamente. Selecciona todo (Ctrl+A) y luego copia (Ctrl+C).');
        }
      });
    })();
  <\/script>
</body></html>`;
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank", "noopener,noreferrer");
  }
  function openSubtotalsTable(productMap) {
    const groups = /* @__PURE__ */ new Map();
    let globalTotal = 0;
    let globalQty = 0;
    productMap.forEach((p) => {
      const person = String(p.person || "(Sin nombre)").trim();
      const q = Number(p.quantity || 1);
      const v = (parsePrice(p.price) || 0) * q;
      if (!groups.has(person)) groups.set(person, { name: person, units: 0, value: 0 });
      const g = groups.get(person);
      g.units += q;
      g.value += v;
      globalQty += q;
      globalTotal += v;
    });
    const sortedGroups = Array.from(groups.values()).sort((a, b) => a.name.localeCompare(b.name));
    const rows = sortedGroups.map((g) => `
      <tr>
        <td style="padding:8px; border:1px solid #ccc;">${g.name}</td>
        <td style="padding:8px; border:1px solid #ccc; text-align:center;">${g.units}</td>
        <td style="padding:8px; border:1px solid #ccc; text-align:right;">${toMoney(g.value)}</td>
      </tr>
    `).join("");
    const html = `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><title>Tabla de Subtotales</title>
<style>
  body{font-family:Arial,sans-serif;margin:24px;background:#fff;color:#222}
  table { border-collapse: collapse; width: 100%; max-width: 600px; margin-bottom: 20px; }
  th { background-color: #f5f5f5; padding: 10px; border: 1px solid #ccc; text-align: left; }
  .header{display:flex;gap:8px;align-items:center;margin-bottom:12px}
  .btn{padding:8px 12px;border-radius:8px;border:1px solid #ccc;background:#fff;cursor:pointer}
</style></head>
<body>
  <div class="header">
    <button class="btn" id="copyBtn">Copiar Tabla</button>
    <button class="btn" onclick="window.close()">Cerrar</button>
  </div>
  <table id="subtotalsTable">
    <thead><tr><th>Persona</th><th style="text-align:center;">Unidades</th><th style="text-align:right;">Subtotal</th></tr></thead>
    <tbody>${rows}</tbody>
    <tfoot><tr style="font-weight:bold; background-color:#f9f9f9;">
      <td style="padding:8px; border:1px solid #ccc;">TOTAL</td>
      <td style="padding:8px; border:1px solid #ccc; text-align:center;">${globalQty}</td>
      <td style="padding:8px; border:1px solid #ccc; text-align:right;">${toMoney(globalTotal)}</td>
    </tr></tfoot>
  </table>
  <script>
    document.getElementById('copyBtn').addEventListener('click', () => {
      try { const sel = window.getSelection(); const range = document.createRange(); range.selectNodeContents(document.getElementById('subtotalsTable')); sel.removeAllRanges(); sel.addRange(range); document.execCommand('copy'); alert('Tabla copiada al portapapeles. Pégala en Excel o Docs.'); } catch (e) { alert('Error al copiar.'); }
    });
  <\/script>
</body></html>`;
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank", "noopener,noreferrer");
  }
  function exportBackup(stateData) {
    const json = JSON.stringify(stateData, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `novaventa-backup-${(/* @__PURE__ */ new Date()).toISOString().replace(/[:.]/g, "-")}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 100);
  }
  async function openFailedReport(productMap) {
    let totalQty = 0;
    const groups = /* @__PURE__ */ new Map();
    productMap.forEach((p) => {
      totalQty += Number(p.quantity || 1);
      const pname = String(p.person || "").trim().replace(/\s+/g, " ") || "(Sin nombre)";
      if (!groups.has(pname)) groups.set(pname, { name: pname, items: [] });
      groups.get(pname).items.push(p);
    });
    const buildCardHTML = async (p) => {
      const jpgSrc = p.image ? await toJPEGDataURL(p.image, 88, 88, { scale: 1.8, quality: 0.92 }) : "";
      return `
<div class="card" style="display:grid;grid-template-columns:88px 1fr;gap:8px;padding:8px;border:1px solid #f5c6c6;border-radius:10px;background:#fffafA;">
  <img src="${jpgSrc}" width="88" height="88" onerror="this.style.visibility='hidden'"
       style="width:88px;height:88px;object-fit:cover;border-radius:8px;border:1px solid #fcc;background:#fff;">
  <div>
    <p style="margin:0;line-height:1.15;font-size:13px;color:#333;">
      <strong>Código:</strong> ${p.code || ""} ${p.quantity > 1 ? `<strong style="color:#c00">X${p.quantity}</strong>` : ""}
      <br><strong>Nombre:</strong> ${p.name || ""}
      <br><span style="display:inline-block;margin-top:4px;padding:2px 6px;background:#fee;color:#c00;border-radius:4px;font-size:11px;font-weight:bold;">Agotado / No disponible</span>
    </p>
  </div>
</div>`;
    };
    let bodyGridHTML = "";
    if (groups.size > 0 && Array.from(groups.keys()).some((k) => k !== "(Sin nombre)")) {
      const orderedGroups = Array.from(groups.values()).sort((a, b) => a.name.localeCompare(b.name));
      const sections = await Promise.all(orderedGroups.map(async (g) => {
        const cards = await Promise.all(g.items.map((p) => buildCardHTML(p)));
        return `
<section class="person-section" style="margin:12px 0 8px 0;">
  <p class="person-h" style="margin:0 0 6px 0;line-height:1.15;font-size:14px;font-weight:700;color:#c00;">${g.name}</p>
  <div class="grid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:8px;">${cards.join("\n")}</div>
</section>`;
      }));
      bodyGridHTML = sections.join("\n");
    } else {
      const itemsArr = Array.from(productMap.values());
      const cards = await Promise.all(itemsArr.map((p) => buildCardHTML(p)));
      bodyGridHTML = `<div class="grid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:8px;">${cards.join("\n")}</div>`;
    }
    const html = `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><title>Reporte de Agotados</title>
<style>
html,body,div,section,p{margin:0;padding:0} *{box-sizing:border-box}
body{font-family:Arial,sans-serif;margin:16px;background:#fafafa;color:#222;line-height:1.15}
.header{display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;gap:8px;flex-wrap:wrap}
.header .btn{padding:6px 10px;border-radius:8px;border:1px solid #ccc;background:#fff;cursor:pointer}
@media print {.header{display:none}}
</style></head><body>
  <div class="header">
    <div><strong style="color:#c00;font-size:18px;">Reporte de Productos Agotados</strong></div>
    <div><button class="btn" id="copy">Copiar para WhatsApp/Docs</button></div>
  </div>
  <div id="content"><p style="margin-bottom:12px;font-size:14px;"><strong>Total de productos no disponibles:</strong> ${totalQty}</p>${bodyGridHTML}</div>
  <script>document.getElementById('copy').addEventListener('click', () => { try{ const sel = window.getSelection(); const range = document.createRange(); range.selectNodeContents(document.getElementById('content')); sel.removeAllRanges(); sel.addRange(range); document.execCommand('copy'); alert('Copiado. Ahora pégalo en WhatsApp o Docs.'); } catch(e) { alert('Error al copiar.'); } });<\/script>
</body></html>`;
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank", "noopener,noreferrer");
  }
  let isDragging = false;
  let offsetX, offsetY;
  let isResizing = false;
  let appCallbacks$1 = {};
  function onMouseDown(e) {
    if (e.target.id === "resizeHandle") return;
    isDragging = true;
    const div = document.getElementById("productsInputContainer");
    if (!div) return;
    offsetX = e.clientX - div.getBoundingClientRect().left;
    offsetY = e.clientY - div.getBoundingClientRect().top;
    document.addEventListener("mousemove", onMouseMove);
    document.addEventListener("mouseup", onMouseUp);
  }
  function onMouseMove(e) {
    const div = document.getElementById("productsInputContainer");
    if (!div) return;
    if (isDragging) {
      const isPinned = getUI().isPinned;
      const scrollX = isPinned ? window.scrollX : 0;
      const scrollY = isPinned ? window.scrollY : 0;
      div.style.left = e.clientX - offsetX + scrollX + "px";
      div.style.top = e.clientY - offsetY + scrollY + "px";
    } else if (isResizing) {
      div.style.width = e.clientX - div.getBoundingClientRect().left + "px";
      div.style.height = e.clientY - div.getBoundingClientRect().top + "px";
    }
  }
  function onMouseUp() {
    isDragging = false;
    isResizing = false;
    document.removeEventListener("mousemove", onMouseMove);
    document.removeEventListener("mouseup", onMouseUp);
    const div = document.getElementById("productsInputContainer");
    if (!div) return;
    setUI({ windowPosition: { left: div.style.left, top: div.style.top, width: div.style.width, height: div.style.height } });
  }
  function onResizeMouseDown(e) {
    isResizing = true;
    e.preventDefault();
    document.addEventListener("mousemove", onMouseMove);
    document.addEventListener("mouseup", onMouseUp);
  }
  function minimizeWindow() {
    const div = document.getElementById("productsInputContainer");
    const minimizedBar = document.getElementById("minimizedBar");
    if (!div || !minimizedBar) return;
    div.style.display = "none";
    minimizedBar.style.display = "block";
    setUI({ isMinimized: true });
  }
  function restoreWindow(callbacks) {
    const div = document.getElementById("productsInputContainer");
    const minimizedBar = document.getElementById("minimizedBar");
    if (!div || !minimizedBar) {
      setUI({ isMinimized: false });
      injectUI(callbacks);
      return;
    }
    div.style.display = "flex";
    minimizedBar.style.display = "none";
    setUI({ isMinimized: false });
  }
  function togglePin() {
    const div = document.getElementById("productsInputContainer");
    const pinButton = document.getElementById("pinButton");
    if (!div || !pinButton) return;
    const isPinned = !getUI().isPinned;
    const rect = div.getBoundingClientRect();
    if (isPinned) {
      div.style.position = "absolute";
      div.style.top = rect.top + window.scrollY + "px";
      div.style.left = rect.left + window.scrollX + "px";
    } else {
      div.style.position = "fixed";
      div.style.top = rect.top + "px";
      div.style.left = rect.left + "px";
    }
    pinButton.textContent = isPinned ? "Desfijar" : "Fijar";
    setUI({ isPinned, windowPosition: { left: div.style.left, top: div.style.top, width: div.style.width, height: div.style.height } });
  }
  function ensureMinimizedBar(callbacks) {
    let minimizedBar = document.getElementById("minimizedBar");
    const isMin = getUI().isMinimized;
    if (!minimizedBar) {
      minimizedBar = document.createElement("div");
      minimizedBar.id = "minimizedBar";
      minimizedBar.textContent = "Abrir panel de productos";
      minimizedBar.addEventListener("click", () => restoreWindow(callbacks));
      Object.assign(minimizedBar.style, {
        position: "fixed",
        bottom: "10px",
        left: "10px",
        backgroundColor: "#4CAF50",
        color: "#fff",
        padding: "10px",
        boxShadow: "0 0 10px rgba(0,0,0,0.2)",
        zIndex: "2147483647",
        cursor: "pointer",
        borderRadius: "5px",
        fontFamily: "Arial, sans-serif",
        display: isMin ? "block" : "none"
      });
      (document.body || document.documentElement).prepend(minimizedBar);
    } else {
      minimizedBar.style.display = isMin ? "block" : "none";
    }
  }
  function setCooldown(message, ms = 1500, onSkip = null) {
    const bar = document.getElementById("nvCooldown");
    if (!bar) return;
    bar.replaceChildren();
    const span = document.createElement("span");
    span.textContent = String(message || "");
    bar.appendChild(span);
    if (onSkip) {
      const sp = document.createElement("span");
      sp.textContent = "  ";
      bar.appendChild(sp);
      const btn = document.createElement("button");
      btn.textContent = "Saltar y continuar";
      btn.style.marginLeft = "6px";
      btn.addEventListener("click", onSkip);
      bar.appendChild(btn);
    }
    const timerSpan = document.createElement("span");
    timerSpan.style.marginLeft = "6px";
    bar.appendChild(timerSpan);
    bar.style.display = "block";
    const t0 = Date.now();
    if (window.__nvCooldownTimer) clearInterval(window.__nvCooldownTimer);
    window.__nvCooldownTimer = window.setInterval(() => {
      const left = Math.max(0, ms - (Date.now() - t0));
      timerSpan.textContent = ` (reintento en ${Math.ceil(left / 1e3)}s)`;
      if (left <= 0) clearInterval(window.__nvCooldownTimer);
    }, 200);
  }
  function hideCooldown() {
    const bar = document.getElementById("nvCooldown");
    if (bar) {
      bar.style.display = "none";
      bar.replaceChildren();
    }
    if (window.__nvCooldownTimer) {
      clearInterval(window.__nvCooldownTimer);
      window.__nvCooldownTimer = null;
    }
  }
  function injectUI(callbacks) {
    appCallbacks$1 = callbacks || {};
    try {
      window.__nvUiObserverPaused = true;
    } catch (e) {
      log("debug", "Failed to pause observer", e);
    }
    if (document.getElementById("productsInputContainer")) {
      ensureMinimizedBar(callbacks);
      const st2 = get();
      const isAdding = !!(st2 == null ? void 0 : st2.flags.isAddingProducts);
      const ta = document.getElementById("productsInput");
      if (ta) {
        ta.disabled = isAdding;
        if (document.activeElement !== ta) ta.value = ((st2 == null ? void 0 : st2.queue.products) || []).join("\n");
      }
      const startBtn = document.getElementById("startAdding");
      if (startBtn) startBtn.style.display = isAdding ? "none" : "block";
      const stopBtn2 = document.getElementById("stopAdding");
      if (stopBtn2) stopBtn2.style.display = isAdding ? "block" : "none";
      setTimeout(() => {
        try {
          window.__nvUiObserverPaused = false;
        } catch (e) {
          log("debug", "Failed to unpause observer", e);
        }
      }, 0);
      return;
    }
    ensureMinimizedBar(callbacks);
    const st = get();
    const uiSt = st.ui || {};
    const div = document.createElement("div");
    div.id = "productsInputContainer";
    div.style.display = uiSt.isMinimized ? "none" : "flex";
    div.style.position = uiSt.isPinned ? "absolute" : "fixed";
    div.style.top = "100px";
    div.style.left = "100px";
    div.style.width = "380px";
    div.style.minWidth = "300px";
    div.style.minHeight = "220px";
    div.style.backgroundColor = "#f1f1f1";
    div.style.boxShadow = "0 0 15px rgba(0,0,0,.3)";
    div.style.zIndex = "2147483647";
    div.style.borderRadius = "10px";
    div.style.overflow = "hidden";
    div.style.flexDirection = "column";
    if (uiSt.windowPosition) {
      if (uiSt.windowPosition.left) div.style.left = uiSt.windowPosition.left;
      if (uiSt.windowPosition.top) div.style.top = uiSt.windowPosition.top;
      if (uiSt.windowPosition.width) div.style.width = uiSt.windowPosition.width;
      if (uiSt.windowPosition.height) div.style.height = uiSt.windowPosition.height;
    }
    const titleBar = document.createElement("div");
    titleBar.className = "titleBar";
    const title = document.createElement("span");
    title.className = "title";
    title.textContent = "Automatizacion de Pedidos";
    titleBar.appendChild(title);
    const titleButtons = document.createElement("div");
    titleButtons.className = "buttons";
    const pinButton = document.createElement("button");
    pinButton.id = "pinButton";
    pinButton.textContent = uiSt.isPinned ? "Desfijar" : "Fijar";
    pinButton.addEventListener("click", togglePin);
    titleButtons.appendChild(pinButton);
    const minimizeButton = document.createElement("button");
    minimizeButton.textContent = "Minimizar";
    minimizeButton.addEventListener("click", minimizeWindow);
    titleButtons.appendChild(minimizeButton);
    try {
      const logButton = document.createElement("button");
      logButton.id = "nvLogButton";
      const refresh = () => {
        logButton.textContent = String(getLogLevel()).toLowerCase() === "debug" ? "Depurar" : "Registro";
      };
      refresh();
      logButton.addEventListener("click", () => {
        setLogLevel(String(getLogLevel()).toLowerCase() === "debug" ? "info" : "debug");
        refresh();
      });
      titleButtons.appendChild(logButton);
    } catch (e) {
      log("warn", "Failed to render log button", e);
    }
    const exportBtn = document.createElement("button");
    exportBtn.textContent = "Exportar";
    exportBtn.title = "Exportar historial y configuracion a JSON";
    exportBtn.addEventListener("click", () => {
      exportBackup(get());
    });
    titleButtons.appendChild(exportBtn);
    const hardResetBtn = document.createElement("button");
    hardResetBtn.textContent = "Reset";
    hardResetBtn.title = "Borrar todo el historial y configuracion";
    hardResetBtn.addEventListener("click", () => {
      if (confirm("¿Estas seguro de borrar TODO el historial de productos y la configuracion? Esta accion no se puede deshacer.")) {
        hardReset();
        window.location.reload();
      }
    });
    titleButtons.appendChild(hardResetBtn);
    titleBar.appendChild(titleButtons);
    titleBar.addEventListener("mousedown", onMouseDown);
    div.appendChild(titleBar);
    const contentContainer = document.createElement("div");
    contentContainer.className = "content";
    const innerContainer = document.createElement("div");
    innerContainer.className = "innerContainer";
    const textareaLabel = document.createElement("label");
    textareaLabel.textContent = "Lista de productos (codigo[-cantidad] persona):";
    innerContainer.appendChild(textareaLabel);
    const textarea = document.createElement("textarea");
    textarea.id = "productsInput";
    textarea.rows = 6;
    textarea.value = (st.queue.products || []).join("\n");
    textarea.disabled = !!st.flags.isAddingProducts;
    innerContainer.appendChild(textarea);
    const actionButtonsRow = document.createElement("div");
    actionButtonsRow.style.display = "flex";
    actionButtonsRow.style.gap = "8px";
    actionButtonsRow.style.marginTop = "10px";
    const btn = document.createElement("button");
    btn.id = "startAdding";
    btn.className = "actionButton";
    btn.textContent = "Agregar productos";
    btn.style.marginTop = "0";
    btn.style.display = st.flags.isAddingProducts ? "none" : "block";
    const stopBtn = document.createElement("button");
    stopBtn.id = "stopAdding";
    stopBtn.className = "actionButton";
    stopBtn.textContent = "Detener automatización";
    stopBtn.style.marginTop = "0";
    stopBtn.style.backgroundColor = "#d32f2f";
    stopBtn.style.display = st.flags.isAddingProducts ? "block" : "none";
    actionButtonsRow.appendChild(btn);
    actionButtonsRow.appendChild(stopBtn);
    innerContainer.appendChild(actionButtonsRow);
    const clearFailedBtn = document.createElement("button");
    clearFailedBtn.id = "clearFailedProducts";
    clearFailedBtn.className = "actionButton";
    clearFailedBtn.textContent = "Limpiar productos fallidos";
    innerContainer.appendChild(clearFailedBtn);
    const cooldownBar = document.createElement("div");
    cooldownBar.id = "nvCooldown";
    cooldownBar.style.display = "none";
    innerContainer.appendChild(cooldownBar);
    const failedProductsDiv = document.createElement("div");
    failedProductsDiv.id = "failedProductsContainer";
    failedProductsDiv.className = "productsContainer";
    const h3 = document.createElement("h3");
    h3.textContent = "Productos fallidos:";
    failedProductsDiv.appendChild(h3);
    const details = document.createElement("div");
    details.id = "failedProductsDetails";
    failedProductsDiv.appendChild(details);
    innerContainer.appendChild(failedProductsDiv);
    contentContainer.appendChild(innerContainer);
    const capturedProductsPanel = document.createElement("div");
    capturedProductsPanel.id = "capturedProductsPanel";
    const clearCapturedBtn = document.createElement("button");
    clearCapturedBtn.id = "clearCapturedProducts";
    clearCapturedBtn.className = "actionButton";
    clearCapturedBtn.textContent = "Limpiar productos capturados";
    capturedProductsPanel.appendChild(clearCapturedBtn);
    const capturedProductsDiv = document.createElement("div");
    capturedProductsDiv.id = "capturedProductsContainer";
    capturedProductsDiv.className = "productsContainer";
    capturedProductsPanel.appendChild(capturedProductsDiv);
    contentContainer.appendChild(capturedProductsPanel);
    div.appendChild(contentContainer);
    const resizeHandle = document.createElement("div");
    resizeHandle.id = "resizeHandle";
    resizeHandle.addEventListener("mousedown", onResizeMouseDown);
    div.appendChild(resizeHandle);
    (document.body || document.documentElement).prepend(div);
    btn.addEventListener("click", () => {
      var _a;
      return (_a = callbacks.onStartAdding) == null ? void 0 : _a.call(callbacks, textarea.value);
    });
    stopBtn.addEventListener("click", () => {
      var _a;
      return (_a = callbacks.onStopAdding) == null ? void 0 : _a.call(callbacks);
    });
    clearFailedBtn.addEventListener("click", () => {
      var _a;
      return (_a = callbacks.onClearFailed) == null ? void 0 : _a.call(callbacks);
    });
    clearCapturedBtn.addEventListener("click", () => {
      var _a;
      return (_a = callbacks.onClearCaptured) == null ? void 0 : _a.call(callbacks);
    });
    if (callbacks.onInit) callbacks.onInit();
    setTimeout(() => {
      try {
        window.__nvUiObserverPaused = false;
      } catch (e) {
        log("debug", "Failed to unpause observer", e);
      }
    }, 0);
  }
  function showCapturedProducts() {
    const capturedProductsDiv = document.getElementById("capturedProductsContainer");
    if (!capturedProductsDiv) return;
    let capturedProducts = get().capturedProducts.slice();
    if (capturedProducts.length === 0) {
      capturedProductsDiv.textContent = "";
      const p = document.createElement("p");
      p.textContent = "No hay productos capturados.";
      capturedProductsDiv.appendChild(p);
      return;
    }
    const controls = document.createElement("div");
    controls.style.display = "flex";
    controls.style.flexWrap = "wrap";
    controls.style.gap = "8px";
    controls.style.margin = "0 0 10px 0";
    const sortSelect = document.createElement("select");
    [
      { value: "", text: "Ordenar..." },
      { value: "name", text: "Nombre (A-Z)" },
      { value: "price", text: "Precio (asc)" },
      { value: "price_desc", text: "Precio (desc)" }
    ].forEach((o) => {
      const op = document.createElement("option");
      op.value = o.value;
      op.textContent = o.text;
      sortSelect.appendChild(op);
    });
    sortSelect.onchange = () => {
      const val = sortSelect.value;
      if (val === "name") capturedProducts.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
      if (val === "price") capturedProducts.sort((a, b) => parsePrice(a.price) - parsePrice(b.price));
      if (val === "price_desc") capturedProducts.sort((a, b) => parsePrice(b.price) - parsePrice(a.price));
      setCaptured(capturedProducts);
      showCapturedProducts();
    };
    controls.appendChild(sortSelect);
    const btnDocs = document.createElement("button");
    btnDocs.className = "actionButton";
    btnDocs.textContent = "Abrir vista para Docs (HTML)";
    btnDocs.onclick = () => {
      openPrintableDoc(dedupeProducts(capturedProducts));
    };
    controls.appendChild(btnDocs);
    const btnDocsPNG = document.createElement("button");
    btnDocsPNG.className = "actionButton";
    btnDocsPNG.textContent = "Copiar para Docs (PNG)";
    btnDocsPNG.onclick = async () => {
      await openDocsPNG(dedupeProducts(capturedProducts));
    };
    controls.appendChild(btnDocsPNG);
    const btnSubtotals = document.createElement("button");
    btnSubtotals.className = "actionButton";
    btnSubtotals.textContent = "Tabla de Subtotales";
    btnSubtotals.onclick = () => {
      openSubtotalsTable(dedupeProducts(capturedProducts, { perPerson: true }));
    };
    controls.appendChild(btnSubtotals);
    const btnRetry = document.createElement("button");
    btnRetry.className = "actionButton";
    btnRetry.textContent = "Reintentar fallidos → cola";
    btnRetry.onclick = () => {
      const st = get();
      const failed = (st.failed.text || "").trim();
      if (!failed) return alert("No hay fallidos");
      const arr = failed.split("\n").filter(Boolean);
      setQueue([...arr, ...st.queue.products]);
      setFailed("", []);
      alert(`Reinyectados ${arr.length} productos a la cola`);
      showFailedProductsDetails();
    };
    controls.appendChild(btnRetry);
    const btnCapture = document.createElement("button");
    btnCapture.className = "actionButton";
    btnCapture.textContent = "Capturar productos visibles";
    if (appCallbacks$1 && appCallbacks$1.onCaptureVisible) btnCapture.onclick = appCallbacks$1.onCaptureVisible;
    controls.appendChild(btnCapture);
    capturedProductsDiv.replaceChildren();
    capturedProductsDiv.appendChild(controls);
    const productMap = dedupeProducts(capturedProducts, { perPerson: true });
    let totalQty = 0;
    let totalValue = 0;
    productMap.forEach((p) => {
      totalQty += p.quantity;
      totalValue += parsePrice(p.price) * p.quantity;
    });
    const frag = document.createDocumentFragment();
    frag.appendChild(renderSummary(totalQty, totalValue));
    let index = 1;
    productMap.forEach((product) => {
      frag.appendChild(renderProductItem(product, index++, "Producto"));
    });
    capturedProductsDiv.appendChild(frag);
  }
  function showFailedProductsDetails() {
    const container = document.getElementById("failedProductsContainer");
    if (!container) return;
    let details = get().failed.data.slice();
    container.replaceChildren();
    const h3 = document.createElement("h3");
    h3.textContent = "Productos fallidos:";
    container.appendChild(h3);
    const controls = document.createElement("div");
    controls.style.display = "flex";
    controls.style.flexWrap = "wrap";
    controls.style.gap = "8px";
    controls.style.margin = "0 0 10px 0";
    const sortSelect = document.createElement("select");
    [
      { value: "", text: "Ordenar..." },
      { value: "name", text: "Nombre (A-Z)" },
      { value: "price", text: "Precio (asc)" },
      { value: "price_desc", text: "Precio (desc)" }
    ].forEach((o) => {
      const op = document.createElement("option");
      op.value = o.value;
      op.textContent = o.text;
      sortSelect.appendChild(op);
    });
    controls.appendChild(sortSelect);
    container.appendChild(controls);
    const btnReport = document.createElement("button");
    btnReport.className = "actionButton";
    btnReport.textContent = "Generar Reporte de Agotados";
    btnReport.onclick = async () => {
      if (openFailedReport) {
        btnReport.textContent = "Generando...";
        await openFailedReport(dedupeProducts(details, { perPerson: true }));
        btnReport.textContent = "Generar Reporte de Agotados";
      }
    };
    controls.appendChild(btnReport);
    const detailsDiv = document.createElement("div");
    detailsDiv.id = "failedProductsDetails";
    container.appendChild(detailsDiv);
    try {
      sortSelect.onchange = () => {
        const val = sortSelect.value;
        let data = get().failed.data.slice();
        if (val === "name") data.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
        if (val === "price") data.sort((a, b) => (parsePrice(a.price) || 0) - (parsePrice(b.price) || 0));
        if (val === "price_desc") data.sort((a, b) => (parsePrice(b.price) || 0) - (parsePrice(a.price) || 0));
        setFailed(get().failed.text, data);
        showFailedProductsDetails();
      };
    } catch (e) {
      log("warn", "Failed to bind failed products sort logic", e);
    }
    if (!details || details.length === 0) {
      detailsDiv.innerHTML = '<p style="margin:6px 0;color:#666;font-size:13px">No hay productos fallidos.</p>';
      return;
    }
    const productMap = dedupeProducts(details, { perPerson: true });
    let totalQty = 0;
    let totalValue = 0;
    productMap.forEach((p) => {
      const q = p.quantity || 1;
      totalQty += q;
      totalValue += (parsePrice(p.price) || 0) * q;
    });
    const frag = document.createDocumentFragment();
    frag.appendChild(renderSummary(totalQty, totalValue));
    let index = 1;
    productMap.forEach((p) => {
      frag.appendChild(renderProductItem(p, index++, { type: "failed", label: "Fallido" }));
    });
    detailsDiv.appendChild(frag);
  }
  function readVerifiedQty(root, fallbackQty) {
    const base = Math.max(1, Math.floor(fallbackQty) || 1);
    if (!root) return base;
    const qtyInput = getQtyInput(root);
    if (!qtyInput) return base;
    const parsed = parseInt(qtyInput.value, 10);
    return Number.isFinite(parsed) && parsed >= 1 ? parsed : base;
  }
  function extractFromSelectedCard(root, fallbackCode, qtyOverride, person) {
    var _a, _b, _c, _d;
    const card = root ? getSelectedProductCard(root) : null;
    const code = (root ? getSelectedProductCl(root) : "") || normalizeCode(fallbackCode);
    const name = ((_b = (_a = card == null ? void 0 : card.querySelector('[class*="selection-container__item__nombre"]')) == null ? void 0 : _a.textContent) == null ? void 0 : _b.trim()) || "";
    const price = ((_d = (_c = card == null ? void 0 : card.querySelector('[class*="selection-container__item__data__precio"]')) == null ? void 0 : _c.textContent) == null ? void 0 : _d.trim()) || "";
    const image = extractImageSrcFromElement(card);
    const quantity = readVerifiedQty(root, qtyOverride);
    return {
      code,
      name,
      price,
      catalogPrice: "",
      brand: "",
      category: "",
      variant: "",
      offerType: "",
      quantity,
      image,
      person
    };
  }
  function extractFromTypeaheadOption(optionEl, fallbackCode, qtyOverride, person) {
    var _a, _b, _c, _d;
    const code = getOptionClCode(optionEl) || normalizeCode(fallbackCode);
    const name = ((_b = (_a = optionEl.querySelector('[class*="buscador-option_option__content_item__nombre"]')) == null ? void 0 : _a.textContent) == null ? void 0 : _b.trim()) || "";
    const price = ((_d = (_c = optionEl.querySelector('[class*="buscador-option_option__content_item__precio"]')) == null ? void 0 : _c.textContent) == null ? void 0 : _d.trim()) || "";
    const image = extractImageSrcFromElement(optionEl);
    return {
      code,
      name,
      price,
      catalogPrice: "",
      brand: "",
      category: "",
      variant: "",
      offerType: "",
      quantity: Math.max(1, Math.floor(qtyOverride) || 1),
      image,
      person
    };
  }
  function captureProductData(quantity = 1, rootEl) {
    const st = get();
    const person = st.currentEntry.person || "";
    const fallbackCode = st.currentEntry.codeFromLine || "";
    const parsedLineQty = Math.max(1, parseInt(st.currentEntry.qtyFromLine || "1", 10) || 1);
    const targetQty = Math.max(1, Math.floor(quantity) || parsedLineQty);
    const root = rootEl ?? getOrderBarRoot();
    const productData = extractFromSelectedCard(root, fallbackCode, targetQty, person);
    const capturedProducts = st.capturedProducts.slice();
    capturedProducts.push(productData);
    setCaptured(capturedProducts);
    showCapturedProducts();
    return productData;
  }
  function captureFailedProductData(sourceEl) {
    try {
      const st = get();
      const person = st.currentEntry.person || "";
      const qty = Math.max(1, parseInt(st.currentEntry.qtyFromLine || "1", 10) || 1);
      const code = normalizeCode(st.currentEntry.codeFromLine || "");
      let productData;
      if (sourceEl && sourceEl.matches('li[role="option"]')) {
        productData = extractFromTypeaheadOption(sourceEl, code, qty, person);
      } else {
        const root = getOrderBarRoot();
        const selectedCl = root ? getSelectedProductCl(root) : "";
        if (root && selectedCl && (!code || selectedCl === code)) {
          productData = extractFromSelectedCard(root, code, qty, person);
        } else {
          productData = {
            code,
            name: "",
            price: "",
            catalogPrice: "",
            brand: "",
            category: "",
            variant: "",
            offerType: "",
            quantity: qty,
            image: "",
            person
          };
        }
      }
      const arr = st.failed.data.slice();
      arr.push(productData);
      setFailed(st.failed.text, arr);
      showFailedProductsDetails();
      log("info", "Fallido capturado (datos)", productData);
      return productData;
    } catch (e) {
      log("warn", "No fue posible capturar datos del fallido:", e);
      return null;
    }
  }
  function captureVisibleFromGrid() {
    const root = getOrderBarRoot();
    if (!root) {
      alert("Abre la página de Realizar Pedido para capturar productos visibles.");
      return;
    }
    const capturedProducts = get().capturedProducts.slice();
    let added = 0;
    if (getSelectedProductCard(root)) {
      const pd = extractFromSelectedCard(root, "", 1, "");
      if (pd.code) {
        capturedProducts.push(pd);
        added++;
      }
    } else {
      const options = getTypeaheadOptions(root);
      options.forEach((opt) => {
        const pd = extractFromTypeaheadOption(opt, "", 1, "");
        if (!pd.code) return;
        capturedProducts.push(pd);
        added++;
      });
    }
    if (added > 0) {
      setCaptured(capturedProducts);
      showCapturedProducts();
      log("info", `Capturados ${added} productos visibles en /realizar-pedido`);
      alert(`Capturados ${added} productos visibles`);
    } else {
      alert("Busca o selecciona un producto en /realizar-pedido antes de capturar.");
    }
  }
  function setReactInputValue(input, value) {
    var _a;
    input.focus();
    const nativeSetter = (_a = Object.getOwnPropertyDescriptor(
      window.HTMLInputElement.prototype,
      "value"
    )) == null ? void 0 : _a.set;
    nativeSetter == null ? void 0 : nativeSetter.call(input, value);
    const tracked = input;
    if (tracked._valueTracker) {
      tracked._valueTracker.setValue(value === "" ? "__nv_reset__" : "");
    }
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
  }
  async function waitForCondition(predicate, { timeoutMs, intervalMs = 200, shouldAbort }) {
    const deadline = Date.now() + Math.max(0, timeoutMs);
    while (true) {
      if (shouldAbort == null ? void 0 : shouldAbort()) return null;
      const result = predicate();
      if (result) return result;
      const remaining = deadline - Date.now();
      if (remaining <= 0) return null;
      await delay(Math.min(intervalMs, remaining));
    }
  }
  async function clearSelectedProduct(root, opts = {}) {
    if (!getSelectedProductCard(root) && getSearchInput(root)) {
      return true;
    }
    const clearBtn = getClearSelectionButton(root);
    if (!clearBtn) return false;
    clearBtn.click();
    const cleared = await waitForCondition(
      () => !getSelectedProductCard(root) && Boolean(getSearchInput(root)),
      {
        timeoutMs: opts.timeoutMs ?? 4e3,
        intervalMs: 150,
        shouldAbort: opts.shouldAbort
      }
    );
    return Boolean(cleared);
  }
  async function clearSearchInput(root) {
    const input = getSearchInput(root);
    if (!input || input.value === "") return;
    setReactInputValue(input, "");
    await delay(150);
  }
  function readQtyValue(qtyInput, fallback = 1) {
    const parsed = parseInt((qtyInput == null ? void 0 : qtyInput.value) || "", 10);
    return Number.isFinite(parsed) && parsed >= 1 ? parsed : fallback;
  }
  async function adjustQuantity(root, targetQty, shouldAbort) {
    const desired = Math.max(1, Math.min(999, Math.floor(targetQty) || 1));
    const qtyInput = getQtyInput(root);
    if (desired <= 1) {
      return readQtyValue(qtyInput, 1);
    }
    const plusBtn = getQtyIncrementButton(root);
    if (plusBtn && !plusBtn.disabled) {
      let steps = 0;
      const maxSteps = desired + 2;
      while (readQtyValue(qtyInput, 1) < desired && !plusBtn.disabled && steps < maxSteps) {
        if (shouldAbort == null ? void 0 : shouldAbort()) break;
        plusBtn.click();
        steps++;
        await randomDelay(150, 250);
      }
      await randomDelay(250, 450);
    }
    const afterClickQty = readQtyValue(qtyInput, 1);
    if (afterClickQty !== desired && qtyInput && !qtyInput.disabled && !(shouldAbort == null ? void 0 : shouldAbort())) {
      setReactInputValue(qtyInput, String(desired));
      qtyInput.blur();
      await randomDelay(300, 500);
    }
    return readQtyValue(qtyInput, desired);
  }
  let keydownBound = false;
  function installUiObserver(onReinject) {
    var _a;
    const target = document.body;
    if (!target) return;
    try {
      window.__nvUiObserverPaused = false;
    } catch (e) {
      log("debug", "Error resetting observer pause flag", e);
    }
    try {
      (_a = window.__nvUiObserver) == null ? void 0 : _a.disconnect();
    } catch (e) {
      log("debug", "Error disconnecting observer", e);
    }
    const mo = new MutationObserver(() => {
      if (window.__nvUiObserverPaused || window.__nvUiObserverTimer) return;
      window.__nvUiObserverTimer = window.setTimeout(() => {
        try {
          window.__nvUiObserverTimer = null;
        } catch (e) {
          log("debug", "Error clearing observer timer", e);
        }
        if (!document.getElementById("productsInputContainer") || !document.getElementById("minimizedBar")) {
          log("debug", "UI/Barra no encontrada tras render SPA, reinsertando...");
          try {
            window.__nvUiObserverPaused = true;
            onReinject();
          } finally {
            setTimeout(() => {
              try {
                window.__nvUiObserverPaused = false;
              } catch (e) {
                log("debug", "Error unpausing observer", e);
              }
            }, 0);
          }
        }
      }, 250);
    });
    try {
      window.__nvUiObserver = mo;
      window.__nvUiObserverTarget = target;
      window.__nvUiObserverOpts = { childList: true, subtree: true };
    } catch (e) {
      log("debug", "Error exposing observer to global", e);
    }
    mo.observe(target, { childList: true, subtree: true });
  }
  function registerKeyboardShortcuts(onCapture, onResetUi) {
    if (keydownBound) return;
    keydownBound = true;
    document.addEventListener("keydown", (e) => {
      if (e.altKey && e.code === "KeyC") {
        e.preventDefault();
        onCapture();
      }
      if (e.altKey && e.code === "KeyR") {
        e.preventDefault();
        onResetUi();
      }
    });
  }
  const LOGP = "[NV TM]";
  let activeRunId = 0;
  function isRunActive(runId) {
    var _a;
    return runId === activeRunId && Boolean((_a = get()) == null ? void 0 : _a.flags.isAddingProducts);
  }
  function recordFailedLine(rawLine, sourceEl) {
    const st = get();
    const failedText = `${st.failed.text || ""}${rawLine}
`;
    setFailed(failedText, st.failed.data);
    captureFailedProductData(sourceEl);
    showFailedProductsDetails();
  }
  function advanceQueue() {
    const st = get();
    const nextQueue = st.queue.products.slice();
    nextQueue.shift();
    setQueue(nextQueue);
    injectUI(appCallbacks);
  }
  async function failAndAdvance(runId, rawLine, message, sourceEl, root) {
    recordFailedLine(rawLine, sourceEl);
    reportError(message, { ui: true, level: "warn", timeoutMs: 4500 });
    if (root) {
      await clearSelectedProduct(root, { timeoutMs: 2500, shouldAbort: () => !isRunActive(runId) });
      await clearSearchInput(root);
    }
    if (!isRunActive(runId)) return;
    advanceQueue();
    await randomDelay(500, 900);
    await processNextProduct(runId);
  }
  async function processNextProduct(runId = activeRunId) {
    if (!isRunActive(runId)) return;
    const st = get();
    const products = st.queue.products;
    if (products.length === 0) {
      setFlags({ isAddingProducts: false });
      injectUI(appCallbacks);
      alert("¡Todos los productos de la cola han sido procesados!");
      return;
    }
    const rawLine = products[0];
    const { code, quantity, person } = parseEntryLine(rawLine);
    if (!code) {
      handleError("Código de producto inválido en la cola.");
      return;
    }
    if (!isOrderEntryPage()) {
      handleError("Abre https://oficinavirtual.novaventa.com/realizar-pedido para ejecutar la automatización.");
      return;
    }
    const root = getOrderBarRoot();
    if (!root) {
      handleError("No se encontró la barra de búsqueda de pedidos en /realizar-pedido.");
      return;
    }
    const shouldAbort = () => !isRunActive(runId);
    const expectedCode = normalizeCode(code);
    setCurrentEntry({
      person: person || "",
      qtyFromLine: String(quantity || "1"),
      codeFromLine: expectedCode
    });
    log("info", `Procesando código ${expectedCode} cantidad ${quantity} persona "${person}"`);
    if (getOrderBarState(root) === "selected") {
      const cleared = await clearSelectedProduct(root, { timeoutMs: 4e3, shouldAbort });
      if (shouldAbort()) return;
      if (!cleared) {
        handleError("No se pudo limpiar el producto seleccionado anterior.");
        return;
      }
    }
    await clearSearchInput(root);
    await waitForCondition(
      () => !hasNoResults(root) && getTypeaheadOptions(root).length === 0,
      { timeoutMs: 1200, intervalMs: 100, shouldAbort }
    );
    if (shouldAbort()) return;
    const searchInput = getSearchInput(root);
    if (!searchInput) {
      await failAndAdvance(runId, rawLine, `Buscador no disponible para ${expectedCode}`, null, root);
      return;
    }
    setReactInputValue(searchInput, expectedCode);
    let skipped = false;
    let searchResult = null;
    try {
      setCooldown(`Buscando código ${expectedCode}...`, 1e4, () => {
        skipped = true;
      });
      searchResult = await waitForCondition(
        () => {
          if (hasNoResults(root)) return { kind: "no_results" };
          const matched = findTypeaheadOptionByCode(root, expectedCode);
          return matched ? { kind: "found", option: matched } : null;
        },
        {
          timeoutMs: 1e4,
          intervalMs: 250,
          shouldAbort: () => skipped || shouldAbort()
        }
      );
    } finally {
      hideCooldown();
    }
    if (shouldAbort()) return;
    if (skipped || !searchResult || searchResult.kind === "no_results") {
      const reason = skipped ? `Producto saltado: ${expectedCode}` : (searchResult == null ? void 0 : searchResult.kind) === "no_results" ? `Sin resultados para el código: ${expectedCode}` : `Tiempo agotado esperando resultado para: ${expectedCode}`;
      await failAndAdvance(runId, rawLine, reason, null, root);
      return;
    }
    const matchedOption = searchResult.option;
    if (isTypeaheadOptionOutOfStock(matchedOption)) {
      await failAndAdvance(runId, rawLine, `Producto agotado: ${expectedCode}`, matchedOption, root);
      return;
    }
    const optionBtn = getOptionButton(matchedOption);
    if (!optionBtn || optionBtn.disabled) {
      await failAndAdvance(runId, rawLine, `Opción no seleccionable para ${expectedCode}`, matchedOption, root);
      return;
    }
    optionBtn.click();
    const addReadyBtn = await waitForCondition(
      () => {
        if (!getSelectedProductCard(root)) return null;
        if (getSelectedProductCl(root) !== expectedCode) return null;
        const btn = getAddProductButton(root);
        return btn && !btn.disabled ? btn : null;
      },
      { timeoutMs: 6e3, intervalMs: 150, shouldAbort }
    );
    if (shouldAbort()) return;
    if (!addReadyBtn) {
      const fallbackEl = getSelectedProductCard(root) || matchedOption;
      await failAndAdvance(runId, rawLine, `No se habilitó Agregar Producto para ${expectedCode}`, fallbackEl, root);
      return;
    }
    const quantityInt = Math.max(1, parseInt(quantity || "1", 10) || 1);
    const finalQty = quantityInt > 1 ? await adjustQuantity(root, quantityInt, shouldAbort) : 1;
    if (shouldAbort()) return;
    const verifiedCl = getSelectedProductCl(root);
    const finalAddBtn = getAddProductButton(root);
    if (verifiedCl !== expectedCode || !finalAddBtn || finalAddBtn.disabled) {
      await failAndAdvance(
        runId,
        rawLine,
        `Verificación final fallida para ${expectedCode} (CL activo: ${verifiedCl || "ninguno"})`,
        getSelectedProductCard(root),
        root
      );
      return;
    }
    captureProductData(finalQty, root);
    finalAddBtn.click();
    const resetDone = await waitForCondition(
      () => !getSelectedProductCard(root) && Boolean(getSearchInput(root)),
      { timeoutMs: 8e3, intervalMs: 200, shouldAbort }
    );
    if (shouldAbort()) return;
    if (!resetDone) {
      log("warn", `La barra no volvió automáticamente a Estado 1 tras agregar ${expectedCode}`);
    }
    await randomDelay(1800, 3e3);
    if (shouldAbort()) return;
    log("info", `Producto ${expectedCode} (x${finalQty}) agregado correctamente.`);
    advanceQueue();
    await processNextProduct(runId);
  }
  function handleError(errorMessage) {
    activeRunId++;
    hideCooldown();
    reportError(errorMessage, { ui: true, level: "error" });
    console.error(LOGP, errorMessage);
    setFlags({ isAddingProducts: false });
    injectUI(appCallbacks);
    alert(errorMessage);
  }
  const appCallbacks = {
    onStartAdding: (text) => {
      activeRunId++;
      const runId = activeRunId;
      setFlags({ isAddingProducts: true });
      setQueue(text.split("\n").map((s) => s.trim()).filter(Boolean));
      injectUI(appCallbacks);
      processNextProduct(runId).catch((e) => log("error", "Error iniciando proceso maestro", e));
    },
    onStopAdding: () => {
      activeRunId++;
      hideCooldown();
      setFlags({ isAddingProducts: false });
      injectUI(appCallbacks);
      alert("Automatización detenida por el usuario.");
    },
    onClearFailed: () => {
      setFailed("", []);
      showFailedProductsDetails();
    },
    onClearCaptured: () => {
      setCaptured([]);
      showCapturedProducts();
    },
    onInit: () => {
      showCapturedProducts();
      showFailedProductsDetails();
    },
    onCaptureVisible: captureVisibleFromGrid
  };
  (async () => {
    try {
      init();
      await waitForBody();
      log("info", "Arrancando en", location.href);
      injectUI(appCallbacks);
      setTimeout(() => injectUI(appCallbacks), 1200);
      setTimeout(() => {
        var _a;
        if (((_a = get()) == null ? void 0 : _a.flags.isAddingProducts) && isOrderEntryPage()) {
          activeRunId++;
          processNextProduct(activeRunId).catch((e) => log("error", "Error en reanudación asíncrona", e));
        }
      }, 1500);
      installUiObserver(() => injectUI(appCallbacks));
      registerKeyboardShortcuts(captureVisibleFromGrid, () => {
        var _a, _b;
        (_a = document.getElementById("productsInputContainer")) == null ? void 0 : _a.remove();
        (_b = document.getElementById("minimizedBar")) == null ? void 0 : _b.remove();
        setUI({ isMinimized: false, windowPosition: null, isPinned: false });
        injectUI(appCallbacks);
        alert("UI reiniciada (Alt+R).");
      });
    } catch (e) {
      console.error(LOGP, "Fallo de arranque:", e);
      try {
        injectUI(appCallbacks);
      } catch (err) {
        log("error", "Fallo crítico al inyectar UI en fallback", err);
      }
    }
  })();

})();