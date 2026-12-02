import { defineConfig } from 'vite';
import monkey from 'vite-plugin-monkey';

export default defineConfig({
  plugins: [
    monkey({
      entry: 'automation_novaventa.ts',
      userscript: {
        name: 'Automatización de Pedidos Novaventa — Full Plus (TM)',
        namespace: 'http://tampermonkey.net/',
        version: '3.1.9',
        description: 'Side Drawer acoplado para /realizar-pedido: seguimiento en vivo, detección de agotados, logs y reportes para Docs/Sheets.',
        match: [
          'https://oficinavirtual.novaventa.com/*'
        ],
        connect: [
          'storage.googleapis.com',
          'oficinavirtual.novaventa.com'
        ],
        grant: ['GM_addStyle', 'GM_getValue', 'GM_setValue', 'GM_deleteValue', 'GM_xmlhttpRequest'],
      },
      build: {
        fileName: 'novaventa.user.js',
      },
    }),
  ],
});