// Bonus-day sun effects: ray length, glow and halo are driven by CSS variables set here.
import { DAYS_IN_WEEK } from '../config/appConfig.js';

export const RAY_COUNT = 12;

/**
 * Sun level for a week.
 * f (0..1): 0 at `minDays`, 1 at 7 days; bonus days scale linearly in between.
 */
export function getSunLevel(days, minDays) {
  const bonus = Math.max(0, days - minDays);
  const full = days >= DAYS_IN_WEEK;
  const span = Math.max(1, DAYS_IN_WEEK - minDays);
  const f = full ? 1 : Math.min(1, bonus / span);
  return { bonus, full, f, active: bonus > 0 || full };
}

export function applySunLevel(ringEl, raysEl, days, minDays) {
  const { bonus, full, f, active } = getSunLevel(days, minDays);
  const rays = raysEl.querySelectorAll('.ring__ray');
  rays.forEach((ray, i) => {
    // Short & crisp on the first bonus day, longer later, rhythmic long/short at full radiance.
    let k = active ? 0.22 + 0.78 * f : 0;
    if (full && i % 2 === 1) k *= 0.62;
    ray.style.setProperty('--k', k.toFixed(3));
  });
  ringEl.style.setProperty('--f', f.toFixed(3));
  ringEl.style.setProperty('--halo', full ? '1' : (f * 0.3).toFixed(3));
  ringEl.classList.toggle('has-rays', active);
  ringEl.classList.toggle('is-full', full);
  ringEl.dataset.bonus = String(bonus);
}
