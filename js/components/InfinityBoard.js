import { h, svg, debounce } from '../utils/dom.js';
import { t, getLocale } from '../i18n/index.js';
import { MOBILE_QUERY, DAYS_IN_WEEK, LIMITS } from '../config/appConfig.js';
import { computeLayout } from '../utils/geometry.js';
import {
  weekStart, addDays, formatShort, formatRange, weekEnd, getCurrentWeekNumber, monthName, upperLocale,
} from '../utils/dateUtils.js';
import { resolveText, getWeek, countDays } from '../utils/chainModel.js';
import { createRingGraphic } from '../animations/ringAnimations.js';
import { animateTabSwitch } from '../animations/uiAnimations.js';
import { hexToRgba } from '../utils/dom.js';
import { getActiveChain, setAnswer } from '../state/store.js';
import { Button } from './ui/Button.js';

const pct = (value, total) => `${((value / total) * 100).toFixed(2)}%`;

export function createInfinityBoard(root, { onOpenWeek, onNewChain }) {
  const media = window.matchMedia(MOBILE_QUERY);
  let lastState = null;
  let key = '';
  let entries = [];
  let answerInputs = {};
  let builtChainId = null;
  let fresh = true;

  media.addEventListener('change', () => lastState && render(lastState));

  function buildEmpty() {
    root.replaceChildren(h('div', { class: 'empty' },
      h('h2', { class: 'empty__title' }, t('empty.title')),
      h('p', { class: 'empty__text' }, t('empty.text')),
      Button({ label: t('tabs.new'), variant: 'primary', onClick: onNewChain })));
  }

  function buildPrompt(chain, side, layout, texts) {
    const center = layout.loopCenters[side];
    const vertical = layout.orientation === 'vertical';
    const debouncedSave = debounce((value) => setAnswer(chain.id, side, value), 300);
    const input = h('input', {
      type: 'text', class: 'prompt__answer', maxlength: LIMITS.answerMax, autocomplete: 'off',
      placeholder: side === 'left' ? t('board.prompt.leftPlaceholder') : t('board.prompt.rightPlaceholder'),
      'aria-label': side === 'left' ? t('board.prompt.left') : t('board.prompt.right'),
      onInput: (e) => debouncedSave(e.target.value),
      onBlur: (e) => debouncedSave.flush(e.target.value),
    });
    answerInputs[side] = input;
    return h('div', {
      class: `prompt prompt--${side}`,
      style: { left: pct(center.x, layout.box.w), top: pct(center.y, layout.box.h), width: vertical ? '56%' : '30%' },
    },
    h('p', { class: 'prompt__question' }, side === 'left' ? t('board.prompt.left') : t('board.prompt.right')),
    side === 'right' && texts.period ? h('p', { class: 'prompt__period' }, upperLocale(texts.period)) : null,
    input,
    side === 'left' && texts.goal ? h('p', { class: 'prompt__hint' }, texts.goal) : null);
  }

  function buildRings(chain, layout) {
    const current = getCurrentWeekNumber(chain);
    const group = svg('g', { class: 'board__rings' });
    entries = layout.rings.map((pos, i) => {
      const monday = weekStart(chain, pos.week);
      const prevMonday = i > 0 ? weekStart(chain, pos.week - 1) : null;
      const showMonth = !prevMonday || prevMonday.getMonth() !== monday.getMonth();
      const graphic = createRingGraphic({
        r: layout.radius,
        label: String(monday.getDate()),
        sublabel: showMonth && layout.radius >= 12 ? upperLocale(monthName(monday.getMonth(), { short: true })) : '',
      });
      const hit = svg('circle', { class: 'ring-hit', r: layout.radius * 1.3 });
      const range = formatRange(monday, weekEnd(chain, pos.week));
      const slot = svg('g', {
        class: `ring-slot${pos.week === current ? ' is-current' : ''}`, transform: `translate(${pos.x.toFixed(1)} ${pos.y.toFixed(1)})`,
        role: 'button', tabindex: 0,
      }, svg('title', null, range), graphic.el, hit);
      const open = () => onOpenWeek(chain.id, pos.week);
      slot.addEventListener('click', open);
      slot.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
      group.append(slot);
      return { week: pos.week, graphic, slot, range };
    });
    return group;
  }

  function buildLegend(chain) {
    const min = chain.minDaysPerWeek;
    const items = [];
    for (let d = 1; d < min; d += 1) items.push({ days: d, label: t('legend.day', { n: d }) });
    items.push({ days: min, label: t('legend.core', { n: min }) });
    if (min < DAYS_IN_WEEK) items.push({ days: DAYS_IN_WEEK, label: t('legend.bonus', { from: min + 1, to: DAYS_IN_WEEK }) });
    const figures = items.map((item) => {
      const graphic = createRingGraphic({ r: 16 });
      graphic.update({ days: item.days, minDays: min, animate: false });
      return h('figure', { class: 'legend__item' },
        svg('svg', { viewBox: '-36 -36 72 72', class: 'legend__ring', 'aria-hidden': 'true' }, graphic.el),
        h('figcaption', null, item.label));
    });
    return h('section', { class: 'legend', 'aria-label': t('legend.title') },
      h('div', { class: 'legend__rings' }, figures),
      h('div', { class: 'legend__rules' },
        h('p', null, t('legend.rule1')), h('p', null, t('legend.rule2')),
        h('p', null, t('legend.rule3', { min })), h('p', null, t('legend.rule4'))));
  }

  function build(chain, orientation, texts) {
    const layout = computeLayout(chain.totalWeeks, orientation);
    answerInputs = {};
    const r = layout.radius;
    const arrowSize = r * 0.34;
    const arrow = svg('g', { class: 'board__arrow', transform: `translate(${layout.arrow.x.toFixed(1)} ${layout.arrow.y.toFixed(1)}) rotate(${layout.arrow.angle.toFixed(1)}) translate(${(r * 1.6).toFixed(1)} 0)` },
      svg('title', null, t('board.startHere')),
      svg('polygon', { points: `${-arrowSize},${-arrowSize} ${arrowSize * 1.3},0 ${-arrowSize},${arrowSize}` }));

    const board = svg('svg', {
      class: 'board__svg', viewBox: `0 0 ${layout.box.w} ${layout.box.h}`, role: 'group',
      'aria-label': t('board.aria', { weeks: chain.totalWeeks }), preserveAspectRatio: 'xMidYMid meet',
    }, svg('path', { class: 'board__guide', d: layout.path }), buildRings(chain, layout), arrow);

    const stage = h('div', {
      class: `board__stage board__stage--${orientation}`,
      style: { aspectRatio: `${layout.box.w} / ${layout.box.h}`, '--accent': chain.color, '--accent-glow': hexToRgba(chain.color, 0.65) },
    }, board, buildPrompt(chain, 'left', layout, texts), buildPrompt(chain, 'right', layout, texts));

    root.replaceChildren(h('section', { class: 'board', style: { '--accent': chain.color, '--accent-glow': hexToRgba(chain.color, 0.65) } },
      h('div', { class: 'board__intro' },
        h('h2', { class: 'board__title' }, texts.title),
        h('p', { class: 'board__tagline' }, t('app.tagline', { min: chain.minDaysPerWeek }))),
      stage, buildLegend(chain)));
    if (builtChainId !== chain.id) animateTabSwitch(stage);
    builtChainId = chain.id;
    fresh = true;
  }

  function render(state) {
    lastState = state;
    const chain = getActiveChain(state);
    if (!chain) { if (key !== 'empty' || true) { key = 'empty'; builtChainId = null; buildEmpty(); } return; }
    const orientation = media.matches ? 'vertical' : 'horizontal';
    const texts = { title: resolveText(chain, 'title'), goal: resolveText(chain, 'promptQuestion'), period: resolveText(chain, 'periodLabel') };
    const newKey = [chain.id, chain.totalWeeks, chain.startDate, chain.minDaysPerWeek, chain.color, orientation, getLocale(), texts.title, texts.goal, texts.period].join('|');
    if (newKey !== key) { key = newKey; build(chain, orientation, texts); }

    entries.forEach((entry) => {
      const days = countDays(getWeek(chain, entry.week));
      entry.graphic.update({ days, minDays: chain.minDaysPerWeek, animate: !fresh });
      entry.slot.setAttribute('aria-label', t('board.ringAria', { week: entry.week, range: entry.range, done: days, min: chain.minDaysPerWeek }));
    });
    fresh = false;
    for (const side of ['left', 'right']) {
      const input = answerInputs[side];
      if (input && document.activeElement !== input && input.value !== chain.answers[side]) input.value = chain.answers[side];
    }
  }

  return { render };
}
