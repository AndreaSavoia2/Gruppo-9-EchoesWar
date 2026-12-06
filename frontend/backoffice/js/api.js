/**
 * @file Client HTTP verso il backend e gestione della sessione admin.
 */
import { API_BASE_URL, ENDPOINTS, LOGIN, CAMPI, METODO_AGGIORNA, RUOLO_ADMIN } from './config.js';

const CHIAVE_TOKEN = 'backoffice_token';
const CHIAVE_SCADUTA = 'backoffice_sessione_scaduta';
let rinnovoInCorso = null;

/** Campi del form che sono id numerici (select) e vanno inviati come numeri. */
const INTERI = new Set(['ecoId', 'scuolaId', 'tierId', 'effettoId']);

/** Descrizioni facoltative: se vuote si inviano come null (il server le accetta nulle). */
const FACOLTATIVI = new Set(['descrizioneIt', 'descrizioneEn']);

/** Errore restituito dal backend (o dalla rete, con status 0). */
export class ApiError extends Error {
  /**
   * @param {number} status Codice HTTP (0 = server non raggiungibile).
   * @param {string} messaggio Messaggio del server, se presente.
   * @param {Object<string,string>} [campi] Errori per campo ({nomeCampo: messaggio}); chiavi del server
   *   finché non passano da {@link tradotto}, poi nomi del form.
   */
  constructor(status, messaggio, campi = {}) {
    super(messaggio);
    this.status = status;
    this.campi = campi;
  }
}

/** @returns {string|null} Token di sessione salvato. */
export function getToken() {
  return sessionStorage.getItem(CHIAVE_TOKEN);
}

/**
 * Chiude la sessione (anche sul server, senza aspettare la risposta) e torna al login.
 * @param {boolean} [scaduta] true se il server ha rifiutato il token (il token dura 15 minuti).
 */
export function esci(scaduta = false) {
  const token = getToken();
  if (token) {
    // Revoca il refresh token sul server. keepalive: la richiesta parte anche se la pagina cambia.
    fetch(API_BASE_URL + ENDPOINTS.logout, {
      method: 'POST', headers: { Authorization: `Bearer ${token}` }, credentials: 'include', keepalive: true,
    }).catch(() => {});
  }
  sessionStorage.removeItem(CHIAVE_TOKEN);
  if (scaduta) sessionStorage.setItem(CHIAVE_SCADUTA, '1');
  window.location.href = 'index.html';
}

/** @returns {boolean} true (una sola volta) se si arriva al login perché la sessione è scaduta. */
export function sessioneScaduta() {
  const scaduta = sessionStorage.getItem(CHIAVE_SCADUTA) === '1';
  sessionStorage.removeItem(CHIAVE_SCADUTA);
  return scaduta;
}

/** Da chiamare all'avvio di ogni pagina protetta: senza token rimanda al login. */
export function richiediAccesso() {
  if (!getToken()) window.location.href = 'index.html';
}

/**
 * Rinnova l'access token (dura 15 minuti) con il cookie di refresh che il server ha impostato al login.
 * Il refresh è protetto da CSRF: si chiede prima il token a /auth/csrf e lo si rimanda nell'header.
 * Così la password non viene mai conservata nel browser.
 * @returns {Promise<boolean>} true se il rinnovo è riuscito.
 */
async function rinnovaSessione() {
  rinnovoInCorso ??= (async () => {
    try {
      const csrf = await richiesta(ENDPOINTS.csrf, { auth: false, cookie: true });
      const dati = await richiesta(ENDPOINTS.refresh, {
        metodo: 'POST', auth: false, cookie: true,
        headers: { [csrf?.headerName ?? 'X-XSRF-TOKEN']: csrf?.token ?? '' },
      });
      if (!dati?.[LOGIN.token]) return false;
      sessionStorage.setItem(CHIAVE_TOKEN, dati[LOGIN.token]);
      return true;
    } catch {
      return false;
    } finally {
      rinnovoInCorso = null;
    }
  })();
  return rinnovoInCorso;
}

/**
 * Chiamata generica al backend.
 * @param {string} percorso Percorso dell'endpoint.
 * @param {{metodo?: string, corpo?: object|FormData, auth?: boolean, cookie?: boolean, headers?: object}} [opzioni]
 *   `auth`: manda il Bearer token. `cookie`: invia/riceve i cookie (login, csrf, refresh). Un FormData viene inviato come multipart.
 * @param {boolean} [tentativoRinnovo] true se è già il secondo tentativo dopo un rinnovo di sessione.
 * @returns {Promise<any>} Contenuto di `data` nella busta ResponseApi (null se vuoto).
 * @throws {ApiError}
 */
async function richiesta(percorso, { metodo = 'GET', corpo, auth = true, cookie = false, headers: extra = {} } = {}, tentativoRinnovo = false) {
  const multipart = corpo instanceof FormData; // il browser imposta da solo Content-Type con il boundary
  const headers = { ...(multipart || !corpo ? {} : { 'Content-Type': 'application/json' }), ...extra };
  if (auth && getToken()) headers.Authorization = `Bearer ${getToken()}`;
  let risposta;
  try {
    risposta = await fetch(API_BASE_URL + percorso, {
      method: metodo, headers, body: multipart ? corpo : (corpo ? JSON.stringify(corpo) : undefined),
      credentials: cookie ? 'include' : 'omit',
    });
  } catch {
    throw new ApiError(0, '');
  }
  const dati = await risposta.json().catch(() => null);
  if (!risposta.ok) {
    if (risposta.status === 401 && auth) {
      if (!tentativoRinnovo && await rinnovaSessione()) {
        return richiesta(percorso, { metodo, corpo, auth, cookie, headers: extra }, true);
      }
      esci(true);
    }
    // Errori del server: { message, error, errors: {campo: messaggio} } (busta ResponseApi)
    throw new ApiError(risposta.status, dati?.message ?? dati?.error ?? '', dati?.errors ?? {});
  }
  return dati?.data ?? null;
}

/**
 * Trasforma i valori del form nel JSON per il backend, usando la mappa di config.js.
 * @param {Object<string,string>} mappa Nome form → nome backend.
 * @param {object} valori Valori letti dal form.
 * @returns {object}
 */
function costruisciPayload(mappa, valori) {
  const payload = {};
  for (const [interno, esterno] of Object.entries(mappa)) {
    const v = valori[interno];
    // Gli id delle select arrivano come stringa: il server si aspetta numeri.
    if (INTERI.has(interno)) payload[esterno] = v !== '' && v !== null ? Number(v) : v;
    else payload[esterno] = FACOLTATIVI.has(interno) && v === '' ? null : v;
  }
  return payload;
}

/**
 * Esegue una chiamata di scrittura e, se fallisce, traduce gli errori per campo
 * dai nomi del server ai nomi del form, così si mostrano sotto il campo giusto.
 * @param {Object<string,string>} mappa Nome form → nome backend.
 * @param {Promise<any>} chiamata
 * @returns {Promise<any>}
 * @throws {ApiError} Con `campi` già nei nomi del form.
 */
async function tradotto(mappa, chiamata) {
  try {
    return await chiamata;
  } catch (e) {
    if (e instanceof ApiError && Object.keys(e.campi).length) {
      const inversa = Object.fromEntries(Object.entries(mappa).map(([f, s]) => [s, f]));
      e.campi = Object.fromEntries(Object.entries(e.campi).map(([k, m]) => [inversa[k] ?? k, m]));
    }
    throw e;
  }
}

/**
 * Login admin: salva il token in sessione e verifica che l'utente sia amministratore.
 * Il server imposta anche il cookie di refresh (per questo la chiamata usa `cookie: true`).
 * @param {string} utente Email dell'admin.
 * @param {string} password
 * @throws {ApiError} 401 credenziali errate; 403 utente senza il ruolo admin.
 */
export async function login(utente, password) {
  const dati = await richiesta(ENDPOINTS.login, {
    metodo: 'POST', auth: false, cookie: true, corpo: { [LOGIN.utente]: utente, [LOGIN.password]: password },
  });
  sessionStorage.setItem(CHIAVE_TOKEN, dati?.[LOGIN.token] ?? '');
  try {
    const io = await richiesta(ENDPOINTS.me);
    if (io?.role !== RUOLO_ADMIN) throw new ApiError(403, 'Questo utente non è un amministratore.');
  } catch (e) {
    sessionStorage.removeItem(CHIAVE_TOKEN);
    throw e;
  }
}

/**
 * Legge una lista del backend.
 * @param {'eco'|'scuole'|'tier'|'effetti'|'pacchetti'} nome
 * @returns {Promise<Array>}
 */
export async function getLista(nome) {
  return (await richiesta(ENDPOINTS[nome])) ?? [];
}

/** @param {object} valori Valori del form carta. */
export function creaCarta(valori) {
  return tradotto(CAMPI.carta, richiesta(ENDPOINTS.carte, { metodo: 'POST', corpo: costruisciPayload(CAMPI.carta, valori) }));
}

/**
 * Carica (o sostituisce) l'illustrazione di una carta già creata.
 * @param {number} id Id della carta (dalla risposta di creazione).
 * @param {File} file Immagine WebP.
 * @returns {Promise<any>} La carta aggiornata.
 */
export function caricaImmagineCarta(id, file) {
  const corpo = new FormData();
  corpo.append('file', file);
  return richiesta(ENDPOINTS.immagineCarta(id), { metodo: 'PUT', corpo });
}

/** @param {object} valori Valori del form pacchetto. */
export function creaPacchetto(valori) {
  return tradotto(CAMPI.pacchetto, richiesta(ENDPOINTS.creaPacchetto, { metodo: 'POST', corpo: costruisciPayload(CAMPI.pacchetto, valori) }));
}

/**
 * Crea una nuova versione delle regole del pacchetto.
 * @param {string|number} id Id del pacchetto da modificare (va nel body come packageId).
 * @param {object} valori Valori del form (senza nome e descrizione).
 */
export function aggiornaPacchetto(id, valori) {
  const corpo = { packageId: Number(id), ...costruisciPayload(CAMPI.aggiornaPacchetto, valori) };
  return tradotto({ ...CAMPI.aggiornaPacchetto, pacchettoId: 'packageId' },
    richiesta(ENDPOINTS.aggiornaPacchetto, { metodo: METODO_AGGIORNA, corpo }));
}

/**
 * Messaggio comprensibile per un errore del backend.
 * @param {unknown} errore
 * @returns {string}
 */
export function messaggioErrore(errore) {
  if (!(errore instanceof ApiError)) return 'Si è verificato un errore imprevisto.';
  if (errore.status === 0) return 'Server non raggiungibile. Controlla che il backend sia avviato e che CORS ammetta questa origine e il metodo usato (GET, POST, PUT).';
  if (errore.status === 409) return errore.message || 'Le regole del pacchetto non sono valide.';
  if (errore.status === 404) return errore.message || 'Elemento non trovato (Eco, Scuola, Tier o pacchetto).';
  if (errore.status === 403) return 'Non hai i permessi di amministratore.';
  if (errore.status === 400) return errore.message || 'Dati non validi.';
  if (errore.status === 401) return 'Sessione scaduta: accedi di nuovo.';
  return errore.message || `Errore del server (${errore.status}).`;
}
