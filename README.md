# Novaventa Full Plus - UserScript (Tampermonkey)

![Version](https://img.shields.io/badge/version-3.1.7-blue.svg)
![Platform](https://img.shields.io/badge/platform-Tampermonkey_|_Chromium-green.svg)
![Build](https://img.shields.io/badge/build-Vite_+_TypeScript-646CFF.svg)

UserScript de Tampermonkey (compilado con Vite y TypeScript) diseñado para automatizar y optimizar la carga masiva de pedidos en `https://oficinavirtual.novaventa.com/realizar-pedido`. Inyecta un panel lateral acoplado (**Side Drawer** + píldora flotante colapsable) para el ingreso de códigos en bloque, verificación exacta de código `CL`, captura de metadatos y generación de reportes listos para Google Docs, Sheets o WhatsApp.

> **⚠️ Nota de Responsabilidad:** Este UserScript no es un producto oficial de Novaventa. Utilízalo bajo tu propio criterio y respetando los términos de servicio de la plataforma.

---

## ✨ Características Principales

- **Side Drawer Acoplado a la Derecha**: Panel fijo al borde derecho (`100dvh`/`100vh`) imposible de arrastrar fuera de pantalla, con redimensionado desde el borde izquierdo (`320px–720px` con límites seguros en pantallas estrechas), botón de restaurar ancho (`↺`), colapso a píldora flotante (`»`) y 3 pestañas con desplazamiento interno (**Cola**, **Capturados**, **Fallidos**).
- **Ingreso Masivo de Códigos**: Soporta el formato `codigo[-cantidad] persona` (ej. `46654-3 Ana`) con tolerancia a puntuación accidental.
- **Máquina de Estados para `/realizar-pedido`**: Sincronización controlada de React, búsqueda typeahead sin recarga, coincidencia exacta de código `CL`, protección contra steppers invertidos, detección defensiva de agotados y espera de reinicio automático tras agregar.
- **Exportación Profesional**:
  - **Google Docs (HTML)**: Tarjetas limpias agrupadas por persona con imágenes CDN desempaquetadas de `/_next/image`.
  - **Google Docs (PNG)**: Tarjetas renderizadas en alta calidad mediante Canvas.
  - **Tabla de Subtotales**: Formato optimizado para Excel/Google Sheets.
  - **Reportes de Agotados**: Listados de fallidos/agotados diseñados para el cliente final.
- **Persistencia Híbrida SSoT**: Estado centralizado en `nv_state` usando `GM_setValue` con respaldo en `localStorage`, sin exponer claves globales sin prefijo.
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
4. Haz clic en **Agregar productos**.
5. *(Opcional)* Usa **Saltar y continuar** en la barra de estado o **Detener automatización** en cualquier momento.
6. Revisa las pestañas **Capturados** y **Fallidos** y genera tus reportes al finalizar.

---

## 🏗️ Arquitectura Modular (TypeScript ESM + SOLID)

- `automation_novaventa.ts`: Punto de entrada, arranque e integración de callbacks/observadores.
- `src/order-runner.ts`: Máquina de estados de 5 etapas para `/realizar-pedido`.
- `src/selectors.ts`: SSoT de selectores resilientes sin hashes de CSS Modules.
- `src/dom-actions.ts`: Sincronización React, polling cancelable, ajuste de cantidad y observador SPA.
- `src/capture.ts`: Extracción de metadatos desde la tarjeta seleccionada y opciones typeahead.
- `src/image-loader.ts`: Desempaquetado de `/_next/image` a CDN GCS y carga CORS vía `GM_xmlhttpRequest`.
- `src/state.ts`: Gestor de estado SSoT (`nv_state`) y migración segura.
- `src/ui.ts` + `src/ui/`: Fachada del Side Drawer (`drawer-layout.ts`, `tab-queue.ts`, `tab-lists.ts`, `cooldown.ts`).
- `src/renderers.ts`: Construcción segura de tarjetas DOM (`textContent`, sin `innerHTML`).
- `src/exporters.ts` + `src/exporters/`: Fachada de exportación (`canvas-exporter.ts`, `html-reports.ts`).
- `src/utils.ts`: Utilidades puras (`parsePrice`, `toMoney`, `parseEntryLine`, `dedupeProducts`, logging).

---

## 🛡️ Comandos de Desarrollo

| Comando | Descripción |
|---------|-------------|
| `npm run typecheck` | Valida tipos TypeScript estrictos (`tsc --noEmit`). |
| `npm run test` | Ejecuta la suite de pruebas unitarias y DOM (`vitest run`). |
| `npm run build` | Compila el UserScript en `dist/novaventa.user.js`. |
| `npm run deploy` | Ejecuta `deploy.sh` (typecheck, tests, bump de versión, build, commit y push). |
