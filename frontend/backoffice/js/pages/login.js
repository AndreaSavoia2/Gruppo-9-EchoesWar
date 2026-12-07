/**
 * @file Admin login page.
 */
import { login, getToken, errorMessage, consumeSessionExpired } from '../api.js';
import { readForm, showErrors, showNotice, hideNotice, setLoading } from '../form-utils.js';

const form = document.getElementById('login-form');
if (getToken()) window.location.href = 'card.html';
if (consumeSessionExpired()) showNotice('error', 'Sessione scaduta: accedi di nuovo.');

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  hideNotice();
  const values = readForm(form);
  const errors = {};
  if (!values.email) errors.email = 'Inserisci l’email.';
  if (!values.password) errors.password = 'Inserisci la password.';
  showErrors(form, errors);
  if (Object.keys(errors).length) return;
  const button = form.querySelector('button[type="submit"]');
  setLoading(button, true);
  try {
    await login(values.email, values.password);
    window.location.href = 'card.html';
  } catch (e) {
    showNotice('error', e.status === 401 ? 'Email o password non corrette.'
      : e.status === 403 ? 'Questo utente non ha i permessi di amministratore.' : errorMessage(e));
  } finally {
    setLoading(button, false);
  }
});
