import { h } from '../../utils/dom.js';
import { animateToastIn, animateToastOut } from '../../animations/uiAnimations.js';

/** type: success | error | info */
export function showToast(message, type = 'success', timeout = 2600) {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const toast = h('div', { class: `toast toast--${type}`, role: type === 'error' ? 'alert' : 'status' }, message);
  root.append(toast);
  animateToastIn(toast);
  setTimeout(() => animateToastOut(toast).then(() => toast.remove()), timeout);
}
