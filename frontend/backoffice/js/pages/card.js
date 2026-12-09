/**
 * @file "Create card" page.
 */
import { CREATED_CODE } from '../config.js';
import { requireAccess, getList, createCard, uploadCardImage, errorMessage } from '../api.js';
import { createLayout } from '../layout.js';
import { validateCard } from '../validators.js';
import {
  readForm, showErrors, enableLiveValidation, showNotice, hideNotice, fillSelect, setLoading,
} from '../form-utils.js';

requireAccess();
createLayout('card.html');

const form = document.getElementById('card-form');
const live = enableLiveValidation(form, validateCard);

/** Selects filled from the backend: form field, list name, label shown in errors, first option text. */
const SELECTS = [
  { field: 'echoId', list: 'factions', label: 'Eco' },
  { field: 'schoolId', list: 'schools', label: 'Scuola' },
  { field: 'tierId', list: 'tiers', label: 'Tier' },
  { field: 'effectId', list: 'effects', label: 'Effetto', placeholder: 'Nessun effetto', emptyLabel: null },
];

/** Loads Eco, School, Tier and Effect lists from the backend and reports all the failed ones in one notice. */
async function loadSelects() {
  const failures = [];
  await Promise.all(SELECTS.map(async ({ field, list, label, placeholder, emptyLabel }) => {
    const options = { placeholder, emptyLabel };
    try {
      fillSelect(form.elements[field], await getList(list), options);
    } catch (e) {
      fillSelect(form.elements[field], [], options);
      failures.push({ label, error: e });
    }
  }));
  if (failures.length) {
    const names = failures.map(({ label }) => label).join(', ');
    showNotice('error', `Liste non caricate: ${names}. ${errorMessage(failures[0].error)}`);
  }
}
loadSelects();

/**
 * Card already created whose artwork upload failed: needed to retry
 * without creating a duplicate.
 * @type {{id: number, code: string}|null}
 */
let pendingCard = null;

/**
 * Uploads the artwork of an already created card.
 * @param {{id: number, code: string}} card
 * @param {File} file
 * @param {HTMLButtonElement} button
 * @returns {Promise<boolean>} true if the upload succeeded.
 */
async function uploadImage(card, file, button) {
  try {
    await uploadCardImage(card.id, file);
    return true;
  } catch (e) {
    pendingCard = card;
    button.dataset.text = 'Riprova caricamento immagine';
    showNotice('error', `Carta creata (codice: ${card.code}), ma l’immagine non è stata caricata. ${errorMessage(e)} `
      + 'Scegli di nuovo il file e premi “Riprova caricamento immagine”, oppure ricarica la pagina per una nuova carta.');
    return false;
  }
}

/** Clears the form and the validation state after a completed save. */
function resetForm() {
  form.reset();
  live.reset();
  showErrors(form, {});
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  hideNotice();
  const values = readForm(form);
  const button = form.querySelector('button[type="submit"]');

  if (pendingCard) {
    const error = values.artFile ? validateCard(values).artFile : 'Scegli il file da caricare.';
    showErrors(form, { artFile: error });
    if (error) return;
    setLoading(button, true);
    const { code } = pendingCard;
    const succeeded = await uploadImage(pendingCard, values.artFile, button);
    setLoading(button, false);
    if (succeeded) {
      showNotice('success', `Carta creata correttamente (codice: ${code}), immagine inclusa.`);
      pendingCard = null;
      button.dataset.text = 'Salva carta';
      button.textContent = 'Salva carta';
      resetForm();
    }
    return;
  }

  const errors = validateCard(values);
  live.touchAll();
  showErrors(form, errors);
  if (Object.keys(errors).length) return;
  setLoading(button, true);
  try {
    const created = await createCard(values);
    const code = CREATED_CODE(created);
    if (values.artFile && !(await uploadImage({ id: created.id, code }, values.artFile, button))) return;
    showNotice('success', `Carta creata correttamente${code ? ` (codice: ${code})` : ''}.`);
    resetForm();
  } catch (e) {
    if (e.fields) showErrors(form, e.fields);
    showNotice('error', errorMessage(e));
  } finally {
    setLoading(button, false);
  }
});
