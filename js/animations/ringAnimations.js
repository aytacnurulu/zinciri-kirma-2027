// Ring graphic factory + arc (stroke-dashoffset) and completion pop controllers.
import { svg } from '../utils/dom.js';
import { duration, MOTION } from './motionConfig.js';
import { applySunLevel, RAY_COUNT } from './sunEffects.js';

let uid = 0;

/** Shared <defs> (hatch texture). Mounted once, referenced by every ring. */
export function mountSharedDefs() {
  if (document.getElementById('zk-shared-defs')) return;
  const holder = svg('svg', { id: 'zk-shared-defs', width: 0, height: 0, 'aria-hidden': 'true', focusable: 'false', class: 'shared-defs' },
    svg('defs', null,
      svg('pattern', { id: 'zk-hatch', width: 4, height: 4, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' },
        svg('line', { x1: 0, y1: 0, x2: 0, y2: 4, class: 'hatch-line' }))));
  document.body.prepend(holder);
}

export function playCompletionPop(ringEl) {
  if (duration(1) === 0) return;
  ringEl.classList.remove('is-popping');
  void ringEl.getBoundingClientRect(); // restart the animation
  ringEl.classList.add('is-popping');
  setTimeout(() => ringEl.classList.remove('is-popping'), MOTION.pop + 80);
}

/** Thick perimeter arc grows with each day until the ring closes at `minDays`. */
export function setArcProgress(arcEl, circumference, days, minDays) {
  const ratio = Math.min(days, minDays) / minDays;
  arcEl.style.strokeDashoffset = String(circumference * (1 - ratio));
}

/**
 * Build a ring (thin outline → growing arc → amber fill → sun rays → halo).
 * Coordinates are local to (0,0); the caller positions it.
 */
export function createRingGraphic({ r, label = '', sublabel = '' }) {
  const id = ++uid;
  const C = 2 * Math.PI * r;
  const arcWidth = Math.max(2.2, r * 0.15);
  const gap = r * 0.3;
  const rayLength = r * 0.75;
  const dash = (C / 8) - r * 0.28;

  const haloId = `zk-halo-${id}`;
  const defs = svg('defs', null,
    svg('radialGradient', { id: haloId },
      svg('stop', { offset: '0%', class: 'halo-stop halo-stop--in' }),
      svg('stop', { offset: '55%', class: 'halo-stop halo-stop--mid' }),
      svg('stop', { offset: '100%', class: 'halo-stop halo-stop--out' })));

  const halo = svg('circle', { class: 'ring__halo', r: r * 2.4, fill: `url(#${haloId})` });

  const rays = svg('g', { class: 'ring__rays' });
  for (let i = 0; i < RAY_COUNT; i += 1) {
    rays.append(svg('g', { transform: `rotate(${(i * 360) / RAY_COUNT}) translate(0 ${-(r + gap)})` },
      svg('line', { class: 'ring__ray', x1: 0, y1: 0, x2: 0, y2: -rayLength, 'stroke-width': Math.max(1.4, r * 0.1), 'stroke-linecap': 'round' })));
  }

  const base = svg('circle', { class: 'ring__base', r, 'stroke-dasharray': `${dash} ${r * 0.28}`, 'stroke-width': Math.max(1, r * 0.06) });
  const fill = svg('circle', { class: 'ring__fill', r: r - arcWidth / 2 });
  const hatch = svg('circle', { class: 'ring__hatch', r: r - arcWidth / 2, fill: 'url(#zk-hatch)' });
  const arc = svg('circle', { class: 'ring__arc', r, 'stroke-width': arcWidth, 'stroke-dasharray': C });
  arc.style.strokeDashoffset = String(C);
  const body = svg('g', { class: 'ring__body' }, base, fill, hatch, arc);

  const text = svg('text', { class: 'ring__label', 'font-size': (r * 0.9).toFixed(1) }, label);
  const subtext = sublabel ? svg('text', { class: 'ring__sublabel', y: r + r * 0.55, 'font-size': Math.max(6, r * 0.5).toFixed(1) }, sublabel) : null;

  const el = svg('g', { class: 'ring' }, defs, halo, rays, body, text, subtext);
  let previousDays = null;

  return {
    el,
    /** Update visuals for a week. `animate` enables the pop when the ring newly closes. */
    update({ days, minDays, animate = true }) {
      setArcProgress(arc, C, days, minDays);
      const done = days >= minDays;
      const wasDone = previousDays !== null && previousDays >= minDays;
      el.classList.toggle('is-complete', done);
      el.classList.toggle('is-started', days > 0);
      el.dataset.days = String(days);
      applySunLevel(el, rays, days, minDays);
      if (animate && done && !wasDone) playCompletionPop(el);
      previousDays = days;
    },
    setLabel(value) { text.textContent = value; },
    setSublabel(value) { if (subtext) subtext.textContent = value; },
  };
}
