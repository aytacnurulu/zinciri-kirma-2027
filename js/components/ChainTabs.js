import { h } from '../utils/dom.js';
import { t } from '../i18n/index.js';
import { Button, IconButton } from './ui/Button.js';
import { openModal, confirmDialog } from './ui/Modal.js';
import { showToast } from './ui/Toast.js';
import {
  getActiveChain, getArchivedChains, setActiveChain, archiveChain, deleteChain,
} from '../state/store.js';
import { resolveText, getChainStats } from '../utils/chainModel.js';
import { animateTabSwitch } from '../animations/uiAnimations.js';

export function createChainTabs(root, { onNew, onEdit }) {
  let signature = '';

  async function askDelete(chain) {
    const ok = await confirmDialog({
      title: t('confirm.deleteTitle'),
      message: t('confirm.deleteText', { title: resolveText(chain, 'title') }),
      confirmLabel: t('common.delete'),
      danger: true,
    });
    if (ok) { deleteChain(chain.id); showToast(t('toast.chainDeleted')); }
  }

  function openArchive() {
    const modal = openModal({ title: t('tabs.archiveTitle'), size: 'md' });
    const list = h('ul', { class: 'archive-list' });
    const fill = () => {
      const items = getArchivedChains();
      if (!items.length) { modal.close(); return; }
      list.replaceChildren(...items.map((chain) => h('li', { class: 'archive-list__item', style: { '--chain-color': chain.color } },
        h('span', { class: 'archive-list__name' }, resolveText(chain, 'title')),
        Button({ label: t('common.restore'), variant: 'secondary', onClick: () => { archiveChain(chain.id, false); showToast(t('toast.chainRestored')); fill(); } }),
        IconButton({ icon: 'trash', label: t('tabs.delete'), onClick: async () => { await askDelete(chain); fill(); } }))));
    };
    modal.body.append(list);
    fill();
  }

  function render(state) {
    const chains = state.chains.filter((c) => !c.archived);
    const archived = getArchivedChains(state);
    const active = getActiveChain(state);
    const sig = JSON.stringify([
      state.language, state.activeChainId, archived.length,
      chains.map((c) => [c.id, resolveText(c, 'title'), c.color, c.totalWeeks, getChainStats(c).closedWeeks]),
    ]);
    if (sig === signature) return;
    const changedActive = !signature || signature.split('"')[1] !== sig.split('"')[1];
    signature = sig;

    const tabs = chains.map((chain) => {
      const selected = chain.id === state.activeChainId;
      const { closedWeeks } = getChainStats(chain);
      return h('button', {
        type: 'button', role: 'tab', class: `chain-tab${selected ? ' is-active' : ''}`,
        'aria-selected': String(selected), style: { '--chain-color': chain.color },
        onClick: () => setActiveChain(chain.id),
      },
      h('span', { class: 'chain-tab__dot', 'aria-hidden': 'true' }),
      h('span', { class: 'chain-tab__title' }, resolveText(chain, 'title')),
      h('span', { class: 'chain-tab__meta' }, t('tabs.weeksShort', { closed: closedWeeks, total: chain.totalWeeks })));
    });

    const controls = active ? h('div', { class: 'chain-tools' },
      IconButton({ icon: 'edit', label: t('tabs.edit'), onClick: () => onEdit(active) }),
      IconButton({ icon: 'archive', label: t('tabs.archive'), onClick: () => { archiveChain(active.id, true); showToast(t('toast.chainArchived')); } }),
      IconButton({ icon: 'trash', label: t('tabs.delete'), onClick: () => askDelete(active) })) : null;

    root.replaceChildren(...[
      h('div', { class: 'chain-tabs__list', role: 'tablist', 'aria-label': t('tabs.label') }, tabs),
      Button({ label: t('tabs.new'), variant: 'primary', className: 'chain-tabs__new', onClick: onNew }),
      archived.length ? Button({ label: t('tabs.archived', { count: archived.length }), variant: 'ghost', onClick: openArchive }) : null,
      controls,
    ].filter(Boolean));
    if (changedActive) animateTabSwitch(root);
  }

  return { render };
}
