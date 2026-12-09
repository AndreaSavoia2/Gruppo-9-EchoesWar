/**
 * @file "Create package" and "Update package" pages (same logic, mode chosen by data-mode on the form).
 */
import { requireAccess, getList, createPackage, updatePackage, errorMessage } from '../api.js';
import { createLayout } from '../layout.js';
import { CREATED_CODE } from '../config.js';
import { validatePackage } from '../validators.js';
import {
  readForm, showErrors, enableLiveValidation, showNotice, hideNotice, fillSelect, setLoading,
} from '../form-utils.js';

requireAccess();
const form = document.querySelector('form[data-mode]');
const isUpdate = form.dataset.mode === 'update';
createLayout(isUpdate ? 'update-package.html' : 'package.html');

/**
 * @param {object} values Form values.
 * @returns {Object<string,string>} Validation errors.
 */
const validate = (values) => validatePackage(values, { update: isUpdate });
const live = enableLiveValidation(form, validate);

/** Loads the existing packages into the update select. */
async function loadPackages() {
  try {
    fillSelect(form.elements.packageId, await getList('packs'));
  } catch (e) {
    showNotice('error', `Pacchetti non caricati. ${errorMessage(e)}`);
  }
}

/** Shows the effective probabilities derived from the two thresholds (the server computes the legendary one). */
function updateSummary() {
  const summary = document.getElementById('summary');
  if (!summary) return;
  const { commonPercent: common, rarePercent: rare } = readForm(form);
  const valid = Number.isInteger(common) && Number.isInteger(rare) && common >= 0 && common <= rare && rare <= 100;
  summary.textContent = valid
    ? `Per ogni carta casuale: comune ${common}% · rara ${rare - common}% · leggendaria ${100 - rare}%.`
    : '';
}

form.addEventListener('input', updateSummary);
form.addEventListener('reset', () => setTimeout(updateSummary));

if (isUpdate) loadPackages();

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  hideNotice();
  const values = readForm(form);
  const errors = validate(values);
  live.touchAll();
  showErrors(form, errors);
  if (Object.keys(errors).length) return;
  const button = form.querySelector('button[type="submit"]');
  setLoading(button, true);
  try {
    let created;
    if (isUpdate) await updatePackage(values.packageId, values);
    else created = await createPackage(values);
    const code = CREATED_CODE(created);
    showNotice('success', isUpdate ? 'Pacchetto aggiornato correttamente.'
      : `Pacchetto creato correttamente${code ? ` (codice: ${code})` : ''}.`);
    if (!isUpdate) { form.reset(); live.reset(); showErrors(form, {}); }
  } catch (e) {
    if (e.fields) showErrors(form, e.fields);
    showNotice('error', errorMessage(e));
  } finally {
    setLoading(button, false);
  }
});
