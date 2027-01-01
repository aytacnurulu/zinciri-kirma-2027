// Centralised motion settings + prefers-reduced-motion handling.
const query = window.matchMedia('(prefers-reduced-motion: reduce)');

export const isReducedMotion = () => query.matches;

export const MOTION = {
  arc: 520,
  pop: 620,
  rays: 600,
  modalIn: 260,
  modalOut: 200,
  tab: 320,
  langSwap: 260,
  toast: 240,
  easing: {
    out: 'cubic-bezier(0.22, 1, 0.36, 1)',
    spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
    inOut: 'cubic-bezier(0.65, 0, 0.35, 1)',
  },
};

/** Duration to actually wait for: 0 when the user prefers reduced motion. */
export const duration = (ms) => (isReducedMotion() ? 0 : ms);

/** Push the JS-side timings into CSS so stylesheets and scripts stay in sync. */
export function syncCssMotionVars(root = document.documentElement) {
  root.style.setProperty('--dur-arc', `${MOTION.arc}ms`);
  root.style.setProperty('--dur-pop', `${MOTION.pop}ms`);
  root.style.setProperty('--dur-rays', `${MOTION.rays}ms`);
  root.style.setProperty('--ease-out', MOTION.easing.out);
  root.style.setProperty('--ease-spring', MOTION.easing.spring);
}
