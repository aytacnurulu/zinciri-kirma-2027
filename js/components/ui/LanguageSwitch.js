import { h } from '../../utils/dom.js';
import { t, getLocale } from '../../i18n/index.js';
import { LANGUAGES } from '../../config/appConfig.js';
import { setLanguage } from '../../state/store.js';

/** AZ | EN switcher. Call `.render()` after a locale change to refresh pressed states/labels. */
export function createLanguageSwitch() {
  const root = h('div', { class: 'lang-switch', role: 'group' });
  const buttons = LANGUAGES.map((lang) => h('button', {
    type: 'button', class: 'lang-switch__btn', dataset: { lang }, onClick: () => setLanguage(lang),
  }));
  root.append(buttons[0], h('span', { class: 'lang-switch__sep', 'aria-hidden': 'true' }, '|'), buttons[1]);

  function render() {
    root.setAttribute('aria-label', t('lang.label'));
    buttons.forEach((btn) => {
      const lang = btn.dataset.lang;
      btn.textContent = t(`lang.${lang}`);
      btn.setAttribute('aria-pressed', String(lang === getLocale()));
      btn.setAttribute('lang', lang);
    });
  }
  render();
  return { el: root, render };
}
