/**
 * @file HTTP client towards the backend and admin session handling.
 */
import { API_BASE_URL, ENDPOINTS, LOGIN, FIELDS, UPDATE_PACKAGE_METHOD, ADMIN_ROLE } from './config.js';

const TOKEN_KEY = 'backoffice_token';
const EXPIRED_KEY = 'backoffice_session_expired';
let refreshInProgress = null;

/** Form fields that are numeric ids (selects) and must be sent as numbers, or null when empty. */
const ID_FIELDS = new Set(['echoId', 'schoolId', 'tierId', 'effectId']);

/** Optional descriptions: when empty they are sent as null (the server accepts nulls). */
const OPTIONAL_TEXT_FIELDS = new Set(['descriptionIt', 'descriptionEn']);

/** Error returned by the backend (or by the network, with status 0). */
export class ApiError extends Error {
  /**
   * @param {number} status HTTP status code (0 = server unreachable).
   * @param {string} message Server message, if any.
   * @param {Object<string,string>} [fields] Per-field errors ({fieldName: message}); server keys
   *   until they go through {@link translated}, then form field names.
   */
  constructor(status, message, fields = {}) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

/** @returns {string|null} Saved session token. */
export function getToken() {
  return sessionStorage.getItem(TOKEN_KEY);
}

/**
 * Closes the session (also on the server, without waiting for the response) and goes back to the login.
 * @param {boolean} [expired] true if the server rejected the token (it lasts 15 minutes).
 */
export function signOut(expired = false) {
  const token = getToken();
  if (token) {
    fetch(API_BASE_URL + ENDPOINTS.logout, {
      method: 'POST', headers: { Authorization: `Bearer ${token}` }, credentials: 'include', keepalive: true,
    }).catch(() => {});
  }
  sessionStorage.removeItem(TOKEN_KEY);
  if (expired) sessionStorage.setItem(EXPIRED_KEY, '1');
  window.location.href = 'index.html';
}

/** @returns {boolean} true (only once) when the login is reached because the session expired. */
export function consumeSessionExpired() {
  const expired = sessionStorage.getItem(EXPIRED_KEY) === '1';
  sessionStorage.removeItem(EXPIRED_KEY);
  return expired;
}

/** To be called at the start of every protected page: without a token it redirects to the login. */
export function requireAccess() {
  if (!getToken()) window.location.href = 'index.html';
}

/**
 * Renews the access token (it lasts 15 minutes) with the refresh cookie set by the server at login.
 * The refresh is CSRF-protected: the token is requested from /auth/csrf first and sent back in the header.
 * This way the password is never kept in the browser.
 * @returns {Promise<boolean>} true if the renewal succeeded.
 */
async function renewSession() {
  refreshInProgress ??= (async () => {
    try {
      const csrf = await request(ENDPOINTS.csrf, { auth: false, cookie: true });
      const data = await request(ENDPOINTS.refresh, {
        method: 'POST', auth: false, cookie: true,
        headers: { [csrf?.headerName ?? 'X-XSRF-TOKEN']: csrf?.token ?? '' },
      });
      if (!data?.[LOGIN.token]) return false;
      sessionStorage.setItem(TOKEN_KEY, data[LOGIN.token]);
      return true;
    } catch {
      return false;
    } finally {
      refreshInProgress = null;
    }
  })();
  return refreshInProgress;
}

/**
 * Generic backend call.
 * @param {string} path Endpoint path.
 * @param {{method?: string, body?: object|FormData, auth?: boolean, cookie?: boolean, headers?: object}} [options]
 *   `auth`: sends the Bearer token. `cookie`: sends/receives cookies (login, csrf, refresh). A FormData is sent as multipart.
 * @param {boolean} [isRetry] true if this is already the second attempt after a session renewal.
 * @returns {Promise<any>} Content of `data` in the ResponseApi envelope (null if empty).
 * @throws {ApiError}
 */
async function request(path, { method = 'GET', body, auth = true, cookie = false, headers: extra = {} } = {}, isRetry = false) {
  const multipart = body instanceof FormData;
  const headers = { ...(multipart || !body ? {} : { 'Content-Type': 'application/json' }), ...extra };
  if (auth && getToken()) headers.Authorization = `Bearer ${getToken()}`;
  let response;
  try {
    response = await fetch(API_BASE_URL + path, {
      method, headers, body: multipart ? body : (body ? JSON.stringify(body) : undefined),
      credentials: cookie ? 'include' : 'omit',
    });
  } catch {
    throw new ApiError(0, '');
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401 && auth) {
      if (!isRetry && await renewSession()) {
        return request(path, { method, body, auth, cookie, headers: extra }, true);
      }
      signOut(true);
    }
    throw new ApiError(response.status, data?.message ?? data?.error ?? '', data?.errors ?? {});
  }
  return data?.data ?? null;
}

/**
 * Turns the form values into the backend JSON, using the map from config.js.
 * @param {Object<string,string>} map Form name to backend name.
 * @param {object} values Values read from the form.
 * @returns {object}
 */
function buildPayload(map, values) {
  const payload = {};
  for (const [formName, backendName] of Object.entries(map)) {
    const value = values[formName];
    if (ID_FIELDS.has(formName)) payload[backendName] = value === '' || value === null ? null : Number(value);
    else payload[backendName] = OPTIONAL_TEXT_FIELDS.has(formName) && value === '' ? null : value;
  }
  return payload;
}

/**
 * Runs a write call and, if it fails, translates the per-field errors
 * from the server names to the form names, so they show under the right field.
 * @param {Object<string,string>} map Form name to backend name.
 * @param {Promise<any>} call
 * @returns {Promise<any>}
 * @throws {ApiError} With `fields` already in form names.
 */
async function translated(map, call) {
  try {
    return await call;
  } catch (e) {
    if (e instanceof ApiError && Object.keys(e.fields).length) {
      const reverse = Object.fromEntries(Object.entries(map).map(([formName, backendName]) => [backendName, formName]));
      e.fields = Object.fromEntries(Object.entries(e.fields).map(([key, message]) => [reverse[key] ?? key, message]));
    }
    throw e;
  }
}

/**
 * Admin login: saves the token in the session and checks that the user is an administrator.
 * The server also sets the refresh cookie (that is why the call uses `cookie: true`).
 * @param {string} email Admin email.
 * @param {string} password
 * @throws {ApiError} 401 wrong credentials; 403 user without the admin role; 500 missing token in the response.
 */
export async function login(email, password) {
  const data = await request(ENDPOINTS.login, {
    method: 'POST', auth: false, cookie: true, body: { [LOGIN.user]: email, [LOGIN.password]: password },
  });
  const token = data?.[LOGIN.token];
  if (!token) throw new ApiError(500, 'Accesso non riuscito: il server non ha restituito il token di sessione.');
  sessionStorage.setItem(TOKEN_KEY, token);
  try {
    const me = await request(ENDPOINTS.me);
    if (me?.role !== ADMIN_ROLE) throw new ApiError(403, 'Questo utente non è un amministratore.');
  } catch (e) {
    sessionStorage.removeItem(TOKEN_KEY);
    throw e;
  }
}

/**
 * Reads a backend list.
 * @param {'factions'|'schools'|'tiers'|'effects'|'packs'} name
 * @returns {Promise<Array>}
 */
export async function getList(name) {
  return (await request(ENDPOINTS[name])) ?? [];
}

/** @param {object} values Card form values. */
export function createCard(values) {
  return translated(FIELDS.card, request(ENDPOINTS.cards, { method: 'POST', body: buildPayload(FIELDS.card, values) }));
}

/**
 * Uploads (or replaces) the artwork of an already created card.
 * @param {number} id Card id (from the creation response).
 * @param {File} file WebP image.
 * @returns {Promise<any>} The updated card.
 */
export function uploadCardImage(id, file) {
  const body = new FormData();
  body.append('file', file);
  return request(ENDPOINTS.cardImage(id), { method: 'PUT', body });
}

/** @param {object} values Package form values. */
export function createPackage(values) {
  return translated(FIELDS.package, request(ENDPOINTS.createPackage, { method: 'POST', body: buildPayload(FIELDS.package, values) }));
}

/**
 * Creates a new version of the package rules.
 * @param {string|number} id Id of the package to update (goes in the body as packageId).
 * @param {object} values Form values (without name and description).
 */
export function updatePackage(id, values) {
  const body = { packageId: Number(id), ...buildPayload(FIELDS.updatePackage, values) };
  return translated({ ...FIELDS.updatePackage, packageId: 'packageId' },
    request(ENDPOINTS.updatePackage, { method: UPDATE_PACKAGE_METHOD, body }));
}

/**
 * Human-readable message for a backend error.
 * @param {unknown} error
 * @returns {string}
 */
export function errorMessage(error) {
  if (!(error instanceof ApiError)) return 'Si è verificato un errore imprevisto.';
  if (error.status === 0) return 'Server non raggiungibile. Controlla che il backend sia avviato e che CORS ammetta questa origine e il metodo usato (GET, POST, PUT).';
  if (error.status === 409) return error.message || 'Le regole del pacchetto non sono valide.';
  if (error.status === 404) return error.message || 'Elemento non trovato (Eco, Scuola, Tier, Effetto o pacchetto).';
  if (error.status === 403) return 'Non hai i permessi di amministratore.';
  if (error.status === 400) return error.message || 'Dati non validi.';
  if (error.status === 401) return 'Sessione scaduta: accedi di nuovo.';
  return error.message || `Errore del server (${error.status}).`;
}
