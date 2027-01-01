import { initStore, subscribe, getState } from './state/store.js';
import * as storage from './services/storage.js';
import { setLocale, onLocaleChange } from './i18n/index.js';
import { DEFAULT_LANGUAGE } from './config/appConfig.js';
import { h } from './utils/dom.js';
import { mountSharedDefs } from './animations/ringAnimations.js';
import { syncCssMotionVars } from './animations/motionConfig.js';
import { animateLanguageSwap } from './animations/uiAnimations.js';
import { createProgressHeader } from './components/ProgressHeader.js';
import { createChainTabs } from './components/ChainTabs.js';
import { createInfinityBoard } from './components/InfinityBoard.js';
import { openWeekModal } from './components/WeekModal.js';
import { openChainForm } from './components/ChainFormModal.js';
import { showToast } from './components/ui/Toast.js';
import { t } from './i18n/index.js';

// 1) Read the saved language BEFORE the first render to avoid a language flicker.
const saved = storage.load();
setLocale(saved?.language ?? DEFAULT_LANGUAGE, { silent: true });
initStore(saved);

// 2) Shell
syncCssMotionVars();
mountSharedDefs();
const app = document.getElementById('app');
const header = h('header', { class: 'topbar' });
const tabs = h('nav', { class: 'chain-tabs' });
const main = h('main', { class: 'main', id: 'main' });
app.replaceChildren(header, tabs, main);

const progressHeader = createProgressHeader(header);
const chainTabs = createChainTabs(tabs, { onNew: () => openChainForm(), onEdit: (chain) => openChainForm({ chain }) });
const board = createInfinityBoard(main, { onOpenWeek: openWeekModal, onNewChain: () => openChainForm() });

function render(state) {
  progressHeader.render(state);
  chainTabs.render(state);
  board.render(state);
}

subscribe(render);
onLocaleChange(() => animateLanguageSwap(app));
render(getState());

// 3) PWA
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').then((reg) => {
      reg.addEventListener('updatefound', () => {
        const worker = reg.installing;
        worker?.addEventListener('statechange', () => {
          if (worker.state === 'installed' && !navigator.serviceWorker.controller) showToast(t('toast.offlineReady'), 'info');
        });
      });
    }).catch(() => {});
  });
}
