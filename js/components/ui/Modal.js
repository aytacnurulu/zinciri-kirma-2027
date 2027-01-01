import { h } from '../../utils/dom.js';
import { t } from '../../i18n/index.js';
import { animateModalIn, animateModalOut } from '../../animations/uiAnimations.js';
import { Button, IconButton } from './Button.js';

const stack = [];
let uid = 0;
const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

function onKeydown(event) {
  const top = stack[stack.length - 1];
  if (!top) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    top.close();
  } else if (event.key === 'Tab') {
    const items = [...top.dialog.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null);
    if (!items.length) { event.preventDefault(); top.dialog.focus(); return; }
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }
}

/** Base modal: Escape, backdrop click, focus trap, focus restore, scroll lock. */
export function openModal({ title = '', size = 'md', className = '', onClose } = {}) {
  const previouslyFocused = document.activeElement;
  const titleId = `modal-title-${++uid}`;
  const titleEl = h('h2', { class: 'modal__title', id: titleId }, title);
  const body = h('div', { class: 'modal__body' });
  const footer = h('footer', { class: 'modal__footer' });
  const dialog = h('div', { class: `modal__dialog modal__dialog--${size} ${className}`.trim(), role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': titleId, tabindex: '-1' },
    h('header', { class: 'modal__header' }, titleEl, IconButton({ icon: 'close', label: t('common.close'), onClick: () => api.close() })),
    body, footer);
  const backdrop = h('div', { class: 'modal__backdrop' });
  const overlay = h('div', { class: 'modal' }, backdrop, dialog);
  backdrop.addEventListener('click', () => api.close());

  let closed = false;
  const api = {
    el: overlay, dialog, body, footer,
    setTitle(text) { titleEl.textContent = text; },
    close() {
      if (closed) return;
      closed = true;
      const index = stack.indexOf(api);
      if (index >= 0) stack.splice(index, 1);
      if (!stack.length) {
        document.body.classList.remove('is-modal-open');
        document.removeEventListener('keydown', onKeydown);
      }
      animateModalOut(overlay).then(() => overlay.remove());
      if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus({ preventScroll: true });
      onClose?.();
    },
  };

  if (!stack.length) document.addEventListener('keydown', onKeydown);
  stack.push(api);
  document.body.classList.add('is-modal-open');
  document.body.append(overlay);
  animateModalIn(overlay);
  dialog.focus({ preventScroll: true });
  return api;
}

export function confirmDialog({ title, message, confirmLabel, danger = false }) {
  return new Promise((resolve) => {
    let settled = false;
    const settle = (value) => { if (!settled) { settled = true; resolve(value); } };
    const modal = openModal({ title, size: 'sm', onClose: () => settle(false) });
    modal.body.append(h('p', { class: 'modal__message' }, message));
    modal.footer.append(
      Button({ label: t('common.cancel'), variant: 'ghost', onClick: () => modal.close() }),
      Button({ label: confirmLabel, variant: danger ? 'danger' : 'primary', onClick: () => { settle(true); modal.close(); } }),
    );
  });
}
