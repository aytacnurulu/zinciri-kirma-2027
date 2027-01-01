import { h } from '../utils/dom.js';
import { t, getLocale } from '../i18n/index.js';
import { ACCENT_COLORS, LIMITS, DEFAULT_COLOR, DEFAULT_MIN_DAYS } from '../config/appConfig.js';
import { Button } from './ui/Button.js';
import { openModal } from './ui/Modal.js';
import { showToast } from './ui/Toast.js';
import { validateChainForm } from '../utils/validators.js';
import { alignToMonday, toISO, formatShort, parseISO, isValidISO } from '../utils/dateUtils.js';
import { resolveText, TEXT_FIELDS } from '../utils/chainModel.js';
import { addChain, updateChain, archiveChain } from '../state/store.js';
import { onLocaleChange } from '../i18n/index.js';

/** Create (no `chain`) or edit a chain. */
export function openChainForm({ chain = null } = {}) {
  const editing = !!chain;
  const mondayOfToday = toISO(alignToMonday(new Date()));
  const initial = {
    title: chain ? resolveText(chain, 'title') : '',
    promptQuestion: chain ? resolveText(chain, 'promptQuestion') : '',
    periodLabel: chain ? resolveText(chain, 'periodLabel') : '',
    startDate: chain ? chain.startDate : mondayOfToday,
    totalWeeks: chain ? chain.totalWeeks : 12,
    minDaysPerWeek: chain ? chain.minDaysPerWeek : DEFAULT_MIN_DAYS,
    color: chain ? chain.color : DEFAULT_COLOR,
  };
  const values = { ...initial };
  let errors = {};

  const modal = openModal({ title: '', size: 'md', className: 'chain-form-modal', onClose: () => unsubscribe() });

  function field(name, label, control, hint) {
    const error = errors[name];
    return h('div', { class: `field${error ? ' has-error' : ''}` },
      h('label', { class: 'field__label', for: `cf-${name}` }, label),
      control,
      hint ? h('p', { class: 'field__hint' }, hint) : null,
      error ? h('p', { class: 'field__error', role: 'alert' }, t(error.key, error.params)) : null);
  }

  function textInput(name, placeholder, max) {
    return h('input', {
      id: `cf-${name}`, name, type: 'text', class: 'input', value: values[name], placeholder, maxlength: max,
      'aria-invalid': errors[name] ? 'true' : null,
      onInput: (e) => { values[name] = e.target.value; },
    });
  }

  function build() {
    modal.setTitle(editing ? t('form.titleEdit') : t('form.titleNew'));
    const snapped = isValidISO(values.startDate) ? toISO(alignToMonday(values.startDate)) : values.startDate;

    const startInput = h('input', {
      id: 'cf-startDate', type: 'date', class: 'input', value: values.startDate,
      onChange: (e) => {
        if (isValidISO(e.target.value)) {
          values.startDate = toISO(alignToMonday(e.target.value));
          e.target.value = values.startDate;
          hint.textContent = t('form.startHint', { date: formatShort(parseISO(values.startDate)) });
        } else values.startDate = e.target.value;
      },
    });
    const hint = h('p', { class: 'field__hint' }, isValidISO(snapped) ? t('form.startHint', { date: formatShort(parseISO(snapped)) }) : '');
    const startField = h('div', { class: `field${errors.startDate ? ' has-error' : ''}` },
      h('label', { class: 'field__label', for: 'cf-startDate' }, t('form.startDate')), startInput, hint,
      errors.startDate ? h('p', { class: 'field__error', role: 'alert' }, t(errors.startDate.key)) : null);

    const weeksInput = h('input', {
      id: 'cf-totalWeeks', type: 'number', class: 'input', min: LIMITS.minWeeks, max: LIMITS.maxWeeks, step: 1, inputmode: 'numeric', value: values.totalWeeks,
      onInput: (e) => { values.totalWeeks = e.target.value; },
    });
    const minSelect = h('select', {
      id: 'cf-minDaysPerWeek', class: 'input',
      onChange: (e) => { values.minDaysPerWeek = Number(e.target.value); },
    }, [1, 2, 3, 4, 5, 6, 7].map((n) => h('option', { value: n, selected: Number(values.minDaysPerWeek) === n }, t('form.minDaysOption', { n }))));

    const swatches = h('div', { class: 'swatches', role: 'radiogroup', 'aria-label': t('form.color') },
      ACCENT_COLORS.map((color) => h('button', {
        type: 'button', role: 'radio', class: `swatch${values.color.toLowerCase() === color.toLowerCase() ? ' is-selected' : ''}`,
        'aria-checked': String(values.color.toLowerCase() === color.toLowerCase()), 'aria-label': t('form.colorOption', { color }),
        style: { '--swatch': color },
        onClick: () => { values.color = color; build(); },
      })),
      h('input', { type: 'color', class: 'swatch-custom', value: values.color, 'aria-label': t('form.customColor'), onInput: (e) => { values.color = e.target.value; }, onChange: () => build() }));

    const form = h('form', { class: 'form', novalidate: true, onSubmit: submit },
      field('title', t('form.title'), textInput('title', t('form.titlePlaceholder'), LIMITS.titleMax)),
      field('promptQuestion', t('form.goal'), textInput('promptQuestion', t('form.goalPlaceholder'), LIMITS.goalMax)),
      field('periodLabel', t('form.period'), textInput('periodLabel', t('form.periodPlaceholder'), LIMITS.periodMax)),
      h('div', { class: 'form__row' }, startField,
        field('totalWeeks', t('form.totalWeeks'), weeksInput)),
      field('minDaysPerWeek', t('form.minDays'), minSelect),
      h('div', { class: `field${errors.color ? ' has-error' : ''}` }, h('span', { class: 'field__label' }, t('form.color')), swatches,
        errors.color ? h('p', { class: 'field__error', role: 'alert' }, t(errors.color.key)) : null));

    modal.body.replaceChildren(form);
    modal.footer.replaceChildren(...[
      editing ? Button({ label: t('form.archive'), icon: 'archive', variant: 'ghost', className: 'footer-left', onClick: () => { archiveChain(chain.id, true); showToast(t('toast.chainArchived')); modal.close(); } }) : null,
      Button({ label: t('common.cancel'), variant: 'ghost', onClick: () => modal.close() }),
      Button({ label: editing ? t('common.save') : t('form.create'), variant: 'primary', onClick: submit }),
    ].filter(Boolean));
  }

  function submit(event) {
    event?.preventDefault?.();
    const snapshot = { ...values, totalWeeks: Number(values.totalWeeks), minDaysPerWeek: Number(values.minDaysPerWeek) };
    errors = validateChainForm(snapshot);
    if (Object.keys(errors).length) { build(); modal.body.querySelector('.has-error input, .has-error select')?.focus(); return; }
    const data = {
      title: snapshot.title.trim(),
      promptQuestion: snapshot.promptQuestion.trim(),
      periodLabel: snapshot.periodLabel.trim(),
      startDate: toISO(alignToMonday(snapshot.startDate)),
      totalWeeks: snapshot.totalWeeks,
      minDaysPerWeek: snapshot.minDaysPerWeek,
      color: snapshot.color,
    };
    if (editing) {
      const patch = { ...data };
      // Starter rule: once the user edits the text, stop translating it so it is never overwritten.
      const textChanged = TEXT_FIELDS.some((f) => data[f] !== (initial[f] ?? '').trim());
      if (textChanged) for (const f of TEXT_FIELDS) patch[`${f}Key`] = null;
      updateChain(chain.id, patch);
      showToast(t('toast.chainUpdated'));
    } else {
      addChain(data);
      showToast(t('toast.chainCreated'));
    }
    modal.close();
  }

  // Keep typed values when the language changes while the form is open.
  const unsubscribe = onLocaleChange(() => build());
  void getLocale;
  build();
  modal.body.querySelector('input')?.focus();
}
