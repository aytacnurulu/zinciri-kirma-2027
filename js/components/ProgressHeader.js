import { h } from '../utils/dom.js';
import { downloadTextFile } from '../utils/dom.js';
import { t } from '../i18n/index.js';
import { Button } from './ui/Button.js';
import { createLanguageSwitch } from './ui/LanguageSwitch.js';
import { confirmDialog } from './ui/Modal.js';
import { showToast } from './ui/Toast.js';
import { getActiveChain, exportData, replaceState } from '../state/store.js';
import { importJSON } from '../services/storage.js';
import { getChainStats } from '../utils/chainModel.js';
import { toISO } from '../utils/dateUtils.js';

export function createProgressHeader(root) {
  const langSwitch = createLanguageSwitch();
  const brand = h('h1', { class: 'topbar__brand' });
  const fileInput = h('input', { type: 'file', accept: 'application/json,.json', class: 'visually-hidden', tabindex: '-1', 'aria-hidden': 'true' });
  const exportBtn = h('span');
  const importBtn = h('span');
  const meterFill = h('div', { class: 'meter__fill' });
  const meter = h('div', { class: 'meter', role: 'progressbar', 'aria-valuemin': 0 }, meterFill);
  const meterText = h('p', { class: 'progress__text' });
  const progress = h('div', { class: 'progress' }, meter, meterText);
  const actions = h('div', { class: 'topbar__actions' });

  root.append(h('div', { class: 'topbar__row' }, brand, actions), progress);

  fileInput.addEventListener('change', async () => {
    const file = fileInput.files?.[0];
    fileInput.value = '';
    if (!file) return;
    const result = importJSON(await file.text());
    if (!result.ok) { showToast(t(result.errorKey), 'error', 4000); return; }
    const ok = await confirmDialog({ title: t('confirm.importTitle'), message: t('confirm.importText'), confirmLabel: t('confirm.importAction'), danger: true });
    if (!ok) return;
    replaceState(result.data);
    showToast(t('toast.imported'));
  });

  function onExport() {
    downloadTextFile(`zinciri-kirma-2027-${toISO(new Date())}.json`, exportData());
    showToast(t('toast.exported'));
  }

  function render(state) {
    brand.textContent = t('app.title');
    langSwitch.render();
    actions.replaceChildren(
      langSwitch.el,
      Button({ icon: 'download', label: t('header.export'), ariaLabel: t('header.exportAria'), variant: 'ghost', className: 'btn--collapse', onClick: onExport }),
      Button({ icon: 'upload', label: t('header.import'), ariaLabel: t('header.importAria'), variant: 'ghost', className: 'btn--collapse', onClick: () => fileInput.click() }),
      fileInput,
    );
    const chain = getActiveChain(state);
    progress.hidden = !chain;
    if (!chain) return;
    const { closedWeeks, totalDays } = getChainStats(chain);
    meter.setAttribute('aria-label', t('header.progress'));
    meter.setAttribute('aria-valuemax', chain.totalWeeks);
    meter.setAttribute('aria-valuenow', closedWeeks);
    meterFill.style.width = `${(closedWeeks / chain.totalWeeks) * 100}%`;
    meterText.textContent = `${t('header.weeksClosed', { closed: closedWeeks, total: chain.totalWeeks })} · ${t('header.daysDone', { days: totalDays })}`;
  }

  return { render };
}
