// Lemniscate maths: arc-length parameterisation and gapless ring distribution.
import { BOARD_GEOMETRY as G } from '../config/appConfig.js';

const SAMPLES = 4000; // even, so index SAMPLES/2 is exactly the second centre crossing
let curveCache = null;

function rawPoint(t) {
  const s = Math.sin(t);
  const c = Math.cos(t);
  const d = 1 + s * s;
  return { x: (G.a * c) / d, y: (G.stretch * G.a * s * c) / d };
}

/** Curve starts at the centre (t = π/2), traverses the left loop, returns to the centre, then the right loop. */
function getCurve() {
  if (curveCache) return curveCache;
  const xs = new Float64Array(SAMPLES + 1);
  const ys = new Float64Array(SAMPLES + 1);
  const cum = new Float64Array(SAMPLES + 1);
  for (let i = 0; i <= SAMPLES; i += 1) {
    const p = rawPoint(Math.PI / 2 + (2 * Math.PI * i) / SAMPLES);
    xs[i] = p.x;
    ys[i] = p.y;
    if (i > 0) cum[i] = cum[i - 1] + Math.hypot(xs[i] - xs[i - 1], ys[i] - ys[i - 1]);
  }
  curveCache = { xs, ys, cum, length: cum[SAMPLES], half: cum[SAMPLES / 2] };
  return curveCache;
}

/** Point at arc length `s` (uniform along the curve, independent of t). */
export function pointAtLength(s) {
  const { xs, ys, cum } = getCurve();
  let lo = 0;
  let hi = SAMPLES;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (cum[mid] <= s) lo = mid; else hi = mid;
  }
  const span = cum[hi] - cum[lo] || 1;
  const k = (s - cum[lo]) / span;
  return { x: xs[lo] + (xs[hi] - xs[lo]) * k, y: ys[lo] + (ys[hi] - ys[lo]) * k };
}

/**
 * Distribute `total` ring centres evenly along the curve. Ring 0 sits on the centre crossing (which the
 * curve visits twice), the remaining rings are spread evenly inside each half, so there is no overlap at
 * the crossing and no unused slot.
 */
function distribute(total) {
  const { half } = getCurve();
  const leftCount = Math.floor((total - 1) / 2);
  const rightCount = total - 1 - leftCount;
  const list = [{ s: 0, loop: 'center' }];
  for (let j = 1; j <= leftCount; j += 1) list.push({ s: (j * half) / (leftCount + 1), loop: 'left' });
  for (let j = 1; j <= rightCount; j += 1) list.push({ s: half + (j * half) / (rightCount + 1), loop: 'right' });
  return list.map((item) => ({ ...item, ...pointAtLength(item.s) }));
}

const layoutCache = new Map();

/** Build the full board layout for `total` weeks in 'horizontal' (infinity) or 'vertical' (hourglass) mode. */
export function computeLayout(total, orientation = 'horizontal') {
  const key = `${total}:${orientation}`;
  if (layoutCache.has(key)) return layoutCache.get(key);

  const vertical = orientation === 'vertical';
  const box = vertical ? G.vertical : G.horizontal;
  const cx = box.w / 2;
  const cy = box.h / 2;
  // Rotate 90° for the hourglass: left loop → top loop, right loop → bottom loop.
  const place = (p) => (vertical ? { x: cx - p.y, y: cy + p.x } : { x: cx + p.x, y: cy + p.y });

  const distributed = distribute(total);
  const rings = distributed.map((d, index) => ({ week: index + 1, loop: d.loop, ...place(d) }));

  let minDist = Infinity;
  for (let i = 0; i < rings.length; i += 1) {
    for (let j = i + 1; j < rings.length; j += 1) {
      minDist = Math.min(minDist, Math.hypot(rings[i].x - rings[j].x, rings[i].y - rings[j].y));
    }
  }
  const radius = Number.isFinite(minDist)
    ? Math.min(G.maxRadius, Math.max(G.minRadius, minDist * G.radiusRatio))
    : G.maxRadius;

  // Guide path (faint curve behind the rings).
  const { xs, ys } = getCurve();
  let path = '';
  for (let i = 0; i < SAMPLES; i += 8) {
    const p = place({ x: xs[i], y: ys[i] });
    path += `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
  }
  path += 'Z';

  // Direction arrow leaving the start ring along the curve.
  const ahead = pointAtLength(20);
  const start = place({ x: xs[0], y: ys[0] });
  const next = place(ahead);
  const angle = (Math.atan2(next.y - start.y, next.x - start.x) * 180) / Math.PI;

  const layout = {
    orientation,
    box,
    rings,
    radius,
    path,
    arrow: { x: start.x, y: start.y, angle },
    loopCenters: {
      left: place({ x: -G.a * 0.55, y: 0 }),
      right: place({ x: G.a * 0.55, y: 0 }),
    },
  };
  layoutCache.set(key, layout);
  return layout;
}

/** Ray end-points around a ring (used by non-CSS consumers and tests). */
export function rayCoordinates(radius, count = 12, gap = 0.3, length = 0.75) {
  return Array.from({ length: count }, (_, i) => {
    const a = (i / count) * 2 * Math.PI - Math.PI / 2;
    const r0 = radius * (1 + gap);
    const r1 = r0 + radius * length;
    return { x1: Math.cos(a) * r0, y1: Math.sin(a) * r0, x2: Math.cos(a) * r1, y2: Math.sin(a) * r1 };
  });
}
