# Mapa del Proyecto (Project Map) 🗺️ - Novaventa Full Plus

**Versión actual**: 3.1.8

Este documento describe la estructura de directorios y la responsabilidad técnica de cada módulo dentro de la arquitectura TypeScript ESM del UserScript de Tampermonkey, garantizando modularidad, tipado estricto y un límite máximo de 350 LOC por archivo fuente.

## Archivos Raíz

- **`content.css` / `src/styles/drawer-tabs.css`**: Hojas de estilos con tokens `--nv-*` y aislamiento visual para `#nvDrawerRoot`, `#nvFloatingPill`, pestañas semáforo, logs y `#nv_toast_container`.
- **`automation_novaventa.ts`**: Entry point de arranque, inicialización de estado, observador SPA y conexión de callbacks del runner y UI.
- **`README.md`**: Documentación funcional y técnica del UserScript (`VeritasShield/novaventa`).
- **`package.json` / `package-lock.json`**: Scripts (`typecheck`, `test`, `build`, `deploy`) y dependencias (`typescript`, `vite`, `vite-plugin-monkey`, `vitest`, `happy-dom`, `@types/tampermonkey`).
- **`vite.config.js`**: Empaquetado Vite + metadatos Tampermonkey (`@match https://oficinavirtual.novaventa.com/*`, `@connect`).
- **`tsconfig.json`**: Verificación estática estricta (`strict: true`, `checkJs: true`, `noEmit: true`).
- **`deploy.sh`**: Pipeline fail-fast local (`typecheck` -> `test` -> bump de versión -> `build` -> commit -> push).
- **`.gitignore`**: Reglas de exclusión de Git (`node_modules/`, `.history/`, `tmp_snip.txt`).

## 📂 `src/` (Módulos Core TypeScript ESM)

- **`src/order-runner.ts`** + **`src/order-stages.ts`**: Máquina de estados de 5 etapas para `https://oficinavirtual.novaventa.com/realizar-pedido`, guardia anti-dominó de dos capas, detección de `warning-agotado` post-clic y seguimiento único por `id`.
- **`src/selectors.ts`**: SSoT de selectores resilientes sin hashes de CSS Modules (`data-testid`, roles ARIA, prefijos semánticos, `warning-agotado` y protección contra steppers invertidos).
- **`src/dom-actions.ts`**: Sincronización de inputs React (`_valueTracker`), `waitForCondition`, limpieza/ajuste de cantidad, observador SPA y atajo `Alt+R`.
- **`src/capture.ts`**: Extracción de metadatos desde tarjetas seleccionadas (`State 3`), opciones typeahead (`State 2`) y enriquecimiento de agotados sin comprometer capturados.
- **`src/image-loader.ts`**: Normalización de URLs `/_next/image?url=...` hacia el CDN 300px de GCS y descarga CORS vía `GM_xmlhttpRequest`.
- **`src/logger.ts`**: Buffer circular en memoria (200 registros), niveles (`Log: ON/OFF`), suscripciones reactivas y formato para portapapeles.
- **`src/state.ts`** + **`src/state-migration.ts`**: Gestor de estado SSoT (`nv_state`) con persistencia híbrida (`GM_setValue` + `localStorage`), seguimiento de cola por `id` y migración segura.
- **`src/ui.ts`**: Fachada principal del **Side Drawer** acoplado y su píldora flotante.
  - **`src/ui/drawer-layout.ts`**: Geometría del drawer derecho, clamp seguro en pantallas estrechas, arrastre de ancho y limpieza `AbortController`.
  - **`src/ui/tab-queue.ts`**: Pestaña **Cola** dual-mode (Edición + Seguimiento semáforo en vivo).
  - **`src/ui/tab-lists.ts`**: Pestañas **Capturados** y **Fallidos** (ordenamiento, resumen, reintentos y disparadores de exportación).
  - **`src/ui/tab-logs.ts`**: Pestaña **Logs** con vista en vivo, copiado en 1 clic y limpieza.
  - **`src/ui/cooldown.ts`**: Barra fija de progreso/cooldown con botón `Saltar y continuar`.
- **`src/renderers.ts`**: Fábrica DOM segura (`createElement`/`textContent`) para resúmenes y tarjetas.
- **`src/exporters.ts`**: Fachada de exportación y respaldo JSON (`exportBackup`).
  - **`src/exporters/html-reports.ts`**: Reportes HTML (`openPrintableDoc`, `openSubtotalsTable`, `openFailedReport`), escape HTML (`escapeHtml`) y manejo de bloqueadores de popups.
  - **`src/exporters/canvas-exporter.ts`**: Renderizado PNG en Canvas (`renderCardToPNG`, `openDocsPNG`, `drawLine`, `drawWrap`).
- **`src/utils.ts`**: Utilidades puras (`parsePrice` es-CO, `toMoney`, `parseEntryLine`, `dedupeProducts`, `reportError`).

## 🛠️ Tipado, Pruebas y Artefactos

- **`types/nv.d.ts`**: Declaraciones de tipos globales (`Product`, `UIState`, `DrawerTab`, `QueueTrackItem`, `LogEntry`, `WarningAgotadoInfo`, `AppState`, `AppCallbacks`, `OrderBarState`).
- **`tests/`**: Suite Vitest (`utils.test.ts`, `image-loader.test.ts`, `selectors.test.ts`, `dom-actions.test.ts`, `logger.test.ts`, `order-runner.test.ts`, `drawer-ui.test.ts`, `exporters.test.ts`).
- **`dist/novaventa.user.js`**: UserScript compilado para Tampermonkey.
