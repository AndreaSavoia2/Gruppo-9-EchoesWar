/**
 * @file Reusable form helpers: reading values, errors under the fields,
 * outcome notices, filling the selects.
 */
import { OPTION } from './config.js';

/**
 * Reads the form values. Numeric fields become numbers (null if empty), file fields the chosen File (null if none).
 * @param {HTMLFormElement} form
 * @returns {Object<string,string|number|File|null>}
 */
export function readForm(form) {
  const values = {};
  for (const field of form.elements) {
    if (!field.name) continue;
    if (field.type === 'file') values[field.name] = field.files[0] ?? null;
    else values[field.name] = field.type === 'number'
      ? (field.value === '' ? null : Number(field.value))
      : field.value.trim();
  }
  return values;
}

/**
 * Shows (or hides, if the message is empty) the error under a field.
 * @param {HTMLFormElement} form
 * @param {string} name `name` attribute of the field.
 * @param {string} [message]
 */
export function showError(form, name, message) {
  const field = form.elements[name];
  const box = form.querySelector(`[data-error="${name}"]`);
  if (!field || !box) return;
  box.id = `error-${name}`;
  box.textContent = message || '';
  box.hidden = !message;
  field.setAttribute('aria-describedby', box.id);
  field.setAttribute('aria-invalid', message ? 'true' : 'false');
}

/**
 * Updates all the form errors and moves the focus to the first wrong field.
 * @param {HTMLFormElement} form
 * @param {Object<string,string>} errors Result of a validator.
 */
export function showErrors(form, errors) {
  const names = [...form.querySelectorAll('[data-error]')].map((box) => box.dataset.error);
  names.forEach((name) => showError(form, name, errors[name]));
  const first = names.find((name) => errors[name]);
  if (first) form.elements[first].focus();
}

/**
 * Live validation: after a field is left, its error stays up to date while typing.
 * @param {HTMLFormElement} form
 * @param {(values: object) => Object<string,string>} validator
 * @returns {{touchAll: Function, reset: Function}}
 */
export function enableLiveValidation(form, validator) {
  const touched = new Set();
  const update = () => {
    const errors = validator(readForm(form));
    touched.forEach((name) => showError(form, name, errors[name]));
  };
  form.addEventListener('focusout', (event) => {
    if (event.target.name) { touched.add(event.target.name); update(); }
  });
  form.addEventListener('input', (event) => { if (touched.has(event.target.name)) update(); });
  return {
    touchAll: () => [...form.elements].forEach((field) => field.name && touched.add(field.name)),
    reset: () => touched.clear(),
  };
}

/**
 * Shows a success or error notice at the top of the page.
 * @param {'success'|'error'} type
 * @param {string} text
 */
export function showNotice(type, text) {
  const box = document.getElementById('notice');
  box.className = `notice notice-${type}`;
  box.textContent = text;
  box.hidden = false;
  box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

/** Hides the notice. */
export function hideNotice() {
  document.getElementById('notice').hidden = true;
}

/**
 * Fills a select. If the list is empty it stays usable and shows an informative text.
 * @param {HTMLSelectElement} select
 * @param {Array} items Items returned by the backend.
 * @param {{placeholder?: string, emptyLabel?: string|null}} [labels] First option text; `emptyLabel` replaces it
 *   when the list is empty (null keeps the placeholder).
 */
export function fillSelect(select, items, { placeholder = 'Seleziona…', emptyLabel = 'Nessuna opzione disponibile' } = {}) {
  select.length = 1;
  select.options[0].textContent = items.length || emptyLabel === null ? placeholder : emptyLabel;
  for (const item of items) select.add(new Option(OPTION.label(item), OPTION.value(item)));
}

/**
 * Disables the button while saving is in progress.
 * @param {HTMLButtonElement} button
 * @param {boolean} active
 */
export function setLoading(button, active) {
  button.disabled = active;
  button.dataset.text ??= button.textContent;
  button.textContent = active ? 'Salvataggio…' : button.dataset.text;
}
