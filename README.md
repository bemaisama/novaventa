# Novaventa Full Plus - UserScript (Tampermonkey)

![Version](https://img.shields.io/badge/version-3.1.9-blue.svg)
![Platform](https://img.shields.io/badge/platform-Tampermonkey_|_Chromium-green.svg)
![Build](https://img.shields.io/badge/build-Vite_+_TypeScript-646CFF.svg)

UserScript de Tampermonkey (compilado con Vite y TypeScript) diseñado para automatizar y optimizar la carga masiva de pedidos en `https://oficinavirtual.novaventa.com/realizar-pedido`. Inyecta un panel lateral acoplado (**Side Drawer** + píldora flotante colapsable) con seguimiento semáforo en vivo, detección de agotados (`warning-agotado`), registro persistente de logs y generación de reportes listos para Google Docs, Sheets o WhatsApp.

> **⚠️ Nota de Responsabilidad:** Este UserScript no es un producto oficial de Novaventa. Utilízalo bajo tu propio criterio y respetando los términos de servicio de la plataforma.

---

## ✨ Características Principales

- **Side Drawer Acoplado a la Derecha**: Panel fijo al borde derecho (`100dvh`/`100vh`) imposible de arrastrar fuera de pantalla, con redimensionado desde el borde izquierdo (`320px–720px` con límites seguros en pantallas estrechas), botón de restaurar ancho (`↺`), colapso a píldora flotante (`»`) y 4 pestañas con desplazamiento interno (**Cola**, **Capturados**, **Fallidos**, **Logs**).
- **Seguimiento Semáforo Persistente (`Cola`)**: Mantiene visible cada línea original en un modo dual (**Edición** con `<textarea>` y **Seguimiento** por `id` único con estados `Pendiente`, `Procesando`, `Agregado`, `Agotado` y `Error`), evitando colisiones en códigos repetidos para distintas personas.
- **Guardia Anti-Dominó y Detección de Agotados**: Limpieza controlada de React (`Escape` + `blur` + identidad de nodo `no-results-found`) y carrera post-clic en Etapa 5 contra `warning-agotado` con commit diferido (un producto agotado nunca contamina `Capturados`).
- **Pestaña `Logs` Persistente y Botón `Log: ON/OFF`**: Buffer circular de los últimos 200 registros guardado en `nv_logs` para sobrevivir recargas y navegaciones entre rutas, con botón explícito `Log: ON/OFF`, **Copiar todo** en 1 clic y **Limpiar**.
- **Exportación Profesional**:
  - **Google Docs (HTML)**: Tarjetas limpias agrupadas por persona con imágenes CDN desempaquetadas de `/_next/image`.
  - **Google Docs (PNG)**: Tarjetas renderizadas en alta calidad mediante Canvas.
  - **Tabla de Subtotales**: Formato optimizado para Excel/Google Sheets.
  - **Reportes de Agotados**: Listados de fallidos/agotados con detalle de página de catálogo.
- **Persistencia Híbrida SSoT**: Claves con prefijo único (`nv_state`, `nv_logs`, `nv_log_level`) mediante `GM_setValue` con respaldo en `localStorage`, sin escribir claves globales sin prefijo.
- **Atajo de Teclado**:
  - `Alt + R`: Restaurar ancho y estado por defecto del Side Drawer.

---

## 🚀 Requisitos

- Navegador basado en Chromium (Google Chrome, Microsoft Edge, Brave) con la extensión **Tampermonkey**.
- Node.js (v18+) para compilar o ejecutar pruebas localmente.

---

## 🛠️ Instalación y Compilación

1. **Clona el repositorio:**
   ```bash
   git clone https://github.com/VeritasShield/novaventa.git
   cd novaventa
   ```

2. **Instala las dependencias:**
   ```bash
   npm install
   ```

3. **Ejecuta verificación de tipos, pruebas y compilación:**
   ```bash
   npm run typecheck
   npm run test
   npm run build
   ```
   *Esto generará el artefacto compilado `dist/novaventa.user.js`.*

4. **Carga el script en Tampermonkey:**
   - Abre el panel de **Tampermonkey** en tu navegador e importa/arrastra `dist/novaventa.user.js`.

---

## 📚 Guía de Uso Rápido

1. Navega a `https://oficinavirtual.novaventa.com/realizar-pedido`.
2. El Side Drawer aparecerá acoplado al borde derecho de la pantalla (o como píldora flotante si lo colapsaste).
3. En la pestaña **Cola**, pega tu lista de pedidos (`codigo[-cantidad] persona`).
4. Haz clic en **Agregar productos** para pasar automáticamente a la vista semáforo en tiempo real.
5. *(Opcional)* Usa **Saltar y continuar** en la barra de estado, **Detener automatización**, o **Editar / Nueva lista** al finalizar.
6. Revisa **Capturados**, **Fallidos** y **Logs** (que conservan el historial aunque recargues o navegues a otra ruta) y genera tus reportes.

---

## 🏗️ Arquitectura Modular (TypeScript ESM + SOLID)

- `automation_novaventa.ts`: Punto de entrada, estilos, observador SPA y conexión de callbacks.
- `src/order-runner.ts` + `src/order-stages.ts`: Máquina de estados de 5 etapas para `/realizar-pedido`, guardia anti-dominó y carrera Stage 5 `warning-agotado`.
- `src/selectors.ts`: SSoT de selectores resilientes sin hashes de CSS Modules.
- `src/dom-actions.ts`: Sincronización React (`_valueTracker`), polling cancelable, limpieza `Escape`/`blur` y ajuste de cantidad.
- `src/capture.ts`: Extracción de metadatos (`State 3`, `State 2` y `warning-agotado`) con commit diferido.
- `src/image-loader.ts`: Desempaquetado de `/_next/image` a CDN GCS y descarga CORS vía `GM_xmlhttpRequest`.
- `src/logger.ts`: Buffer circular persistente (`nv_logs`, 200 registros), `Log: ON/OFF` (`nv_log_level`) y suscripciones.
- `src/state.ts` + `src/state-migration.ts`: Gestor de estado SSoT (`nv_state`), seguimiento por `id` y migración segura.
- `src/ui.ts` + `src/ui/`: Fachada del Side Drawer (`drawer-layout.ts`, `tab-queue.ts`, `tab-lists.ts`, `tab-logs.ts`, `cooldown.ts`).
- `content.css` + `src/styles/drawer-tabs.css`: Tokens `--nv-*`, aislamiento visual, semáforo y logs.
- `src/renderers.ts`: Construcción segura de tarjetas DOM (`textContent`, sin `innerHTML`).
- `src/exporters.ts` + `src/exporters/`: Fachada de exportación (`canvas-exporter.ts`, `html-reports.ts`).
- `src/utils.ts`: Utilidades puras (`parsePrice`, `toMoney`, `parseEntryLine`, `dedupeProducts`, `reportError`).

---

## 🛡️ Comandos de Desarrollo

| Comando | Descripción |
|---------|-------------|
| `npm run typecheck` | Valida tipos TypeScript estrictos (`tsc --noEmit`). |
| `npm run test` | Ejecuta las 8 suites Vitest (`vitest run`). |
| `npm run build` | Compila el UserScript en `dist/novaventa.user.js`. |
| `npm run deploy` | Ejecuta `deploy.sh` (typecheck, tests, bump de versión, build, commit y push). |
