import { h, svg } from '../../utils/dom.js';

const ICONS = {
  plus: 'M12 5v14M5 12h14',
  close: 'M6 6l12 12M18 6L6 18',
  edit: 'M4 20h4L19 9l-4-4L4 16v4zM13 7l4 4',
  archive: 'M3 5h18v4H3zM5 9v10h14V9M10 13h4',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6',
  download: 'M12 4v11M7 11l5 5 5-5M5 20h14',
  upload: 'M12 16V5M7 9l5-5 5 5M5 20h14',
  check: 'M5 12.5l4.5 4.5L19 7.5',
};

export function Icon(name, size = 18) {
  return svg('svg', { class: 'icon', width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', focusable: 'false' },
    svg('path', { d: ICONS[name] || '' }));
}

/** variant: primary | secondary | ghost | danger */
export function Button({ label, icon, variant = 'secondary', onClick, type = 'button', ariaLabel, className = '', disabled = false }) {
  return h('button', { type, class: `btn btn--${variant} ${className}`.trim(), 'aria-label': ariaLabel, disabled, onClick },
    icon ? Icon(icon) : null,
    label ? h('span', { class: 'btn__label' }, label) : null);
}

export function IconButton({ icon, label, onClick, variant = 'ghost', className = '' }) {
  return h('button', { type: 'button', class: `icon-btn icon-btn--${variant} ${className}`.trim(), 'aria-label': label, title: label, onClick }, Icon(icon));
}
