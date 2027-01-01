// Modal, tab and language-switch transition helpers.
import { duration, MOTION } from './motionConfig.js';

export function animateModalIn(overlay) {
  void overlay.offsetWidth; // flush so the transition runs
  overlay.classList.add('is-open');
}

export function animateModalOut(overlay) {
  return new Promise((resolve) => {
    overlay.classList.remove('is-open');
    overlay.classList.add('is-leaving');
    setTimeout(resolve, duration(MOTION.modalOut));
  });
}

export function animateTabSwitch(el) {
  if (!el || duration(1) === 0) return;
  el.classList.remove('is-tab-entering');
  void el.offsetWidth;
  el.classList.add('is-tab-entering');
  setTimeout(() => el.classList.remove('is-tab-entering'), MOTION.tab + 40);
}

export function animateLanguageSwap(el) {
  if (!el || duration(1) === 0) return;
  el.classList.remove('is-lang-swapping');
  void el.offsetWidth;
  el.classList.add('is-lang-swapping');
  setTimeout(() => el.classList.remove('is-lang-swapping'), MOTION.langSwap + 40);
}

export function animateToastIn(el) {
  void el.offsetWidth;
  el.classList.add('is-visible');
}

export function animateToastOut(el) {
  return new Promise((resolve) => {
    el.classList.remove('is-visible');
    setTimeout(resolve, duration(MOTION.toast));
  });
}
