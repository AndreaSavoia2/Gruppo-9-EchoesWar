/**
 * @file Form validation rules. Pure functions: they receive the values and
 * return an object { fieldName: message }. Empty = everything valid.
 * They must stay aligned with the server checks.
 */
import { RULES } from './config.js';

/**
 * @param {*} v
 * @returns {boolean} true if the value is empty.
 */
const isEmpty = (v) => v === null || v === undefined || Number.isNaN(v) || String(v).trim() === '';

/**
 * Checks a number with optional limits.
 * @param {number|null} v
 * @param {{min?: number, max?: number, integer?: boolean}} [limits]
 * @returns {string|null} Error message or null.
 */
function checkNumber(v, { min, max, integer = true } = {}) {
  if (isEmpty(v)) return 'Campo obbligatorio.';
  if (integer && !Number.isInteger(v)) return 'Inserisci un numero intero.';
  if (min !== undefined && v < min) return `Inserisci un valore di almeno ${min}.`;
  if (max !== undefined && v > max) return `Inserisci un valore non superiore a ${max}.`;
  return null;
}

/**
 * The artwork is optional: when present it must be a WebP within the server limit.
 * @param {File|null} file
 * @returns {string|null} Error message or null.
 */
function checkImage(file) {
  if (!file) return null;
  if (file.type !== RULES.imageType) return 'Formato non valido: è accettato solo WebP.';
  if (file.size > RULES.maxImageBytes) return `Immagine troppo grande (massimo ${RULES.maxImageBytes / 1024 / 1024} MB).`;
  return null;
}

/**
 * Mandatory names and optional descriptions.
 * @param {object} v Values.
 * @returns {object}
 */
function checkTexts(v) {
  const errors = {};
  for (const field of ['nameIt', 'nameEn']) {
    if (isEmpty(v[field])) errors[field] = 'Campo obbligatorio.';
    else if (String(v[field]).length > RULES.maxName) errors[field] = `Massimo ${RULES.maxName} caratteri.`;
  }
  for (const field of ['descriptionIt', 'descriptionEn']) {
    if (!isEmpty(v[field]) && String(v[field]).length > RULES.maxDescription) errors[field] = `Massimo ${RULES.maxDescription} caratteri.`;
  }
  return errors;
}

/**
 * Removes from the object the fields without a message.
 * @param {object} errors Object with messages or null.
 * @returns {object}
 */
function onlyErrors(errors) {
  return Object.fromEntries(Object.entries(errors).filter(([, message]) => message));
}

/**
 * Validation of the "Create card" form.
 * @param {object} v Form values.
 * @returns {Object<string,string>}
 */
export function validateCard(v) {
  const errors = {
    ...checkTexts(v),
    attack: checkNumber(v.attack, { min: 0, max: RULES.maxStat }),
    defense: checkNumber(v.defense, { min: 0, max: RULES.maxStat }),
    cost: checkNumber(v.cost, { min: RULES.minCost, max: RULES.maxCost }),
    maxDeckCopies: checkNumber(v.maxDeckCopies, { min: 1, max: RULES.maxDeckCopies }),
    artFile: checkImage(v.artFile),
  };
  if (RULES.requireSelects) {
    const required = ['echoId', 'schoolId', 'tierId', ...(RULES.optionalEffect ? [] : ['effectId'])];
    for (const field of required) if (isEmpty(v[field])) errors[field] = 'Seleziona un’opzione.';
  }
  return onlyErrors(errors);
}

/**
 * Validation of the package forms (create and update).
 * @param {object} v Form values.
 * @param {{update?: boolean}} [options] When updating: no name/description, the id is required.
 * @returns {Object<string,string>}
 */
export function validatePackage(v, { update = false } = {}) {
  const errors = update
    ? { packageId: isEmpty(v.packageId) ? 'Seleziona il pacchetto da modificare.' : null }
    : checkTexts(v);
  Object.assign(errors, {
    cardCount: checkNumber(v.cardCount, { min: 1 }),
    guaranteedCommons: checkNumber(v.guaranteedCommons, { min: 0 }),
    guaranteedRares: checkNumber(v.guaranteedRares, { min: 0 }),
    legendaryCycle: checkNumber(v.legendaryCycle, { min: 1 }),
    creditCost: checkNumber(v.creditCost, { min: 1, max: RULES.maxPackageCredits }),
  });
  if (!errors.cardCount && !errors.guaranteedCommons && !errors.guaranteedRares
      && v.guaranteedCommons + v.guaranteedRares >= v.cardCount) {
    errors.guaranteedCommons = `Comuni + rare (${v.guaranteedCommons + v.guaranteedRares}) devono essere meno del numero di carte (${v.cardCount}).`;
    errors.guaranteedRares = errors.guaranteedCommons;
  }
  const threshold = (x) => (isEmpty(x) ? (RULES.requirePercentages ? 'Campo obbligatorio.' : null) : checkNumber(x, { min: 0, max: 100 }));
  const commonError = threshold(v.commonPercent);
  const rareError = threshold(v.rarePercent);
  errors.commonPercent = commonError;
  errors.rarePercent = rareError;
  if (!rareError && !isEmpty(v.rarePercent) && v.rarePercent < 1) errors.rarePercent = 'La percentuale delle rare deve essere almeno 1.';
  if (!commonError && !rareError && !isEmpty(v.commonPercent) && !isEmpty(v.rarePercent) && v.commonPercent > v.rarePercent) {
    errors.commonPercent = 'La percentuale delle comuni non può essere maggiore di quella delle rare.';
  }
  return onlyErrors(errors);
}
