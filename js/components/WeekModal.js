import { h, svg, debounce } from '../utils/dom.js';
import { t } from '../i18n/index.js';
import { LIMITS, SAVE_DEBOUNCE_MS, DAYS_IN_WEEK } from '../config/appConfig.js';
import { openModal } from './ui/Modal.js';
import { Icon } from './ui/Button.js';
import { showToast } from './ui/Toast.js';
import { createRingGraphic } from '../animations/ringAnimations.js';
import { subscribe, findChain, toggleDay, setNote } from '../state/store.js';
import { getWeek, countDays } from '../utils/chainModel.js';
import {
  weekStart, addDays, formatShort, formatWeekTitle, weekdayName, isSameDay,
} from '../utils/dateUtils.js';
import { hexToRgba } from '../utils/dom.js';

// Extension point: later modules (e.g. WeekTodoSection) can register a factory that returns an element.
const extraSections = [];
export function registerWeekModalSection(factory) {
  extraSections.push(factory);
}

export function openWeekModal(chainId, weekNumber) {
  const initialChain = findChain(chainId);
  if (!initialChain) return;

  const modal = openModal({ title: '', size: 'lg', className: 'week-modal', onClose: cleanup });
  let preview = null;
  let rows = [];
  let stats = null;
  let statusEl = null;
  let savedEl = null;
  let savedTimer = null;
  const pendingNotes = new Map();
  const saveNote = debounce((i, value) => {
    pendingNotes.delete(i);
    setNote(chainId, weekNumber, i, value);
    savedEl.classList.add('is-visible');
    clearTimeout(savedTimer);
    savedTimer = setTimeout(() => savedEl?.classList.remove('is-visible'), 1400);
  }, SAVE_DEBOUNCE_MS);

  const chain = () => findChain(chainId);

  function flushNotes() {
    for (const [i, value] of pendingNotes) setNote(chainId, weekNumber, i, value);
    pendingNotes.clear();
    saveNote.cancel();
  }

  function build() {
    const c = chain();
    if (!c) { modal.close(); return; }
    const start = weekStart(c, weekNumber);
    modal.setTitle(formatWeekTitle(c, weekNumber));
    modal.dialog.style.setProperty('--accent', c.color);
    modal.dialog.style.setProperty('--accent-glow', hexToRgba(c.color, 0.65));

    const graphic = createRingGraphic({ r: 38, label: '' });
    preview = graphic;
    const previewSvg = svg('svg', { class: 'week-preview__svg', viewBox: '-100 -100 200 200', role: 'img', 'aria-label': t('week.previewAria') }, graphic.el);

    const statItem = (labelKey) => {
      const value = h('strong', { class: 'stat__value' });
      return { el: h('div', { class: 'stat' }, value, h('span', { class: 'stat__label' }, t(labelKey))), value };
    };
    stats = { done: statItem('week.stats.done'), min: statItem('week.stats.min'), bonus: statItem('week.stats.bonus') };
    statusEl = h('p', { class: 'week-status', role: 'status' });
    savedEl = h('span', { class: 'saved-indicator', 'aria-live': 'polite' }, h('span', { class: 'saved-indicator__icon' }, Icon('check', 14)), t('week.saved'));

    const summary = h('div', { class: 'week-summary' },
      h('div', { class: 'week-preview' }, previewSvg),
      h('div', { class: 'week-summary__side' },
        h('div', { class: 'stats' }, stats.done.el, stats.min.el, stats.bonus.el), statusEl));

    rows = Array.from({ length: DAYS_IN_WEEK }, (_, i) => {
      const date = addDays(start, i);
      const weekday = weekdayName(i);
      const toggle = h('button', {
        type: 'button', class: 'day-toggle', 'aria-pressed': 'false',
        'aria-label': t('week.dayToggle', { weekday: weekdayName(i, { long: true }), date: formatShort(date) }),
        onClick: () => {
          const before = countDays(getWeek(chain(), weekNumber));
          toggleDay(chainId, weekNumber, i);
          const after = countDays(getWeek(chain(), weekNumber));
          if (before < c.minDaysPerWeek && after >= c.minDaysPerWeek) showToast(t('toast.ringClosed'));
        },
      }, Icon('check', 20));
      const input = h('input', {
        type: 'text', class: 'input day-note', maxlength: LIMITS.noteMax, placeholder: t('week.notePlaceholder'),
        'aria-label': t('week.noteLabel', { weekday: weekdayName(i, { long: true }) }), value: getWeek(c, weekNumber).notes[String(i)] || '',
        onInput: (e) => { pendingNotes.set(i, e.target.value); saveNote(i, e.target.value); },
        onBlur: () => { if (pendingNotes.has(i)) { setNote(chainId, weekNumber, i, pendingNotes.get(i)); pendingNotes.delete(i); } },
      });
      const today = isSameDay(date, new Date());
      const el = h('li', { class: `day-row${today ? ' is-today' : ''}` },
        toggle,
        h('div', { class: 'day-row__date' }, h('span', { class: 'day-row__weekday' }, weekday), h('span', { class: 'day-row__day' }, formatShort(date)), today ? h('span', { class: 'day-row__badge' }, t('week.today')) : null),
        input);
      return { el, toggle };
    });

    const slot = h('div', { class: 'week-modal__extension', 'data-slot': 'week-todos' });
    extraSections.forEach((factory) => { const node = factory({ chainId, weekNumber }); if (node) slot.append(node); });

    modal.body.replaceChildren(summary, h('ul', { class: 'day-list' }, rows.map((r) => r.el)), slot);
    modal.footer.replaceChildren(savedEl);
    preview.setLabel(String(start.getDate()));
    refresh(false);
  }

  function refresh(animate = true) {
    const c = chain();
    if (!c) return;
    const week = getWeek(c, weekNumber);
    const done = countDays(week);
    const min = c.minDaysPerWeek;
    preview.update({ days: done, minDays: min, animate });
    rows.forEach((row, i) => {
      row.toggle.setAttribute('aria-pressed', String(week.days[i]));
      row.el.classList.toggle('is-done', week.days[i]);
    });
    stats.done.value.textContent = `${done}/${DAYS_IN_WEEK}`;
    stats.min.value.textContent = String(min);
    stats.bonus.value.textContent = String(Math.max(0, done - min));
    statusEl.textContent = done >= min ? t('week.status.closed') : t('week.status.open', { left: min - done });
  }

  const unsubscribe = subscribe((state, meta) => {
    if (meta.type === 'language' || meta.type === 'replace') { flushNotes(); build(); return; }
    if (meta.type === 'note' || meta.type === 'answer') return;
    if (!findChain(chainId)) { modal.close(); return; }
    refresh(true);
  });

  function cleanup() {
    flushNotes();
    unsubscribe();
    clearTimeout(savedTimer);
  }

  build();
}
