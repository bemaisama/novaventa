import './content.css';
import './src/styles/drawer-tabs.css';
import { installUiObserver, registerKeyboardShortcuts } from './src/dom-actions.js';
import { createOrderRunner } from './src/order-runner.js';
import { init as initState, setCaptured, setFailed } from './src/state.js';
import {
  injectUI,
  resetDrawerLayout,
  showCapturedProducts,
  showFailedProductsDetails,
} from './src/ui.js';
import { log, waitForBody } from './src/utils.js';

const LOGP = '[NV TM]';

const runner = createOrderRunner({
  onUiSync: () => injectUI(appCallbacks),
});

const appCallbacks: AppCallbacks = {
  onStartAdding: text => runner.start(text),
  onStopAdding: () => runner.stop(),
  onClearFailed: () => {
    setFailed('', []);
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
};

(async () => {
  try {
    initState();
    await waitForBody();
    log('info', 'Arrancando en', location.href);
    injectUI(appCallbacks);

    // Segundo intento por si Next.js hidrata/reemplaza nodos iniciales
    setTimeout(() => injectUI(appCallbacks), 1200);

    // Reanudación automática en /realizar-pedido usando la máquina de estados
    setTimeout(() => runner.resumeIfNeeded(), 1500);

    installUiObserver(() => injectUI(appCallbacks));
    registerKeyboardShortcuts(() => {
      resetDrawerLayout(appCallbacks);
      alert('UI reiniciada (Alt+R).');
    });
  } catch (e) {
    console.error(LOGP, 'Fallo de arranque:', e);
    try {
      injectUI(appCallbacks);
    } catch (err) {
      log('error', 'Fallo crítico al inyectar UI en fallback', err);
    }
  }
})();
