// ==UserScript==
// @name         Automatización de Pedidos Novaventa — Full Plus (TM)
// @namespace    http://tampermonkey.net/
// @version      3.1.9
// @author
// @description  Side Drawer acoplado para /realizar-pedido: seguimiento en vivo, detección de agotados, logs y reportes para Docs/Sheets.
// @license      ISC
// @homepage     https://github.com/VeritasShield/novaventa#readme
// @homepageURL  https://github.com/VeritasShield/novaventa#readme
// @source       https://github.com/VeritasShield/novaventa.git
// @supportURL   https://github.com/VeritasShield/novaventa/issues
// @match        https://oficinavirtual.novaventa.com/*
// @connect      storage.googleapis.com
// @connect      oficinavirtual.novaventa.com
// @grant        GM_addStyle
// @grant        GM_deleteValue
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_xmlhttpRequest
// ==/UserScript==

(r=>{if(typeof GM_addStyle=="function"){GM_addStyle(r);return}const n=document.createElement("style");n.textContent=r,document.head.append(n)})(" :root{--nv-primary: #2e7d32;--nv-primary-hover: #256628;--nv-danger: #c62828;--nv-danger-hover: #a61c1c;--nv-secondary: #edf2f7;--nv-secondary-hover: #e2e8f0;--nv-warning-bg: #fff8e1;--nv-warning-border: #ffe082;--nv-toast-bg: #fee2e2;--nv-toast-text: #991b1b;--nv-toast-border: #fca5a5;--nv-bg: #f4f6f8;--nv-surface: #ffffff;--nv-surface-muted: #f8f9fa;--nv-text: #1f2937;--nv-text-muted: #5f6b7a;--nv-border: #d0d7de;--nv-card-border: #e5e7eb;--nv-shadow: rgba(15, 23, 42, .22);--nv-radius-sm: 6px;--nv-radius-md: 10px;--nv-z-index: 2147483647}#nvDrawerRoot,#nvDrawerRoot *,#nvFloatingPill,#nvFloatingPill *,#nv_toast_container,#nv_toast_container *{box-sizing:border-box;font-family:Arial,Helvetica,sans-serif;line-height:1.35}.nv-hidden{display:none!important}#nvDrawerRoot{position:fixed;top:0;right:0;height:100vh;height:100dvh;display:flex;flex-direction:row;z-index:var(--nv-z-index);background:var(--nv-bg);color:var(--nv-text);border-left:1px solid var(--nv-border);box-shadow:-4px 0 20px var(--nv-shadow)}.nv-resize-handle{width:6px;flex:0 0 6px;cursor:col-resize;background:transparent;transition:background-color .15s ease}.nv-resize-handle:hover,.nv-resize-handle--active{background:var(--nv-primary)}.nv-drawer-shell{flex:1;min-width:0;height:100%;display:flex;flex-direction:column;overflow:hidden;background:var(--nv-surface)}.nv-drawer-header{position:sticky;top:0;z-index:2;flex-shrink:0;background:var(--nv-primary);color:var(--nv-surface);padding:10px 12px;display:flex;justify-content:space-between;align-items:center;gap:8px}.nv-drawer-title{font-size:14px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.nv-header-actions{display:flex;align-items:center;gap:4px;flex-shrink:0}.nv-header-btn{background:#ffffff29;border:1px solid rgba(255,255,255,.28);color:var(--nv-surface);border-radius:var(--nv-radius-sm);padding:4px 7px;font-size:12px;font-weight:600;cursor:pointer}.nv-header-btn:hover{background:#ffffff47}.nv-tab-bar{display:flex;flex-shrink:0;background:var(--nv-surface-muted);border-bottom:1px solid var(--nv-border)}.nv-tab-btn{flex:1;border:none;border-bottom:2px solid transparent;background:transparent;color:var(--nv-text-muted);padding:9px 6px;font-size:12px;font-weight:600;cursor:pointer;white-space:nowrap}.nv-tab-btn:hover{color:var(--nv-text);background:var(--nv-secondary)}.nv-tab-btn--active{color:var(--nv-primary);border-bottom-color:var(--nv-primary);background:var(--nv-surface)}.nv-cooldown{flex-shrink:0;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 12px;font-size:12px;color:var(--nv-text);background:var(--nv-warning-bg);border-bottom:1px solid var(--nv-warning-border)}.nv-cooldown-info{display:flex;flex-wrap:wrap;gap:4px;align-items:center}.nv-cooldown-timer{color:var(--nv-text-muted);font-weight:600}.nv-tab-body{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:12px;background:var(--nv-surface)}.nv-tab-panel{display:flex;flex-direction:column;gap:10px}.nv-label{display:block;font-size:12px;font-weight:700;color:var(--nv-text)}.nv-textarea{width:100%;min-height:160px;padding:8px 10px;border:1px solid var(--nv-border);border-radius:var(--nv-radius-sm);background:var(--nv-surface);color:var(--nv-text);font-size:13px;resize:vertical}.nv-action-row{display:flex;gap:8px}.nv-btn{border:1px solid transparent;border-radius:var(--nv-radius-sm);padding:8px 10px;font-size:13px;font-weight:600;cursor:pointer;text-align:center}.nv-btn--full{width:100%}.nv-btn--sm{padding:5px 8px;font-size:12px}.nv-btn--primary{background:var(--nv-primary);color:var(--nv-surface)}.nv-btn--primary:hover{background:var(--nv-primary-hover)}.nv-btn--danger{background:var(--nv-danger);color:var(--nv-surface)}.nv-btn--danger:hover{background:var(--nv-danger-hover)}.nv-btn--secondary{background:var(--nv-secondary);color:var(--nv-text);border-color:var(--nv-border)}.nv-btn--secondary:hover{background:var(--nv-secondary-hover)}.nv-route-banner{padding:8px 10px;border-radius:var(--nv-radius-sm);border:1px solid var(--nv-warning-border);background:var(--nv-warning-bg);color:var(--nv-text);font-size:12px}.nv-list-controls{display:flex;flex-wrap:wrap;gap:6px}.nv-select{flex:1 1 130px;padding:6px 8px;border:1px solid var(--nv-border);border-radius:var(--nv-radius-sm);background:var(--nv-surface);color:var(--nv-text);font-size:12px}.nv-summary{padding:8px 10px;border-radius:var(--nv-radius-sm);background:var(--nv-surface-muted);border:1px solid var(--nv-card-border);font-size:12px;color:var(--nv-text)}.nv-empty-state{margin:8px 0;font-size:13px;color:var(--nv-text-muted)}.nv-badge-failed{color:var(--nv-danger);font-weight:600}.productItem{padding:8px 0;border-bottom:1px solid var(--nv-card-border);display:grid;grid-template-columns:52px 1fr;gap:8px;align-items:start}.thumb{width:52px;height:52px;border-radius:var(--nv-radius-sm);object-fit:cover;background:var(--nv-surface);border:1px solid var(--nv-border)}.productItem p{margin:2px 0;font-size:12px;color:var(--nv-text-muted)}.productItem strong{color:var(--nv-text)}#nvFloatingPill{position:fixed;bottom:16px;right:16px;z-index:var(--nv-z-index);display:inline-flex;align-items:center;gap:8px;padding:10px 14px;border:none;border-radius:999px;background:var(--nv-primary);color:var(--nv-surface);font-size:13px;font-weight:700;cursor:pointer;box-shadow:0 4px 14px var(--nv-shadow)}#nvFloatingPill:hover{background:var(--nv-primary-hover)}#nv_toast_container{position:fixed;top:12px;right:12px;z-index:var(--nv-z-index);display:flex;flex-direction:column;gap:8px;pointer-events:none}.nv-toast{background:var(--nv-toast-bg);color:var(--nv-toast-text);border:1px solid var(--nv-toast-border);padding:8px 12px;border-radius:var(--nv-radius-sm);box-shadow:0 2px 10px var(--nv-shadow);max-width:320px;font-size:13px;pointer-events:auto}:root{--nv-status-pending: #64748b;--nv-status-pending-bg: #f1f5f9;--nv-status-processing: #1d4ed8;--nv-status-processing-bg: #eff6ff;--nv-status-added: #15803d;--nv-status-added-bg: #f0fdf4;--nv-status-agotado: #c2410c;--nv-status-agotado-bg: #fff7ed;--nv-status-error: #b91c1c;--nv-status-error-bg: #fef2f2;--nv-active-pill: #fbbf24;--nv-active-text: #111827}.nv-header-btn--active{background:var(--nv-active-pill);border-color:var(--nv-active-pill);color:var(--nv-active-text)}.nv-header-btn--active:hover{background:var(--nv-active-pill);opacity:.92}.nv-queue-summary{display:flex;flex-wrap:wrap;gap:6px;padding:6px 8px;border-radius:var(--nv-radius-sm);background:var(--nv-surface-muted);border:1px solid var(--nv-card-border);font-size:11px;color:var(--nv-text-muted)}.nv-queue-list{display:flex;flex-direction:column;gap:6px}.nv-queue-row{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 9px;border-radius:var(--nv-radius-sm);border:1px solid var(--nv-card-border);border-left-width:4px;font-size:12px}.nv-queue-row-main{min-width:0;display:flex;flex-direction:column;gap:2px}.nv-queue-row-title{font-weight:700;color:var(--nv-text);word-break:break-word}.nv-queue-row-sub{font-size:11px;color:var(--nv-text-muted)}.nv-queue-badge{flex-shrink:0;padding:2px 7px;border-radius:999px;font-size:11px;font-weight:700}.nv-status--pending{border-left-color:var(--nv-status-pending);background:var(--nv-status-pending-bg)}.nv-status--pending .nv-queue-badge{color:var(--nv-status-pending);background:var(--nv-surface)}.nv-status--processing{border-left-color:var(--nv-status-processing);background:var(--nv-status-processing-bg)}.nv-status--processing .nv-queue-badge{color:var(--nv-status-processing);background:var(--nv-surface)}.nv-status--added{border-left-color:var(--nv-status-added);background:var(--nv-status-added-bg)}.nv-status--added .nv-queue-badge{color:var(--nv-status-added);background:var(--nv-surface)}.nv-status--agotado{border-left-color:var(--nv-status-agotado);background:var(--nv-status-agotado-bg)}.nv-status--agotado .nv-queue-badge{color:var(--nv-status-agotado);background:var(--nv-surface)}.nv-status--error{border-left-color:var(--nv-status-error);background:var(--nv-status-error-bg)}.nv-status--error .nv-queue-badge{color:var(--nv-status-error);background:var(--nv-surface)}.nv-log-controls{display:flex;gap:6px}.nv-log-list{display:flex;flex-direction:column;gap:4px;font-family:Consolas,Monaco,monospace;font-size:11px}.nv-log-row{padding:5px 7px;border-radius:var(--nv-radius-sm);border:1px solid var(--nv-card-border);background:var(--nv-surface-muted);word-break:break-word}.nv-log-ts{color:var(--nv-text-muted);margin-right:5px}.nv-log-level{font-weight:700;margin-right:5px}.nv-log-level--error{color:var(--nv-status-error)}.nv-log-level--warn{color:var(--nv-status-agotado)}.nv-log-level--info{color:var(--nv-status-added)}.nv-log-level--debug{color:var(--nv-status-processing)}.nv-log-msg{color:var(--nv-text)} ");

(function () {
  'use strict';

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
  function getNoResultsElement(root) {
    return root.querySelector('[class*="buscador-input_no-results-found"]');
  }
  function hasNoResults(root) {
    return getNoResultsElement(root) !== null;
  }
  function getWarningAgotadoElement(doc = document) {
    return doc.querySelector(
      '[class*="warning-agotado_warning-agotado"]:not([class*="__container-mensaje"]):not([class*="__producto"])'
    );
  }
  function extractWarningAgotadoInfo(doc = document) {
    var _a, _b, _c, _d;
    const el = getWarningAgotadoElement(doc);
    if (!el) return null;
    const cl = extractClCode((_a = el.querySelector('[class*="__cl-container__cl"]')) == null ? void 0 : _a.textContent);
    const name = (((_b = el.querySelector('[class*="__producto__descripcion"]')) == null ? void 0 : _b.textContent) || ((_c = el.querySelector('[class*="__producto__marca"]')) == null ? void 0 : _c.textContent) || "").trim();
    const page = (((_d = el.querySelector('[class*="__cl-container__pagina"]')) == null ? void 0 : _d.textContent) || "").trim();
    return { el, cl, name, page };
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
  const LOGP$2 = "[NV TM]";
  const MAX_LOG_ENTRIES = 200;
  const LOG_LEVEL_KEY = "nv_log_level";
  const LOGS_STORAGE_KEY = "nv_logs";
  const LVL = { error: 0, warn: 1, info: 2, debug: 3 };
  const entries = [];
  const listeners = /* @__PURE__ */ new Set();
  let hydrated = false;
  function normalizeLevel(level) {
    const v = String(level || "info").toLowerCase();
    if (v === "error" || v === "warn" || v === "info" || v === "debug") return v;
    return "info";
  }
  function pad2(n) {
    return String(n).padStart(2, "0");
  }
  function formatTimestamp(date = /* @__PURE__ */ new Date()) {
    return `${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}.${String(date.getMilliseconds()).padStart(3, "0")}`;
  }
  function formatArg(arg) {
    if (typeof arg === "string") return arg;
    if (typeof arg === "number" || typeof arg === "boolean" || arg == null) return String(arg);
    if (arg instanceof Error) return arg.message ? `${arg.name}: ${arg.message}` : arg.name;
    try {
      return JSON.stringify(arg);
    } catch (e) {
      console.debug(`${LOGP$2} Failed to serialize log arg`, e);
      return String(arg);
    }
  }
  function readPersistedRaw(key) {
    if (typeof GM_getValue !== "undefined") {
      try {
        const val = GM_getValue(key);
        if (val !== void 0 && val !== null) return String(val);
      } catch (e) {
        console.debug(`${LOGP$2} GM_getValue failed for ${key}`, e);
      }
    }
    try {
      return localStorage.getItem(key);
    } catch (e) {
      console.debug(`${LOGP$2} localStorage getItem failed for ${key}`, e);
      return null;
    }
  }
  function writePersistedRaw(key, value) {
    if (typeof GM_setValue !== "undefined") {
      try {
        GM_setValue(key, value);
      } catch (e) {
        console.warn(`${LOGP$2} GM_setValue failed for ${key}`, e);
      }
    }
    try {
      localStorage.setItem(key, value);
    } catch (e) {
      console.warn(`${LOGP$2} localStorage setItem failed for ${key}`, e);
    }
  }
  function removePersistedRaw(key) {
    if (typeof GM_deleteValue !== "undefined") {
      try {
        GM_deleteValue(key);
      } catch (e) {
        console.warn(`${LOGP$2} GM_deleteValue failed for ${key}`, e);
      }
    }
    try {
      localStorage.removeItem(key);
    } catch (e) {
      console.warn(`${LOGP$2} localStorage removeItem failed for ${key}`, e);
    }
  }
  function sanitizePersistedEntries(raw) {
    if (!raw) return [];
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (e) {
      console.warn(`${LOGP$2} Failed to parse persisted ${LOGS_STORAGE_KEY}`, e);
      return [];
    }
    if (!Array.isArray(parsed)) return [];
    const valid = [];
    for (const item of parsed) {
      if (!item || typeof item !== "object") continue;
      const rec = item;
      if (typeof rec.ts !== "string" || typeof rec.message !== "string") continue;
      valid.push({
        ts: rec.ts,
        level: normalizeLevel(rec.level),
        message: rec.message
      });
    }
    return valid.length > MAX_LOG_ENTRIES ? valid.slice(valid.length - MAX_LOG_ENTRIES) : valid;
  }
  function ensureHydrated() {
    if (hydrated) return;
    hydrated = true;
    entries.length = 0;
    entries.push(...sanitizePersistedEntries(readPersistedRaw(LOGS_STORAGE_KEY)));
  }
  function persistEntries() {
    try {
      writePersistedRaw(LOGS_STORAGE_KEY, JSON.stringify(entries));
    } catch (e) {
      console.warn(`${LOGP$2} Failed to serialize ${LOGS_STORAGE_KEY}`, e);
    }
  }
  function notifyListeners() {
    listeners.forEach((fn) => {
      try {
        fn();
      } catch (e) {
        console.error(`${LOGP$2} Log listener failed`, e);
      }
    });
  }
  function getLogLevel() {
    return normalizeLevel(readPersistedRaw(LOG_LEVEL_KEY) ?? "info");
  }
  function isDebugEnabled() {
    return getLogLevel() === "debug";
  }
  function setLogLevel(level) {
    writePersistedRaw(LOG_LEVEL_KEY, normalizeLevel(level));
    notifyListeners();
  }
  function recordLogEntry(level, message) {
    ensureHydrated();
    if (level === "debug" && !isDebugEnabled()) return;
    entries.push({ ts: formatTimestamp(), level, message: String(message || "").trim() });
    if (entries.length > MAX_LOG_ENTRIES) {
      entries.splice(0, entries.length - MAX_LOG_ENTRIES);
    }
    persistEntries();
    notifyListeners();
  }
  function log(level, ...args) {
    const wantLevel = normalizeLevel(level);
    const cur = LVL[getLogLevel()];
    if (LVL[wantLevel] > cur) return;
    const msg = args.map(formatArg).join(" ");
    recordLogEntry(wantLevel, msg);
    try {
      if (wantLevel === "error") console.error(LOGP$2, ...args);
      else if (wantLevel === "warn") console.warn(LOGP$2, ...args);
      else if (wantLevel === "info") console.info(LOGP$2, ...args);
      else console.debug(LOGP$2, ...args);
    } catch (e) {
      console.error("Critical failure in logger", e);
    }
  }
  function getLogEntries() {
    ensureHydrated();
    return entries.slice();
  }
  function clearLogEntries() {
    hydrated = true;
    entries.length = 0;
    removePersistedRaw(LOGS_STORAGE_KEY);
    notifyListeners();
  }
  function formatLogsForClipboard() {
    ensureHydrated();
    return entries.map((e) => `[${e.ts}] [${e.level.toUpperCase()}] ${e.message}`).join("\n");
  }
  function subscribeLogs(listener) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }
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
  function reportError(message, { ctx = null, ui = true, level = "error", timeoutMs = 5e3 } = {}) {
    const normalizedMsg = String(message || "Error");
    try {
      const prefix = LOGP$1 + " ";
      const payload = { message: normalizedMsg, ctx };
      if (level === "warn") console.warn(prefix, payload);
      else console.error(prefix, payload);
      recordLogEntry(level === "warn" ? "warn" : "error", normalizedMsg);
    } catch (e) {
      console.error("Critical error in reportError logger", e);
    }
    if (!ui) return;
    try {
      let host = document.getElementById("nv_toast_container");
      if (!host) {
        host = document.createElement("div");
        host.id = "nv_toast_container";
        (document.body || document.documentElement).appendChild(host);
      }
      const toast = document.createElement("div");
      toast.className = "nv-toast";
      toast.textContent = normalizedMsg;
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
  async function waitForCondition(predicate, { timeoutMs, intervalMs = 200, shouldAbort, delayFn = delay }) {
    const deadline = Date.now() + Math.max(0, timeoutMs);
    while (true) {
      if (shouldAbort == null ? void 0 : shouldAbort()) return null;
      const result = predicate();
      if (result) return result;
      const remaining = deadline - Date.now();
      if (remaining <= 0) return null;
      await delayFn(Math.min(intervalMs, remaining));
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
        shouldAbort: opts.shouldAbort,
        delayFn: opts.delayFn
      }
    );
    return Boolean(cleared);
  }
  async function clearSearchInput(root, delayFn = delay) {
    const input = getSearchInput(root);
    if (!input) return;
    if (input.value !== "") {
      setReactInputValue(input, "");
    }
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true }));
    input.blur();
    await delayFn(200);
    if (input.value !== "") {
      setReactInputValue(input, "");
      input.blur();
      await delayFn(150);
    }
  }
  function readQtyValue(qtyInput, fallback = 1) {
    const parsed = parseInt((qtyInput == null ? void 0 : qtyInput.value) || "", 10);
    return Number.isFinite(parsed) && parsed >= 1 ? parsed : fallback;
  }
  async function adjustQuantity(root, targetQty, shouldAbort, timing = {}) {
    const randDelay = timing.randomDelayFn ?? randomDelay;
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
        await randDelay(150, 250);
      }
      await randDelay(250, 450);
    }
    const afterClickQty = readQtyValue(qtyInput, 1);
    if (afterClickQty !== desired && qtyInput && !qtyInput.disabled && !(shouldAbort == null ? void 0 : shouldAbort())) {
      setReactInputValue(qtyInput, String(desired));
      qtyInput.blur();
      await randDelay(300, 500);
    }
    return readQtyValue(qtyInput, desired);
  }
  let shortcutController = null;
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
        if (!document.getElementById("nvDrawerRoot") || !document.getElementById("nvFloatingPill")) {
          log("debug", "Drawer/Pill no encontrado tras render SPA, reinsertando...");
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
  function registerKeyboardShortcuts(onResetUi) {
    if (shortcutController) {
      shortcutController.abort();
    }
    shortcutController = new AbortController();
    document.addEventListener(
      "keydown",
      (e) => {
        if (e.altKey && e.code === "KeyR") {
          e.preventDefault();
          onResetUi();
        }
      },
      { signal: shortcutController.signal }
    );
    return shortcutController;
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
    const entries2 = srcset.split(",").map((part) => part.trim().split(/\s+/)[0]).filter(Boolean);
    return entries2.length > 0 ? entries2[entries2.length - 1] : "";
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
  const STATE_VERSION = 1;
  const STATE_KEY = "nv_state";
  const DEFAULT_DRAWER_WIDTH$1 = 370;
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
  function normalizeDrawerTab(tab) {
    return tab === "captured" || tab === "failed" || tab === "logs" || tab === "queue" ? tab : "queue";
  }
  function normalizeDrawerWidth(width) {
    return typeof width === "number" && Number.isFinite(width) && width > 0 ? Math.round(width) : DEFAULT_DRAWER_WIDTH$1;
  }
  function normalizeStatus(status) {
    if (status === "pending" || status === "processing" || status === "added" || status === "agotado" || status === "error") {
      return status;
    }
    return "pending";
  }
  function normalizeQueueItems(rawItems) {
    if (!Array.isArray(rawItems)) return [];
    const out = [];
    rawItems.forEach((entry, idx) => {
      if (!entry || typeof entry !== "object") return;
      const item = entry;
      const raw = String(item.raw || "").trim();
      const code = String(item.code || "").trim();
      if (!raw && !code) return;
      out.push({
        id: typeof item.id === "number" && Number.isFinite(item.id) ? item.id : idx + 1,
        raw: raw || code,
        code,
        quantity: Math.max(1, Number(item.quantity) || 1),
        person: String(item.person || ""),
        status: normalizeStatus(item.status),
        detail: typeof item.detail === "string" && item.detail ? item.detail : void 0
      });
    });
    return out;
  }
  function createDefaultUIState() {
    return {
      isCollapsed: false,
      drawerWidth: DEFAULT_DRAWER_WIDTH$1,
      activeTab: "queue"
    };
  }
  function createEmptyState$1() {
    return {
      version: STATE_VERSION,
      ui: createDefaultUIState(),
      flags: { isAddingProducts: false },
      queue: { products: [], items: [], mode: "edit" },
      capturedProducts: [],
      failed: { text: "", data: [] },
      currentEntry: { person: "", qtyFromLine: "1", codeFromLine: "" }
    };
  }
  function migrateLocalStorageToGM() {
    if (typeof GM_getValue === "undefined" || typeof GM_setValue === "undefined") return;
    try {
      if (!GM_getValue(STATE_KEY)) {
        let migrated = false;
        const localData = localStorage.getItem(STATE_KEY);
        if (localData) {
          GM_setValue(STATE_KEY, localData);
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
  function readLegacyJSON(getStorage2, key, fallback) {
    try {
      const v = getStorage2(key);
      return v ? JSON.parse(v) : fallback;
    } catch (e) {
      log("warn", `Parse error for legacy key ${key}`, e);
      return fallback;
    }
  }
  function readLegacyString(getStorage2, key, fallback) {
    try {
      const v = getStorage2(key);
      return v == null ? fallback : String(v);
    } catch (e) {
      log("debug", `Read string fallback for legacy key ${key}`, e);
      return fallback;
    }
  }
  function readLegacyBool(getStorage2, key, fallback) {
    try {
      const v = getStorage2(key);
      return v == null ? fallback : String(v) === "true";
    } catch (e) {
      log("debug", `Read bool fallback for legacy key ${key}`, e);
      return fallback;
    }
  }
  function legacyToState(getStorage2) {
    const productsStr = readLegacyString(getStorage2, "products", "");
    const products = productsStr.split("\n").map((s) => s.trim()).filter(Boolean);
    return {
      version: STATE_VERSION,
      ui: {
        isCollapsed: readLegacyBool(getStorage2, "isMinimized", false),
        drawerWidth: DEFAULT_DRAWER_WIDTH$1,
        activeTab: "queue"
      },
      flags: { isAddingProducts: readLegacyBool(getStorage2, "isAddingProducts", false) },
      queue: { products, items: [], mode: "edit" },
      capturedProducts: readLegacyJSON(getStorage2, "capturedProducts", []) || [],
      failed: {
        text: readLegacyString(getStorage2, "failedProducts", ""),
        data: readLegacyJSON(getStorage2, "failedProductsData", []) || []
      },
      currentEntry: {
        person: readLegacyString(getStorage2, "currentPerson", ""),
        qtyFromLine: readLegacyString(getStorage2, "currentQtyFromLine", "1"),
        codeFromLine: readLegacyString(getStorage2, "currentCodeFromLine", "")
      }
    };
  }
  function migrateState(raw, getStorage2) {
    var _a, _b, _c, _d, _e, _f;
    if (!raw || typeof raw !== "object") return legacyToState(getStorage2);
    const data = raw;
    const uiRaw = data.ui;
    const qRaw = data.queue;
    const products = Array.isArray(qRaw == null ? void 0 : qRaw.products) ? qRaw.products.map(String) : [];
    const items = normalizeQueueItems(qRaw == null ? void 0 : qRaw.items);
    const mode = (qRaw == null ? void 0 : qRaw.mode) === "track" && items.length > 0 ? "track" : "edit";
    return {
      version: STATE_VERSION,
      ui: {
        isCollapsed: Boolean((uiRaw == null ? void 0 : uiRaw.isCollapsed) ?? (uiRaw == null ? void 0 : uiRaw.isMinimized) ?? false),
        drawerWidth: normalizeDrawerWidth(uiRaw == null ? void 0 : uiRaw.drawerWidth),
        activeTab: normalizeDrawerTab(uiRaw == null ? void 0 : uiRaw.activeTab)
      },
      flags: {
        isAddingProducts: Boolean((_a = data.flags) == null ? void 0 : _a.isAddingProducts)
      },
      queue: { products, items, mode },
      capturedProducts: Array.isArray(data.capturedProducts) ? data.capturedProducts.slice() : [],
      failed: {
        text: typeof ((_b = data.failed) == null ? void 0 : _b.text) === "string" ? data.failed.text : "",
        data: Array.isArray((_c = data.failed) == null ? void 0 : _c.data) ? data.failed.data.slice() : []
      },
      currentEntry: {
        person: String(((_d = data.currentEntry) == null ? void 0 : _d.person) || ""),
        qtyFromLine: String(((_e = data.currentEntry) == null ? void 0 : _e.qtyFromLine) || "1"),
        codeFromLine: String(((_f = data.currentEntry) == null ? void 0 : _f.codeFromLine) || "")
      }
    };
  }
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
  function saveAggregate(data) {
    try {
      setStorage(STATE_KEY, JSON.stringify(data));
    } catch (e) {
      log("error", `Failed to save ${STATE_KEY} to Storage`, e);
    }
  }
  function init() {
    migrateLocalStorageToGM();
    let raw = null;
    try {
      const rawStr = getStorage(STATE_KEY);
      raw = rawStr ? JSON.parse(rawStr) : null;
    } catch (e) {
      log("warn", `Failed to parse aggregate state ${STATE_KEY}`, e);
      raw = null;
    }
    const st = migrateState(raw, getStorage);
    currentState = st;
    saveAggregate(st);
    return st;
  }
  function get() {
    return currentState || null;
  }
  function getUI() {
    return (currentState == null ? void 0 : currentState.ui) || createDefaultUIState();
  }
  function setUI(part) {
    const st = currentState || createEmptyState$1();
    st.ui = Object.assign({}, st.ui, part);
    currentState = st;
    saveAggregate(st);
  }
  function setFlags(part) {
    const st = currentState || createEmptyState$1();
    st.flags = Object.assign({}, st.flags, part);
    currentState = st;
    saveAggregate(st);
  }
  function setQueue(products) {
    var _a, _b;
    const st = currentState || createEmptyState$1();
    st.queue = {
      products: Array.isArray(products) ? products.slice() : [],
      items: ((_a = st.queue) == null ? void 0 : _a.items) ? st.queue.items.slice() : [],
      mode: ((_b = st.queue) == null ? void 0 : _b.mode) || "edit"
    };
    currentState = st;
    saveAggregate(st);
  }
  function startQueueTracking(lines, parseFn) {
    const st = currentState || createEmptyState$1();
    const cleanLines = Array.isArray(lines) ? lines.map((s) => String(s || "").trim()).filter(Boolean) : [];
    const items = cleanLines.map((raw, idx) => {
      const parsed = parseFn(raw);
      return {
        id: idx + 1,
        raw,
        code: String(parsed.code || "").trim().toUpperCase(),
        quantity: Math.max(1, parseInt(parsed.quantity || "1", 10) || 1),
        person: String(parsed.person || "").trim(),
        status: "pending"
      };
    });
    st.queue = {
      products: cleanLines.slice(),
      items,
      mode: "track"
    };
    currentState = st;
    saveAggregate(st);
    return items;
  }
  function updateQueueItemStatus(id, status, detail) {
    var _a, _b, _c;
    const st = currentState || createEmptyState$1();
    const prevItems = ((_a = st.queue) == null ? void 0 : _a.items) || [];
    const nextItems = prevItems.map(
      (item) => item.id === id ? { ...item, status, detail: detail !== void 0 ? detail : item.detail } : item
    );
    st.queue = {
      products: ((_b = st.queue) == null ? void 0 : _b.products) ? st.queue.products.slice() : [],
      items: nextItems,
      mode: ((_c = st.queue) == null ? void 0 : _c.mode) || "track"
    };
    currentState = st;
    saveAggregate(st);
  }
  function setQueueMode(mode) {
    var _a, _b;
    const st = currentState || createEmptyState$1();
    st.queue = {
      products: ((_a = st.queue) == null ? void 0 : _a.products) ? st.queue.products.slice() : [],
      items: ((_b = st.queue) == null ? void 0 : _b.items) ? st.queue.items.slice() : [],
      mode
    };
    currentState = st;
    saveAggregate(st);
  }
  function setCaptured(list) {
    const st = currentState || createEmptyState$1();
    st.capturedProducts = Array.isArray(list) ? list.slice() : [];
    currentState = st;
    saveAggregate(st);
  }
  function setFailed(text, data) {
    const st = currentState || createEmptyState$1();
    st.failed = {
      text: String(text || ""),
      data: Array.isArray(data) ? data.slice() : []
    };
    currentState = st;
    saveAggregate(st);
  }
  function setCurrentEntry(part) {
    const st = currentState || createEmptyState$1();
    st.currentEntry = Object.assign({}, st.currentEntry, part);
    currentState = st;
    saveAggregate(st);
  }
  function hardReset() {
    removeStorage(STATE_KEY);
    removeStorage("nv_log_level");
    clearLogEntries();
    if (typeof GM_deleteValue !== "undefined") {
      LEGACY_KEYS.forEach((k) => {
        try {
          GM_deleteValue(k);
        } catch (e) {
          log("warn", `Failed to delete GM legacy key ${k} on hard reset`, e);
        }
      });
    }
    const st = createEmptyState$1();
    currentState = st;
    saveAggregate(st);
  }
  const HTML_ESCAPE_MAP = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  };
  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch] || ch);
  }
  function openHtmlBlobTab(html) {
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const win = window.open(url, "_blank", "noopener,noreferrer");
    if (!win) {
      URL.revokeObjectURL(url);
      reportError(
        "El navegador bloqueó la ventana emergente del reporte. Permite ventanas emergentes para este sitio e intenta de nuevo.",
        { ui: true, level: "warn", timeoutMs: 7e3 }
      );
      return null;
    }
    setTimeout(() => URL.revokeObjectURL(url), 6e4);
    return win;
  }
  function buildCopyScript(buttonId, targetId, successMsg, fallbackMsg) {
    return `<script>(function(){var btn=document.getElementById(${JSON.stringify(buttonId)});if(!btn)return;btn.addEventListener('click',function(){try{var sel=window.getSelection();var range=document.createRange();range.selectNodeContents(document.getElementById(${JSON.stringify(targetId)}));sel.removeAllRanges();sel.addRange(range);var ok=document.execCommand('copy');if(!ok)throw new Error('copy failed');alert(${JSON.stringify(successMsg)});}catch(e){alert(${JSON.stringify(fallbackMsg)});}});})();<\/script>`;
  }
  function groupProductsByPerson(list) {
    const norm = (s) => String(s || "").trim().replace(/\s+/g, " ");
    const groups = /* @__PURE__ */ new Map();
    for (const p of list) {
      const pname = norm(p.person);
      const key = pname || "(Sin nombre)";
      if (!groups.has(key)) {
        groups.set(key, { name: key, items: /* @__PURE__ */ new Map(), units: 0, value: 0 });
      }
      const g = groups.get(key);
      const code = p.code || "N/A";
      const qty = Number(p.quantity || 1);
      const value = (parsePrice(p.price) || 0) * qty;
      const prev = g.items.get(code) || { ...p, quantity: 0, person: pname };
      prev.quantity += qty;
      prev.name || (prev.name = p.name);
      prev.price || (prev.price = p.price);
      prev.catalogPrice || (prev.catalogPrice = p.catalogPrice);
      prev.image || (prev.image = p.image);
      prev.person = pname;
      g.items.set(code, prev);
      g.units += qty;
      g.value += value;
    }
    return Array.from(groups.values()).sort((a, b) => a.name.localeCompare(b.name));
  }
  async function openPrintableDoc(productMap) {
    var _a;
    let totalQty = 0;
    let totalValue = 0;
    productMap.forEach((p) => {
      const q = p.quantity || 1;
      totalQty += q;
      totalValue += (parsePrice(p.price) || 0) * q;
    });
    const allCaptured = ((_a = get()) == null ? void 0 : _a.capturedProducts) || [];
    const sourceList = allCaptured.length > 0 ? allCaptured : Array.from(productMap.values());
    const orderedGroups = groupProductsByPerson(sourceList);
    const namedGroups = orderedGroups.filter((g) => g.name !== "(Sin nombre)");
    const buildCardHTML = async (p, idx) => {
      const price = p.price ? toMoney(parsePrice(p.price)) : "";
      const cat = p.catalogPrice ? toMoney(parsePrice(p.catalogPrice)) : "";
      const jpgSrc = p.image ? await toJPEGDataURL(p.image, 88, 88, { scale: 1.8, quality: 0.92 }) : "";
      return `<div class="card" style="display:grid;grid-template-columns:88px 1fr;gap:8px;padding:8px;border:1px solid #e5e5e5;border-radius:10px;box-shadow:0 2px 6px rgba(0,0,0,.06);background:#fff;"><img src="${escapeHtml(jpgSrc)}" width="88" height="88" onerror="this.style.visibility='hidden'" style="width:88px;height:88px;object-fit:cover;border-radius:8px;border:1px solid #ddd;background:#fff;"><div><p style="margin:0;line-height:1.15;font-size:13px;"><strong>Producto ${idx}</strong> – <strong>Código:</strong> ${escapeHtml(p.code || "")} ${p.quantity > 1 ? `<strong>X${p.quantity}</strong>` : ""}<br><strong>Nombre:</strong> ${escapeHtml(p.name || "")}<br><strong>Precio:</strong> ${escapeHtml(price)} ${cat ? `<small>(Cat: ${escapeHtml(cat)})</small>` : ""}</p></div></div>`;
    };
    let bodyGridHTML = "";
    if (orderedGroups.length > 0) {
      const sections = await Promise.all(
        orderedGroups.map(async (g) => {
          const cards = await Promise.all(Array.from(g.items.values()).map((p, i) => buildCardHTML(p, i + 1)));
          return `<section class="person-section" style="margin:12px 0 8px 0;"><p class="person-h" style="margin:0 0 6px 0;line-height:1.15;font-size:14px;font-weight:700;">${escapeHtml(g.name)} – ${g.units} und – ${escapeHtml(toMoney(g.value))}</p><div class="grid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:8px;">${cards.join("\n")}</div></section>`;
        })
      );
      bodyGridHTML = sections.join("\n");
    } else {
      const cards = await Promise.all(Array.from(productMap.values()).map((p, i) => buildCardHTML(p, i + 1)));
      bodyGridHTML = `<div class="grid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:8px;">${cards.join("\n")}</div>`;
    }
    const perPersonHTML = namedGroups.length ? `<div class="perperson" style="margin:6px 0 8px 0;font-size:13px;"><p style="margin:0;line-height:1.15;"><strong>Totales por persona:</strong></p>${namedGroups.map((x) => `<p style="margin:0;line-height:1.15;">• <span class="pp-name">${escapeHtml(x.name)}</span> – ${x.units} und – ${escapeHtml(toMoney(x.value))}</p>`).join("")}</div>` : "";
    const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Productos capturados</title><style>html,body,div,section,p,ul,li{margin:0;padding:0}*{box-sizing:border-box}body{font-family:Arial,Helvetica,sans-serif;margin:16px;background:#fafafa;color:#222;line-height:1.15}.header{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:8px;flex-wrap:wrap}.header .btn{padding:6px 10px;border-radius:8px;border:1px solid #ccc;background:#fff;cursor:pointer}.summary{margin:4px 0 8px 0;font-size:13px}@media print{.header{display:none}}</style></head><body><div class="header"><div><strong>Productos capturados</strong></div><div><button class="btn" id="copy">Copiar todo</button><button class="btn" onclick="window.print()">Imprimir / PDF</button></div></div><div id="content"><div class="summary"><p style="margin:0;line-height:1.15;"><strong>Total unidades:</strong> ${totalQty}&nbsp;&nbsp;<strong>Total estimado:</strong> ${escapeHtml(toMoney(totalValue))}</p></div>${perPersonHTML}${bodyGridHTML}</div>${buildCopyScript("copy", "content", "Copiado. Ahora pégalo en Google Docs (Ctrl+V).", "No se pudo copiar automáticamente. Selecciona el contenido y copia (Ctrl+C).")}</body></html>`;
    return openHtmlBlobTab(html);
  }
  function openSubtotalsTable(productMap) {
    const sortedGroups = groupProductsByPerson(productMap.values());
    let globalTotal = 0;
    let globalQty = 0;
    sortedGroups.forEach((g) => {
      globalQty += g.units;
      globalTotal += g.value;
    });
    const rows = sortedGroups.map(
      (g) => `<tr><td style="padding:8px; border:1px solid #ccc;">${escapeHtml(g.name)}</td><td style="padding:8px; border:1px solid #ccc; text-align:center;">${g.units}</td><td style="padding:8px; border:1px solid #ccc; text-align:right;">${escapeHtml(toMoney(g.value))}</td></tr>`
    ).join("");
    const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Tabla de Subtotales</title><style>body{font-family:Arial,sans-serif;margin:24px;background:#fff;color:#222}table{border-collapse:collapse;width:100%;max-width:600px;margin-bottom:20px}th{background-color:#f5f5f5;padding:10px;border:1px solid #ccc;text-align:left}.header{display:flex;gap:8px;align-items:center;margin-bottom:12px}.btn{padding:8px 12px;border-radius:8px;border:1px solid #ccc;background:#fff;cursor:pointer}</style></head><body><div class="header"><button class="btn" id="copyBtn">Copiar Tabla</button><button class="btn" onclick="window.close()">Cerrar</button></div><table id="subtotalsTable"><thead><tr><th>Persona</th><th style="text-align:center;">Unidades</th><th style="text-align:right;">Subtotal</th></tr></thead><tbody>${rows}</tbody><tfoot><tr style="font-weight:bold; background-color:#f9f9f9;"><td style="padding:8px; border:1px solid #ccc;">TOTAL</td><td style="padding:8px; border:1px solid #ccc; text-align:center;">${globalQty}</td><td style="padding:8px; border:1px solid #ccc; text-align:right;">${escapeHtml(toMoney(globalTotal))}</td></tr></tfoot></table>${buildCopyScript("copyBtn", "subtotalsTable", "Tabla copiada al portapapeles. Pégala en Excel o Docs.", "Error al copiar.")}</body></html>`;
    return openHtmlBlobTab(html);
  }
  async function openFailedReport(productMap) {
    let totalQty = 0;
    productMap.forEach((p) => {
      totalQty += Number(p.quantity || 1);
    });
    const orderedGroups = groupProductsByPerson(productMap.values());
    const hasNamedGroups = orderedGroups.some((g) => g.name !== "(Sin nombre)");
    const buildCardHTML = async (p) => {
      const jpgSrc = p.image ? await toJPEGDataURL(p.image, 88, 88, { scale: 1.8, quality: 0.92 }) : "";
      return `<div class="card" style="display:grid;grid-template-columns:88px 1fr;gap:8px;padding:8px;border:1px solid #f5c6c6;border-radius:10px;background:#fffafa;"><img src="${escapeHtml(jpgSrc)}" width="88" height="88" onerror="this.style.visibility='hidden'" style="width:88px;height:88px;object-fit:cover;border-radius:8px;border:1px solid #fcc;background:#fff;"><div><p style="margin:0;line-height:1.15;font-size:13px;color:#333;"><strong>Código:</strong> ${escapeHtml(p.code || "")} ${p.quantity > 1 ? `<strong style="color:#c00">X${p.quantity}</strong>` : ""}<br><strong>Nombre:</strong> ${escapeHtml(p.name || "")}<br><span style="display:inline-block;margin-top:4px;padding:2px 6px;background:#fee;color:#c00;border-radius:4px;font-size:11px;font-weight:bold;">Agotado / No disponible</span></p></div></div>`;
    };
    let bodyGridHTML = "";
    if (orderedGroups.length > 0 && hasNamedGroups) {
      const sections = await Promise.all(
        orderedGroups.map(async (g) => {
          const cards = await Promise.all(Array.from(g.items.values()).map((p) => buildCardHTML(p)));
          return `<section class="person-section" style="margin:12px 0 8px 0;"><p class="person-h" style="margin:0 0 6px 0;line-height:1.15;font-size:14px;font-weight:700;color:#c00;">${escapeHtml(g.name)}</p><div class="grid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:8px;">${cards.join("\n")}</div></section>`;
        })
      );
      bodyGridHTML = sections.join("\n");
    } else {
      const cards = await Promise.all(Array.from(productMap.values()).map((p) => buildCardHTML(p)));
      bodyGridHTML = `<div class="grid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:8px;">${cards.join("\n")}</div>`;
    }
    const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Reporte de Agotados</title><style>html,body,div,section,p{margin:0;padding:0}*{box-sizing:border-box}body{font-family:Arial,sans-serif;margin:16px;background:#fafafa;color:#222;line-height:1.15}.header{display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;gap:8px;flex-wrap:wrap}.header .btn{padding:6px 10px;border-radius:8px;border:1px solid #ccc;background:#fff;cursor:pointer}@media print{.header{display:none}}</style></head><body><div class="header"><div><strong style="color:#c00;font-size:18px;">Reporte de Productos Agotados</strong></div><div><button class="btn" id="copy">Copiar para WhatsApp/Docs</button></div></div><div id="content"><p style="margin-bottom:12px;font-size:14px;"><strong>Total de productos no disponibles:</strong> ${totalQty}</p>${bodyGridHTML}</div>${buildCopyScript("copy", "content", "Copiado. Ahora pégalo en WhatsApp o Docs.", "Error al copiar.")}</body></html>`;
    return openHtmlBlobTab(html);
  }
  function drawLine(ctx, txt, x, y) {
    ctx.fillText(txt, x, y);
    return ctx.measureText(txt).width;
  }
  function drawWrap(ctx, text, x, y, maxWidth, lineHeight) {
    const words = String(text).split(/\s+/);
    let line = "";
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
  async function renderCardToPNG(p, i = 1) {
    const PAD = 18;
    const IMG = 120;
    const W = 1100;
    const H = 520;
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Failed to get 2D context");
    ctx.fillStyle = "#ffffff";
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
        log("debug", "Failed to render image to PNG canvas", e);
      }
    }
    if (!drewImage) {
      ctx.fillStyle = "#f3f3f3";
      ctx.fillRect(imgX, imgY, IMG, IMG);
      ctx.strokeStyle = "#d0d0d0";
      ctx.strokeRect(imgX + 0.5, imgY + 0.5, IMG - 1, IMG - 1);
      ctx.fillStyle = "#999999";
      ctx.font = "14px Arial";
      ctx.fillText("sin imagen", imgX + 24, imgY + IMG / 2 + 5);
    }
    const X0 = imgX + IMG + 20;
    let tRight = X0;
    let y = PAD + 10;
    ctx.fillStyle = "#111111";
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
    const priceN = parsePrice(p.price);
    const catN = parsePrice(p.catalogPrice);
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
  async function openDocsPNG(productMap) {
    const promises = Array.from(productMap.values()).map(async (p, i) => {
      try {
        const dataURL = await renderCardToPNG(p, i + 1);
        return `<img src="${escapeHtml(dataURL)}" style="max-width:100%;display:block;margin:10px 0;border:1px solid #eee;border-radius:8px">`;
      } catch (e) {
        log("error", "PNG embed fail", { code: p.code, e });
        return '<div style="padding:12px;border:1px solid #eee;border-radius:8px;background:#fafafa">Sin imagen (no compatible)</div>';
      }
    });
    const imgs = await Promise.all(promises);
    const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Docs – PNG incrustado (recortado)</title><style>body{font-family:Arial,Helvetica,sans-serif;margin:24px;background:#fff;color:#222}.header{display:flex;gap:8px;align-items:center;margin-bottom:12px}.btn{padding:8px 12px;border-radius:8px;border:1px solid #ccc;background:#fff;cursor:pointer}@media print{.header{display:none}}</style></head><body><div class="header"><button class="btn" id="copy">Copiar todo</button><button class="btn" onclick="window.print()">Imprimir / PDF</button></div><div id="content">${imgs.join("\n")}</div>${buildCopyScript("copy", "content", "Copiado. Ahora pégalo en Google Docs (Ctrl+V).", "No se pudo copiar automáticamente. Selecciona todo (Ctrl+A) y luego copia (Ctrl+C).")}</body></html>`;
    return openHtmlBlobTab(html);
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
  function setCooldown(message, ms = 1500, onSkip = null) {
    const bar = document.getElementById("nvCooldown");
    if (!bar) return;
    bar.replaceChildren();
    const info = document.createElement("div");
    info.className = "nv-cooldown-info";
    const msgSpan = document.createElement("span");
    msgSpan.textContent = String(message || "");
    info.appendChild(msgSpan);
    const timerSpan = document.createElement("span");
    timerSpan.className = "nv-cooldown-timer";
    info.appendChild(timerSpan);
    bar.appendChild(info);
    if (onSkip) {
      const skipBtn = document.createElement("button");
      skipBtn.type = "button";
      skipBtn.className = "nv-btn nv-btn--secondary nv-btn--sm";
      skipBtn.textContent = "Saltar y continuar";
      skipBtn.addEventListener("click", onSkip);
      bar.appendChild(skipBtn);
    }
    bar.classList.remove("nv-hidden");
    const startedAt = Date.now();
    if (window.__nvCooldownTimer) {
      clearInterval(window.__nvCooldownTimer);
    }
    const updateCountdown = () => {
      const remaining = Math.max(0, ms - (Date.now() - startedAt));
      timerSpan.textContent = `(reintento en ${Math.ceil(remaining / 1e3)}s)`;
      if (remaining <= 0 && window.__nvCooldownTimer) {
        clearInterval(window.__nvCooldownTimer);
        window.__nvCooldownTimer = null;
      }
    };
    updateCountdown();
    window.__nvCooldownTimer = window.setInterval(updateCountdown, 200);
  }
  function hideCooldown() {
    const bar = document.getElementById("nvCooldown");
    if (bar) {
      bar.classList.add("nv-hidden");
      bar.replaceChildren();
    }
    if (window.__nvCooldownTimer) {
      clearInterval(window.__nvCooldownTimer);
      window.__nvCooldownTimer = null;
    }
  }
  const DEFAULT_DRAWER_WIDTH = 370;
  const MIN_DRAWER_WIDTH = 320;
  const MAX_DRAWER_WIDTH = 720;
  const VIEWPORT_GUTTER = 48;
  const ABSOLUTE_MIN_FLOOR = 240;
  let activeLayoutController = null;
  function clampDrawerWidth(requestedWidth, viewportWidth = typeof window !== "undefined" ? window.innerWidth : 1024) {
    const safeViewport = Number.isFinite(viewportWidth) && viewportWidth > 0 ? viewportWidth : 1024;
    const maxAllowed = Math.max(
      Math.min(ABSOLUTE_MIN_FLOOR, safeViewport),
      Math.min(MAX_DRAWER_WIDTH, safeViewport - VIEWPORT_GUTTER)
    );
    const minAllowed = Math.min(MIN_DRAWER_WIDTH, maxAllowed);
    const candidate = Number.isFinite(requestedWidth) && requestedWidth > 0 ? requestedWidth : DEFAULT_DRAWER_WIDTH;
    return Math.round(Math.min(maxAllowed, Math.max(minAllowed, candidate)));
  }
  function applyDrawerWidth(drawer, requestedWidth, viewportWidth) {
    const clamped = clampDrawerWidth(requestedWidth, viewportWidth);
    drawer.style.width = `${clamped}px`;
    return clamped;
  }
  function applyDrawerVisibility(drawer, pill, isCollapsed) {
    drawer.classList.toggle("nv-hidden", isCollapsed);
    pill.classList.toggle("nv-hidden", !isCollapsed);
  }
  function teardownDrawerLayout() {
    if (activeLayoutController) {
      activeLayoutController.abort();
      activeLayoutController = null;
    }
  }
  function bindDrawerLayout(drawer, handle, onWidthCommit) {
    teardownDrawerLayout();
    const controller = new AbortController();
    activeLayoutController = controller;
    const { signal } = controller;
    let dragging = false;
    const stopDrag = () => {
      if (!dragging) return;
      dragging = false;
      handle.classList.remove("nv-resize-handle--active");
      const parsed = parseInt(drawer.style.width, 10);
      const finalWidth = clampDrawerWidth(
        Number.isFinite(parsed) ? parsed : drawer.getBoundingClientRect().width,
        window.innerWidth
      );
      drawer.style.width = `${finalWidth}px`;
      onWidthCommit(finalWidth);
    };
    handle.addEventListener(
      "pointerdown",
      (e) => {
        e.preventDefault();
        dragging = true;
        handle.classList.add("nv-resize-handle--active");
      },
      { signal }
    );
    window.addEventListener(
      "pointermove",
      (e) => {
        if (!dragging) return;
        const nextWidth = clampDrawerWidth(window.innerWidth - e.clientX, window.innerWidth);
        drawer.style.width = `${nextWidth}px`;
      },
      { signal }
    );
    window.addEventListener("pointerup", stopDrag, { signal });
    window.addEventListener("pointercancel", stopDrag, { signal });
    window.addEventListener(
      "resize",
      () => {
        const currentWidth = parseInt(drawer.style.width, 10) || DEFAULT_DRAWER_WIDTH;
        applyDrawerWidth(drawer, currentWidth, window.innerWidth);
      },
      { signal }
    );
    return controller;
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
      small.className = "nv-badge-failed";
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
  function createEmptyState(message) {
    const p = document.createElement("p");
    p.className = "nv-empty-state";
    p.textContent = message;
    return p;
  }
  function sortProductsByMode(list, mode) {
    const copy = list.slice();
    if (mode === "name") {
      copy.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
    } else if (mode === "price") {
      copy.sort((a, b) => parsePrice(a.price) - parsePrice(b.price));
    } else if (mode === "price_desc") {
      copy.sort((a, b) => parsePrice(b.price) - parsePrice(a.price));
    }
    return copy;
  }
  function createSortSelect(onSelect) {
    const select = document.createElement("select");
    select.className = "nv-select";
    [
      { value: "", text: "Ordenar..." },
      { value: "name", text: "Nombre (A-Z)" },
      { value: "price", text: "Precio (asc)" },
      { value: "price_desc", text: "Precio (desc)" }
    ].forEach((opt) => {
      const option = document.createElement("option");
      option.value = opt.value;
      option.textContent = opt.text;
      select.appendChild(option);
    });
    select.addEventListener("change", () => onSelect(select.value));
    return select;
  }
  function createButton(text, variant, onClick, id) {
    const btn = document.createElement("button");
    btn.type = "button";
    if (id) btn.id = id;
    btn.className = `nv-btn nv-btn--${variant} nv-btn--sm`;
    btn.textContent = text;
    btn.addEventListener("click", onClick);
    return btn;
  }
  function renderCapturedTab(container, callbacks) {
    var _a;
    container.replaceChildren();
    container.className = "nv-tab-panel";
    const capturedProducts = (((_a = get()) == null ? void 0 : _a.capturedProducts) || []).slice();
    const controls = document.createElement("div");
    controls.className = "nv-list-controls";
    controls.appendChild(
      createSortSelect((mode) => {
        var _a2;
        if (!mode) return;
        setCaptured(sortProductsByMode(((_a2 = get()) == null ? void 0 : _a2.capturedProducts) || [], mode));
        renderCapturedTab(container, callbacks);
      })
    );
    controls.appendChild(
      createButton("Docs (HTML)", "primary", () => {
        void openPrintableDoc(dedupeProducts(capturedProducts));
      })
    );
    controls.appendChild(
      createButton("Docs (PNG)", "primary", () => {
        void openDocsPNG(dedupeProducts(capturedProducts));
      })
    );
    controls.appendChild(
      createButton("Tabla de Subtotales", "secondary", () => {
        openSubtotalsTable(dedupeProducts(capturedProducts, { perPerson: true }));
      })
    );
    controls.appendChild(
      createButton(
        "Limpiar capturados",
        "danger",
        () => {
          var _a2;
          return (_a2 = callbacks.onClearCaptured) == null ? void 0 : _a2.call(callbacks);
        },
        "clearCapturedProducts"
      )
    );
    container.appendChild(controls);
    if (capturedProducts.length === 0) {
      container.appendChild(createEmptyState("No hay productos capturados."));
      return;
    }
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
    container.appendChild(frag);
  }
  function renderFailedTab(container, callbacks, onRetryRedirect) {
    container.replaceChildren();
    container.className = "nv-tab-panel";
    const st = get();
    const details = ((st == null ? void 0 : st.failed.data) || []).slice();
    const controls = document.createElement("div");
    controls.className = "nv-list-controls";
    controls.appendChild(
      createSortSelect((mode) => {
        if (!mode) return;
        const current = get();
        if (!current) return;
        setFailed(current.failed.text, sortProductsByMode(current.failed.data, mode));
        renderFailedTab(container, callbacks, onRetryRedirect);
      })
    );
    const reportBtn = createButton("Reporte de Agotados", "primary", async () => {
      reportBtn.textContent = "Generando...";
      try {
        await openFailedReport(dedupeProducts(details, { perPerson: true }));
      } finally {
        reportBtn.textContent = "Reporte de Agotados";
      }
    });
    controls.appendChild(reportBtn);
    controls.appendChild(
      createButton("Reintentar fallidos → cola", "secondary", () => {
        const current = get();
        const failedText = ((current == null ? void 0 : current.failed.text) || "").trim();
        if (!failedText) {
          alert("No hay fallidos");
          return;
        }
        const lines = failedText.split("\n").filter(Boolean);
        setQueue([...lines, ...(current == null ? void 0 : current.queue.products) || []]);
        setQueueMode("edit");
        setFailed("", []);
        alert(`Reinyectados ${lines.length} productos a la cola`);
        onRetryRedirect();
      })
    );
    controls.appendChild(
      createButton(
        "Limpiar fallidos",
        "danger",
        () => {
          var _a;
          return (_a = callbacks.onClearFailed) == null ? void 0 : _a.call(callbacks);
        },
        "clearFailedProducts"
      )
    );
    container.appendChild(controls);
    const detailsDiv = document.createElement("div");
    detailsDiv.id = "failedProductsDetails";
    container.appendChild(detailsDiv);
    if (details.length === 0) {
      detailsDiv.appendChild(createEmptyState("No hay productos fallidos."));
      return;
    }
    const productMap = dedupeProducts(details, { perPerson: true });
    let totalQty = 0;
    let totalValue = 0;
    productMap.forEach((p) => {
      const qty = p.quantity || 1;
      totalQty += qty;
      totalValue += (parsePrice(p.price) || 0) * qty;
    });
    const frag = document.createDocumentFragment();
    frag.appendChild(renderSummary(totalQty, totalValue));
    let index = 1;
    productMap.forEach((product) => {
      frag.appendChild(renderProductItem(product, index++, { type: "failed", label: "Fallido" }));
    });
    detailsDiv.appendChild(frag);
  }
  async function copyTextWithFallback(text) {
    var _a;
    if (typeof navigator !== "undefined" && ((_a = navigator.clipboard) == null ? void 0 : _a.writeText)) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
      }
    }
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.className = "nv-hidden";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = typeof document.execCommand === "function" ? document.execCommand("copy") : false;
    } finally {
      ta.remove();
    }
    return ok;
  }
  function renderLogsTab(container) {
    container.replaceChildren();
    container.className = "nv-tab-panel";
    const controls = document.createElement("div");
    controls.className = "nv-log-controls";
    const copyBtn = document.createElement("button");
    copyBtn.id = "nvCopyLogsBtn";
    copyBtn.type = "button";
    copyBtn.className = "nv-btn nv-btn--primary nv-btn--sm";
    copyBtn.textContent = "Copiar todo";
    copyBtn.addEventListener("click", async () => {
      const text = formatLogsForClipboard();
      if (!text) return;
      const copied = await copyTextWithFallback(text);
      copyBtn.textContent = copied ? "¡Copiado!" : "Error al copiar";
      setTimeout(() => {
        if (copyBtn.isConnected) copyBtn.textContent = "Copiar todo";
      }, 1500);
    });
    const clearBtn = document.createElement("button");
    clearBtn.id = "nvClearLogsBtn";
    clearBtn.type = "button";
    clearBtn.className = "nv-btn nv-btn--secondary nv-btn--sm";
    clearBtn.textContent = "Limpiar";
    clearBtn.addEventListener("click", () => clearLogEntries());
    controls.append(copyBtn, clearBtn);
    container.appendChild(controls);
    const entries2 = getLogEntries();
    if (entries2.length === 0) {
      const empty = document.createElement("p");
      empty.className = "nv-empty-state";
      empty.textContent = "No hay registros en esta sesión.";
      container.appendChild(empty);
      return;
    }
    const list = document.createElement("div");
    list.className = "nv-log-list";
    entries2.forEach((entry) => {
      const row = document.createElement("div");
      row.className = "nv-log-row";
      const ts = document.createElement("span");
      ts.className = "nv-log-ts";
      ts.textContent = `[${entry.ts}]`;
      const lvl = document.createElement("span");
      lvl.className = `nv-log-level nv-log-level--${entry.level}`;
      lvl.textContent = `[${entry.level.toUpperCase()}]`;
      const msg = document.createElement("span");
      msg.className = "nv-log-msg";
      msg.textContent = entry.message;
      row.append(ts, lvl, msg);
      list.appendChild(row);
    });
    container.appendChild(list);
  }
  const STATUS_LABELS = {
    pending: "Pendiente",
    processing: "Procesando",
    added: "Agregado",
    agotado: "Agotado",
    error: "Error"
  };
  function appendRouteBannerIfNeeded(container) {
    if (isOrderEntryPage()) return;
    const banner = document.createElement("div");
    banner.className = "nv-route-banner";
    banner.textContent = "Abre https://oficinavirtual.novaventa.com/realizar-pedido para iniciar la automatización.";
    container.appendChild(banner);
  }
  function getEditableQueueText() {
    var _a;
    const q = (_a = get()) == null ? void 0 : _a.queue;
    if (!q) return "";
    if (q.items.length > 0) return q.items.map((i) => i.raw).join("\n");
    return q.products.join("\n");
  }
  function renderEditMode(container, callbacks) {
    var _a;
    const label = document.createElement("label");
    label.className = "nv-label";
    label.htmlFor = "productsInput";
    label.textContent = "Lista de productos (codigo[-cantidad] persona):";
    container.appendChild(label);
    const isAdding = Boolean((_a = get()) == null ? void 0 : _a.flags.isAddingProducts);
    const textarea = document.createElement("textarea");
    textarea.id = "productsInput";
    textarea.className = "nv-textarea";
    textarea.rows = 8;
    textarea.value = getEditableQueueText();
    textarea.disabled = isAdding;
    container.appendChild(textarea);
    const actionRow = document.createElement("div");
    actionRow.className = "nv-action-row";
    const startBtn = document.createElement("button");
    startBtn.id = "startAdding";
    startBtn.type = "button";
    startBtn.className = "nv-btn nv-btn--primary nv-btn--full";
    startBtn.textContent = "Agregar productos";
    startBtn.classList.toggle("nv-hidden", isAdding);
    startBtn.addEventListener("click", () => {
      var _a2;
      return (_a2 = callbacks.onStartAdding) == null ? void 0 : _a2.call(callbacks, textarea.value);
    });
    const stopBtn = document.createElement("button");
    stopBtn.id = "stopAdding";
    stopBtn.type = "button";
    stopBtn.className = "nv-btn nv-btn--danger nv-btn--full";
    stopBtn.textContent = "Detener automatización";
    stopBtn.classList.toggle("nv-hidden", !isAdding);
    stopBtn.addEventListener("click", () => {
      var _a2;
      return (_a2 = callbacks.onStopAdding) == null ? void 0 : _a2.call(callbacks);
    });
    actionRow.append(startBtn, stopBtn);
    container.appendChild(actionRow);
  }
  function renderTrackMode(container, callbacks) {
    const st = get();
    const items = (st == null ? void 0 : st.queue.items) || [];
    const isAdding = Boolean(st == null ? void 0 : st.flags.isAddingProducts);
    const counts = { pending: 0, processing: 0, added: 0, agotado: 0, error: 0 };
    items.forEach((item) => {
      counts[item.status]++;
    });
    const summary = document.createElement("div");
    summary.className = "nv-queue-summary";
    summary.textContent = `Total: ${items.length} · Agregados: ${counts.added} · Agotados: ${counts.agotado} · Errores: ${counts.error} · Pendientes: ${counts.pending + counts.processing}`;
    container.appendChild(summary);
    const actionRow = document.createElement("div");
    actionRow.className = "nv-action-row";
    if (isAdding) {
      const stopBtn = document.createElement("button");
      stopBtn.id = "stopAdding";
      stopBtn.type = "button";
      stopBtn.className = "nv-btn nv-btn--danger nv-btn--full";
      stopBtn.textContent = "Detener automatización";
      stopBtn.addEventListener("click", () => {
        var _a;
        return (_a = callbacks.onStopAdding) == null ? void 0 : _a.call(callbacks);
      });
      actionRow.appendChild(stopBtn);
    } else {
      const editBtn = document.createElement("button");
      editBtn.id = "nvEditQueueBtn";
      editBtn.type = "button";
      editBtn.className = "nv-btn nv-btn--secondary nv-btn--sm";
      editBtn.textContent = "Editar / Nueva lista";
      editBtn.addEventListener("click", () => {
        setQueueMode("edit");
        renderQueueTab(container, callbacks);
      });
      actionRow.appendChild(editBtn);
      const retryItems = items.filter((i) => i.status === "agotado" || i.status === "error");
      if (retryItems.length > 0) {
        const retryBtn = document.createElement("button");
        retryBtn.id = "nvRetryTrackFailedBtn";
        retryBtn.type = "button";
        retryBtn.className = "nv-btn nv-btn--primary nv-btn--sm";
        retryBtn.textContent = `Reintentar fallidos (${retryItems.length})`;
        retryBtn.addEventListener("click", () => {
          var _a;
          setFailed("", []);
          (_a = callbacks.onStartAdding) == null ? void 0 : _a.call(callbacks, retryItems.map((i) => i.raw).join("\n"));
        });
        actionRow.appendChild(retryBtn);
      }
    }
    container.appendChild(actionRow);
    const list = document.createElement("div");
    list.className = "nv-queue-list";
    items.forEach((item) => {
      const row = document.createElement("div");
      row.className = `nv-queue-row nv-status--${item.status}`;
      row.dataset.nvQueueId = String(item.id);
      const main = document.createElement("div");
      main.className = "nv-queue-row-main";
      const title = document.createElement("span");
      title.className = "nv-queue-row-title";
      title.textContent = `${item.code}${item.quantity > 1 ? ` ×${item.quantity}` : ""}${item.person ? ` · ${item.person}` : ""}`;
      main.appendChild(title);
      if (item.detail) {
        const sub = document.createElement("span");
        sub.className = "nv-queue-row-sub";
        sub.textContent = item.detail;
        main.appendChild(sub);
      }
      const badge = document.createElement("span");
      badge.className = "nv-queue-badge";
      badge.textContent = STATUS_LABELS[item.status];
      row.append(main, badge);
      list.appendChild(row);
    });
    container.appendChild(list);
  }
  function syncQueueTabState(container, callbacks = {}) {
    const st = get();
    const mode = (st == null ? void 0 : st.queue.mode) === "track" && st.queue.items.length > 0 ? "track" : "edit";
    if (mode === "track" || container.dataset.nvQueueMode !== mode) {
      renderQueueTab(container, callbacks);
      return;
    }
    const isAdding = Boolean(st == null ? void 0 : st.flags.isAddingProducts);
    const textarea = container.querySelector("#productsInput");
    if (textarea) {
      textarea.disabled = isAdding;
      if (document.activeElement !== textarea) {
        textarea.value = getEditableQueueText();
      }
    }
    const startBtn = container.querySelector("#startAdding");
    const stopBtn = container.querySelector("#stopAdding");
    startBtn == null ? void 0 : startBtn.classList.toggle("nv-hidden", isAdding);
    stopBtn == null ? void 0 : stopBtn.classList.toggle("nv-hidden", !isAdding);
  }
  function renderQueueTab(container, callbacks) {
    const st = get();
    const mode = (st == null ? void 0 : st.queue.mode) === "track" && st.queue.items.length > 0 ? "track" : "edit";
    container.replaceChildren();
    container.className = "nv-tab-panel";
    container.dataset.nvQueueMode = mode;
    appendRouteBannerIfNeeded(container);
    if (mode === "track") {
      renderTrackMode(container, callbacks);
    } else {
      renderEditMode(container, callbacks);
    }
  }
  let appCallbacks$1 = {};
  let unsubscribeLogs = null;
  function getCounts() {
    const st = get();
    const queueTotal = (st == null ? void 0 : st.queue.mode) === "track" && st.queue.items.length > 0 ? st.queue.items.length : (st == null ? void 0 : st.queue.products.length) || 0;
    return {
      queue: queueTotal,
      captured: (st == null ? void 0 : st.capturedProducts.length) || 0,
      failed: (st == null ? void 0 : st.failed.data.length) || 0,
      logs: getLogEntries().length
    };
  }
  function updateBadgesAndPill() {
    var _a;
    const counts = getCounts();
    const isAdding = Boolean((_a = get()) == null ? void 0 : _a.flags.isAddingProducts);
    const setTabText = (tab, label) => {
      const btn = document.querySelector(`[data-nv-tab="${tab}"]`);
      if (btn) btn.textContent = label;
    };
    setTabText("queue", `Cola (${counts.queue})`);
    setTabText("captured", `Capturados (${counts.captured})`);
    setTabText("failed", `Fallidos (${counts.failed})`);
    setTabText("logs", `Logs (${counts.logs})`);
    const pill = document.getElementById("nvFloatingPill");
    if (pill) {
      pill.textContent = isAdding ? `Novaventa (${counts.queue} en cola)` : `Novaventa (${counts.captured})`;
    }
  }
  function applyActiveTabUI(activeTab) {
    const tabs = ["queue", "captured", "failed", "logs"];
    tabs.forEach((tab) => {
      const btn = document.querySelector(`[data-nv-tab="${tab}"]`);
      btn == null ? void 0 : btn.classList.toggle("nv-tab-btn--active", tab === activeTab);
      const panel = document.getElementById(`nvPanel_${tab}`);
      panel == null ? void 0 : panel.classList.toggle("nv-hidden", tab !== activeTab);
    });
  }
  function switchDrawerTab(tab) {
    setUI({ activeTab: tab });
    applyActiveTabUI(tab);
  }
  function collapseDrawer() {
    const drawer = document.getElementById("nvDrawerRoot");
    const pill = document.getElementById("nvFloatingPill");
    setUI({ isCollapsed: true });
    if (drawer && pill) applyDrawerVisibility(drawer, pill, true);
  }
  function expandDrawer(callbacks = appCallbacks$1) {
    const drawer = document.getElementById("nvDrawerRoot");
    const pill = document.getElementById("nvFloatingPill");
    setUI({ isCollapsed: false });
    if (!drawer || !pill) {
      injectUI(callbacks);
      return;
    }
    applyDrawerVisibility(drawer, pill, false);
  }
  function resetDrawerLayout(callbacks = appCallbacks$1) {
    setUI({ isCollapsed: false, drawerWidth: DEFAULT_DRAWER_WIDTH, activeTab: "queue" });
    const drawer = document.getElementById("nvDrawerRoot");
    const pill = document.getElementById("nvFloatingPill");
    if (!drawer || !pill) {
      injectUI(callbacks);
      return;
    }
    applyDrawerWidth(drawer, DEFAULT_DRAWER_WIDTH);
    applyDrawerVisibility(drawer, pill, false);
    applyActiveTabUI("queue");
  }
  function createHeaderButton(text, title, onClick, id) {
    const btn = document.createElement("button");
    btn.type = "button";
    if (id) btn.id = id;
    btn.className = "nv-header-btn";
    btn.textContent = text;
    btn.title = title;
    btn.addEventListener("click", onClick);
    return btn;
  }
  function showCapturedProducts() {
    const panel = document.getElementById("nvPanel_captured");
    if (panel) renderCapturedTab(panel, appCallbacks$1);
    updateBadgesAndPill();
  }
  function showFailedProductsDetails() {
    const panel = document.getElementById("nvPanel_failed");
    if (panel) {
      renderFailedTab(panel, appCallbacks$1, () => {
        const queuePanel = document.getElementById("nvPanel_queue");
        if (queuePanel) syncQueueTabState(queuePanel, appCallbacks$1);
        switchDrawerTab("queue");
        showFailedProductsDetails();
      });
    }
    updateBadgesAndPill();
  }
  function refreshLogsPanel() {
    const panel = document.getElementById("nvPanel_logs");
    if (panel) renderLogsTab(panel);
    updateBadgesAndPill();
  }
  function syncLogToggleButton() {
    const btn = document.getElementById("nvLogButton");
    if (!btn) return;
    const active = isDebugEnabled();
    btn.textContent = active ? "Log: ON" : "Log: OFF";
    btn.classList.toggle("nv-header-btn--active", active);
  }
  function ensureFloatingPill(isCollapsed) {
    let pill = document.getElementById("nvFloatingPill");
    if (!pill) {
      pill = document.createElement("button");
      pill.id = "nvFloatingPill";
      pill.type = "button";
      pill.title = "Abrir panel Novaventa";
      pill.addEventListener("click", () => expandDrawer(appCallbacks$1));
      (document.body || document.documentElement).prepend(pill);
    }
    pill.classList.toggle("nv-hidden", !isCollapsed);
    return pill;
  }
  function pauseObserverBriefly(fn) {
    try {
      window.__nvUiObserverPaused = true;
    } catch (e) {
      log("debug", "Failed to pause observer", e);
    }
    try {
      fn();
    } finally {
      setTimeout(() => {
        try {
          window.__nvUiObserverPaused = false;
        } catch (e) {
          log("debug", "Failed to unpause observer", e);
        }
      }, 0);
    }
  }
  function injectUI(callbacks) {
    appCallbacks$1 = callbacks || {};
    pauseObserverBriefly(() => {
      var _a;
      const uiSt = getUI();
      const pill = ensureFloatingPill(uiSt.isCollapsed);
      const existing = document.getElementById("nvDrawerRoot");
      if (existing) {
        applyDrawerWidth(existing, uiSt.drawerWidth);
        applyDrawerVisibility(existing, pill, uiSt.isCollapsed);
        applyActiveTabUI(uiSt.activeTab);
        syncLogToggleButton();
        const queuePanel2 = document.getElementById("nvPanel_queue");
        if (queuePanel2) syncQueueTabState(queuePanel2, appCallbacks$1);
        updateBadgesAndPill();
        return;
      }
      const drawer = document.createElement("aside");
      drawer.id = "nvDrawerRoot";
      applyDrawerWidth(drawer, uiSt.drawerWidth);
      applyDrawerVisibility(drawer, pill, uiSt.isCollapsed);
      const handle = document.createElement("div");
      handle.id = "nvResizeHandle";
      handle.className = "nv-resize-handle";
      handle.title = "Arrastra para ajustar el ancho";
      drawer.appendChild(handle);
      const shell = document.createElement("div");
      shell.className = "nv-drawer-shell";
      const header = document.createElement("header");
      header.className = "nv-drawer-header";
      const title = document.createElement("span");
      title.className = "nv-drawer-title";
      title.textContent = "Novaventa Pedidos";
      header.appendChild(title);
      const actions = document.createElement("div");
      actions.className = "nv-header-actions";
      actions.appendChild(createHeaderButton("↺", "Restaurar ancho por defecto", () => resetDrawerLayout(appCallbacks$1), "nvResetWidthBtn"));
      const logBtn = createHeaderButton("Log: OFF", "Activar/desactivar logs detallados (debug)", () => {
        setLogLevel(isDebugEnabled() ? "info" : "debug");
        syncLogToggleButton();
      }, "nvLogButton");
      actions.appendChild(logBtn);
      actions.appendChild(createHeaderButton("JSON", "Exportar respaldo JSON", () => {
        const current = get();
        if (current) exportBackup(current);
      }));
      actions.appendChild(createHeaderButton("Reset", "Borrar historial y configuración", () => {
        if (confirm("¿Estás seguro de borrar TODO el historial de productos y la configuración? Esta acción no se puede deshacer.")) {
          hardReset();
          window.location.reload();
        }
      }));
      actions.appendChild(createHeaderButton("»", "Minimizar panel", collapseDrawer, "nvCollapseBtn"));
      header.appendChild(actions);
      shell.appendChild(header);
      const tabBar = document.createElement("nav");
      tabBar.className = "nv-tab-bar";
      ["queue", "captured", "failed", "logs"].forEach((tab) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "nv-tab-btn";
        btn.dataset.nvTab = tab;
        btn.addEventListener("click", () => switchDrawerTab(tab));
        tabBar.appendChild(btn);
      });
      shell.appendChild(tabBar);
      const cooldownBar = document.createElement("div");
      cooldownBar.id = "nvCooldown";
      cooldownBar.className = "nv-cooldown nv-hidden";
      shell.appendChild(cooldownBar);
      const body = document.createElement("div");
      body.className = "nv-tab-body";
      const queuePanel = document.createElement("div");
      queuePanel.id = "nvPanel_queue";
      const capturedPanel = document.createElement("div");
      capturedPanel.id = "nvPanel_captured";
      const failedPanel = document.createElement("div");
      failedPanel.id = "nvPanel_failed";
      const logsPanel = document.createElement("div");
      logsPanel.id = "nvPanel_logs";
      body.append(queuePanel, capturedPanel, failedPanel, logsPanel);
      shell.appendChild(body);
      drawer.appendChild(shell);
      (document.body || document.documentElement).prepend(drawer);
      syncLogToggleButton();
      renderQueueTab(queuePanel, appCallbacks$1);
      applyActiveTabUI(uiSt.activeTab);
      bindDrawerLayout(drawer, handle, (width) => setUI({ drawerWidth: width }));
      unsubscribeLogs == null ? void 0 : unsubscribeLogs();
      unsubscribeLogs = subscribeLogs(() => {
        syncLogToggleButton();
        refreshLogsPanel();
      });
      showCapturedProducts();
      showFailedProductsDetails();
      refreshLogsPanel();
      (_a = appCallbacks$1.onInit) == null ? void 0 : _a.call(appCallbacks$1);
      updateBadgesAndPill();
    });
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
  function commitCapturedProduct(productData) {
    const st = get();
    const capturedProducts = st.capturedProducts.slice();
    capturedProducts.push(productData);
    setCaptured(capturedProducts);
    showCapturedProducts();
    return productData;
  }
  function captureAgotadoProductData(baseProduct, warningInfo) {
    const st = get();
    const enriched = {
      ...baseProduct,
      code: baseProduct.code || (warningInfo == null ? void 0 : warningInfo.cl) || "",
      name: baseProduct.name || (warningInfo == null ? void 0 : warningInfo.name) || "",
      variant: (warningInfo == null ? void 0 : warningInfo.page) ? `Pág. ${warningInfo.page}` : baseProduct.variant || ""
    };
    const arr = st.failed.data.slice();
    arr.push(enriched);
    setFailed(st.failed.text, arr);
    showFailedProductsDetails();
    log("info", "Agotado capturado (datos)", enriched);
    return enriched;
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
  async function waitForTypeaheadResult(root, expectedCode, opts) {
    const { timeouts, shouldAbort, delayFn } = opts;
    await clearSearchInput(root, delayFn);
    await waitForCondition(() => getTypeaheadOptions(root).length === 0, {
      timeoutMs: Math.min(800, timeouts.clearSelectedMs),
      intervalMs: Math.min(100, timeouts.pollMs),
      shouldAbort,
      delayFn
    });
    if (shouldAbort()) return { kind: "aborted" };
    const searchInput = getSearchInput(root);
    if (!searchInput) return { kind: "missing_input" };
    const staleNoResultsEl = getNoResultsElement(root);
    setReactInputValue(searchInput, expectedCode);
    const searchStartedAt = Date.now();
    let skipped = false;
    let result = null;
    try {
      setCooldown(`Buscando código ${expectedCode}...`, timeouts.searchMs, () => {
        skipped = true;
      });
      result = await waitForCondition(
        () => {
          const matched = findTypeaheadOptionByCode(root, expectedCode);
          if (matched) return { kind: "found", option: matched };
          const currentNoResultsEl = getNoResultsElement(root);
          if (!currentNoResultsEl) return null;
          if (currentNoResultsEl !== staleNoResultsEl) {
            return { kind: "no_results" };
          }
          if (Date.now() - searchStartedAt >= timeouts.staleNoResultsGraceMs) {
            return { kind: "no_results" };
          }
          return null;
        },
        {
          timeoutMs: timeouts.searchMs,
          intervalMs: timeouts.pollMs,
          shouldAbort: () => skipped || shouldAbort(),
          delayFn
        }
      );
    } finally {
      hideCooldown();
    }
    if (shouldAbort()) return { kind: "aborted" };
    if (skipped) return { kind: "skipped" };
    if (!result) return { kind: "timeout" };
    return result;
  }
  async function submitSelectedAndAwaitOutcome(root, expectedCode, addBtn, opts) {
    const { timeouts, shouldAbort, delayFn } = opts;
    const priorWarning = extractWarningAgotadoInfo();
    const priorEl = (priorWarning == null ? void 0 : priorWarning.el) ?? null;
    const priorCl = (priorWarning == null ? void 0 : priorWarning.cl) ?? "";
    addBtn.click();
    const race = await waitForCondition(
      () => {
        const info = extractWarningAgotadoInfo();
        if (info && info.cl === expectedCode && (info.el !== priorEl || priorCl !== expectedCode)) {
          return { kind: "agotado", warningInfo: info };
        }
        if (!getSelectedProductCard(root) && Boolean(getSearchInput(root))) {
          return { kind: "reset" };
        }
        return null;
      },
      {
        timeoutMs: timeouts.resetMs,
        intervalMs: timeouts.pollMs,
        shouldAbort,
        delayFn
      }
    );
    if (shouldAbort()) return { outcome: "aborted" };
    if ((race == null ? void 0 : race.kind) === "agotado") {
      return { outcome: "agotado", warningInfo: race.warningInfo };
    }
    if ((race == null ? void 0 : race.kind) === "reset") {
      await delayFn(timeouts.postResetSettleMs);
      if (shouldAbort()) return { outcome: "aborted" };
      const settled = extractWarningAgotadoInfo();
      if (settled && settled.cl === expectedCode) {
        return { outcome: "agotado", warningInfo: settled };
      }
      return { outcome: "added", resetTimedOut: false };
    }
    const fallbackWarning = extractWarningAgotadoInfo();
    if (fallbackWarning && fallbackWarning.cl === expectedCode) {
      return { outcome: "agotado", warningInfo: fallbackWarning };
    }
    return { outcome: "added", resetTimedOut: true };
  }
  function createOrderRunner(deps = {}) {
    var _a, _b, _c, _d, _e, _f, _g;
    const delayFn = deps.delayFn ?? delay;
    const randomDelayFn = deps.randomDelayFn ?? randomDelay;
    const alertFn = deps.alertFn ?? ((msg) => alert(msg));
    const isOrderEntryPageFn = deps.isOrderEntryPageFn ?? (() => isOrderEntryPage());
    const getOrderBarRootFn = deps.getOrderBarRootFn ?? (() => getOrderBarRoot());
    const timeouts = {
      clearSelectedMs: ((_a = deps.timeouts) == null ? void 0 : _a.clearSelectedMs) ?? 4e3,
      searchMs: ((_b = deps.timeouts) == null ? void 0 : _b.searchMs) ?? 1e4,
      selectMs: ((_c = deps.timeouts) == null ? void 0 : _c.selectMs) ?? 6e3,
      resetMs: ((_d = deps.timeouts) == null ? void 0 : _d.resetMs) ?? 8e3,
      pollMs: ((_e = deps.timeouts) == null ? void 0 : _e.pollMs) ?? 200,
      staleNoResultsGraceMs: ((_f = deps.timeouts) == null ? void 0 : _f.staleNoResultsGraceMs) ?? 4500,
      postResetSettleMs: ((_g = deps.timeouts) == null ? void 0 : _g.postResetSettleMs) ?? 400
    };
    let activeRunId = 0;
    const isRunActive = (runId) => {
      var _a2;
      return runId === activeRunId && Boolean((_a2 = get()) == null ? void 0 : _a2.flags.isAddingProducts);
    };
    const syncUi = () => {
      var _a2;
      return (_a2 = deps.onUiSync) == null ? void 0 : _a2.call(deps);
    };
    const handleError = (errorMessage) => {
      activeRunId++;
      hideCooldown();
      reportError(errorMessage, { ui: true, level: "error" });
      setFlags({ isAddingProducts: false });
      syncUi();
      alertFn(errorMessage);
    };
    const appendFailedLine = (rawLine) => {
      const st = get();
      setFailed(`${st.failed.text || ""}${rawLine}
`, st.failed.data);
    };
    const advanceQueue = () => {
      const st = get();
      const nextQueue = st.queue.products.slice();
      nextQueue.shift();
      setQueue(nextQueue);
      syncUi();
    };
    const failAndAdvance = async (runId, itemId, rawLine, message, status, detail, sourceEl, root, agotadoFallback) => {
      appendFailedLine(rawLine);
      if (agotadoFallback) {
        captureAgotadoProductData(agotadoFallback.base, agotadoFallback.warning);
      } else {
        captureFailedProductData(sourceEl);
      }
      showFailedProductsDetails();
      if (itemId !== null) updateQueueItemStatus(itemId, status, detail);
      reportError(message, { ui: true, level: "warn", timeoutMs: 4500 });
      if (root) {
        await clearSelectedProduct(root, {
          timeoutMs: timeouts.clearSelectedMs,
          shouldAbort: () => !isRunActive(runId),
          delayFn
        });
        await clearSearchInput(root, delayFn);
      }
      if (!isRunActive(runId)) return;
      advanceQueue();
      await randomDelayFn(500, 900);
      await processNext(runId);
    };
    const resolveActiveItem = () => {
      const st = get();
      if (st.queue.products.length === 0) return null;
      if (st.queue.items.length === 0) {
        startQueueTracking(st.queue.products, parseEntryLine);
      }
      const items = get().queue.items;
      const active = items.find((i) => i.status === "pending" || i.status === "processing");
      return { rawLine: get().queue.products[0], itemId: active ? active.id : null };
    };
    const processNext = async (runId = activeRunId) => {
      if (!isRunActive(runId)) return;
      const active = resolveActiveItem();
      if (!active) {
        setFlags({ isAddingProducts: false });
        syncUi();
        alertFn("¡Todos los productos de la cola han sido procesados!");
        return;
      }
      const { rawLine, itemId } = active;
      const { code, quantity, person } = parseEntryLine(rawLine);
      if (!code) {
        if (itemId !== null) updateQueueItemStatus(itemId, "error", "Código inválido");
        handleError("Código de producto inválido en la cola.");
        return;
      }
      if (!isOrderEntryPageFn()) {
        handleError("Abre https://oficinavirtual.novaventa.com/realizar-pedido para ejecutar la automatización.");
        return;
      }
      const root = getOrderBarRootFn();
      if (!root) {
        handleError("No se encontró la barra de búsqueda de pedidos en /realizar-pedido.");
        return;
      }
      const shouldAbort = () => !isRunActive(runId);
      const expectedCode = normalizeCode(code);
      setCurrentEntry({ person: person || "", qtyFromLine: String(quantity || "1"), codeFromLine: expectedCode });
      if (itemId !== null) {
        updateQueueItemStatus(itemId, "processing");
        syncUi();
      }
      log("info", `Procesando código ${expectedCode} cantidad ${quantity} persona "${person}"`);
      if (getOrderBarState(root) === "selected") {
        const cleared = await clearSelectedProduct(root, { timeoutMs: timeouts.clearSelectedMs, shouldAbort, delayFn });
        if (shouldAbort()) return;
        if (!cleared) {
          if (itemId !== null) updateQueueItemStatus(itemId, "error", "No se pudo limpiar selección");
          handleError("No se pudo limpiar el producto seleccionado anterior.");
          return;
        }
      }
      const searchRes = await waitForTypeaheadResult(root, expectedCode, { timeouts, shouldAbort, delayFn });
      if (searchRes.kind === "aborted" || shouldAbort()) return;
      if (searchRes.kind !== "found") {
        const msgMap = {
          missing_input: [`Buscador no disponible para ${expectedCode}`, "Sin buscador"],
          skipped: [`Producto saltado: ${expectedCode}`, "Saltado"],
          no_results: [`Sin resultados para el código: ${expectedCode}`, "Sin resultados"],
          timeout: [`Tiempo agotado esperando resultado para: ${expectedCode}`, "Tiempo agotado"]
        };
        const [msg, detail] = msgMap[searchRes.kind] || [`Error buscando ${expectedCode}`, "Error"];
        await failAndAdvance(runId, itemId, rawLine, msg, "error", detail, null, root);
        return;
      }
      const matchedOption = searchRes.option;
      if (isTypeaheadOptionOutOfStock(matchedOption)) {
        await failAndAdvance(runId, itemId, rawLine, `Producto agotado: ${expectedCode}`, "agotado", "Agotado", matchedOption, root);
        return;
      }
      const optionBtn = getOptionButton(matchedOption);
      if (!optionBtn || optionBtn.disabled) {
        await failAndAdvance(runId, itemId, rawLine, `Opción no seleccionable para ${expectedCode}`, "error", "No seleccionable", matchedOption, root);
        return;
      }
      optionBtn.click();
      const addReadyBtn = await waitForCondition(
        () => {
          if (!getSelectedProductCard(root) || getSelectedProductCl(root) !== expectedCode) return null;
          const btn = getAddProductButton(root);
          return btn && !btn.disabled ? btn : null;
        },
        { timeoutMs: timeouts.selectMs, intervalMs: Math.min(150, timeouts.pollMs), shouldAbort, delayFn }
      );
      if (shouldAbort()) return;
      if (!addReadyBtn) {
        await failAndAdvance(runId, itemId, rawLine, `No se habilitó Agregar Producto para ${expectedCode}`, "error", "Botón deshabilitado", getSelectedProductCard(root) || matchedOption, root);
        return;
      }
      const quantityInt = Math.max(1, parseInt(quantity || "1", 10) || 1);
      const finalQty = quantityInt > 1 ? await adjustQuantity(root, quantityInt, shouldAbort, { randomDelayFn }) : 1;
      if (shouldAbort()) return;
      const verifiedCl = getSelectedProductCl(root);
      const finalAddBtn = getAddProductButton(root);
      if (verifiedCl !== expectedCode || !finalAddBtn || finalAddBtn.disabled) {
        await failAndAdvance(runId, itemId, rawLine, `Verificación final fallida para ${expectedCode}`, "error", "CL no coincide", getSelectedProductCard(root), root);
        return;
      }
      const pendingProduct = extractFromSelectedCard(root, expectedCode, finalQty, person || "");
      const outcome = await submitSelectedAndAwaitOutcome(root, expectedCode, finalAddBtn, { timeouts, shouldAbort, delayFn });
      if (outcome.outcome === "aborted" || shouldAbort()) return;
      if (outcome.outcome === "agotado") {
        const pageTxt = outcome.warningInfo.page ? `Pág. ${outcome.warningInfo.page}` : "Agotado";
        await failAndAdvance(runId, itemId, rawLine, `Producto agotado (${pageTxt}): ${expectedCode}`, "agotado", pageTxt, null, root, { base: pendingProduct, warning: outcome.warningInfo });
        return;
      }
      if (outcome.resetTimedOut) {
        log("warn", `La barra no volvió automáticamente a Estado 1 tras agregar ${expectedCode}`);
      }
      commitCapturedProduct(pendingProduct);
      if (itemId !== null) updateQueueItemStatus(itemId, "added", `x${finalQty}`);
      await randomDelayFn(1800, 3e3);
      if (shouldAbort()) return;
      log("info", `Producto ${expectedCode} (x${finalQty}) agregado correctamente.`);
      advanceQueue();
      await processNext(runId);
    };
    return {
      start: (text) => {
        activeRunId++;
        const runId = activeRunId;
        const lines = text.split("\n").map((s) => s.trim()).filter(Boolean);
        setFlags({ isAddingProducts: true });
        startQueueTracking(lines, parseEntryLine);
        syncUi();
        processNext(runId).catch((e) => log("error", "Error iniciando proceso maestro", e));
      },
      stop: () => {
        activeRunId++;
        hideCooldown();
        setFlags({ isAddingProducts: false });
        syncUi();
        alertFn("Automatización detenida por el usuario.");
      },
      resumeIfNeeded: () => {
        var _a2;
        if (((_a2 = get()) == null ? void 0 : _a2.flags.isAddingProducts) && isOrderEntryPageFn()) {
          activeRunId++;
          processNext(activeRunId).catch((e) => log("error", "Error en reanudación asíncrona", e));
        }
      },
      processNext,
      getActiveRunId: () => activeRunId
    };
  }
  const LOGP = "[NV TM]";
  const runner = createOrderRunner({
    onUiSync: () => injectUI(appCallbacks)
  });
  const appCallbacks = {
    onStartAdding: (text) => runner.start(text),
    onStopAdding: () => runner.stop(),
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
    }
  };
  (async () => {
    try {
      init();
      await waitForBody();
      log("info", "Arrancando en", location.href);
      injectUI(appCallbacks);
      setTimeout(() => injectUI(appCallbacks), 1200);
      setTimeout(() => runner.resumeIfNeeded(), 1500);
      installUiObserver(() => injectUI(appCallbacks));
      registerKeyboardShortcuts(() => {
        resetDrawerLayout(appCallbacks);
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