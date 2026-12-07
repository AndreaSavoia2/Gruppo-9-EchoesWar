// fit-text.js: riduce i testi lunghi della carta finché entrano nel loro riquadro.
// Le dimensioni sono in "punti" della carta (750 x 1050): 16 punti = 1em, quindi la
// grandezza si scrive in em e cresce o cala insieme alla carta.
// Regole delle specifiche: si scende di 1 punto alla volta e MAI sotto il minimo
// (27 punti per il nome, 22 per gli altri testi). Se al minimo non entra ancora, il testo
// va accorciato nel catalogo: lo segnaliamo in console (il testo intero resta comunque
// nell'etichetta accessibile della carta).
//
// Prestazioni: per sapere se un testo entra bisogna misurarlo, e ogni misura fatta dopo aver
// cambiato una grandezza obbliga il browser a ricalcolare il layout ("forced reflow").
// Per questo le carte non si adattano una alla volta ma TUTTE INSIEME, a turni:
// in ogni turno prima si leggono le misure di tutti i testi, poi si scrivono tutte le nuove
// grandezze. Così i ricalcoli sono pochi (uno per turno) invece di uno per ogni punto provato
// di ogni testo di ogni carta.
// Il CSS da solo non basta: clamp() adatta il testo alla larghezza dello schermo, non alla
// lunghezza della frase; line-clamp invece è già usato per il taglio con "…" (_cards.scss).

// Minimi (in punti)
const NAME_MIN = 27;
const TEXT_MIN = 22;

// Dimensioni di partenza (in punti): le stesse di _cards.scss
const NAME_START = 40;
const BAND_START = 26;
const EFFECT_START = 25;
const DESCRIPTION_START = 29;

// Attesa dopo l'ultimo cambio di larghezza prima di rifare le carte (ms). Durante il resize i
// testi restano proporzionati comunque, perché tutta la carta è in em: basta rifarle alla fine
const RESIZE_DELAY = 150;

// Margine dell'IntersectionObserver: le carte si adattano quando sono a meno di una schermata
// dalla parte visibile, così sono pronte prima di entrare in vista
const NEAR_MARGIN = '100% 0px';

// Font dei testi che si adattano (le misure dipendono da questi): nome (Cormorant Garamond 700),
// fasce ed effetto (EB Garamond normale, file variabile) e descrizione (EB Garamond corsivo 500).
// I numeri in Playfair Display non si adattano, quindi non servono
const CARD_FONTS = ['700 1em "Cormorant Garamond"', '400 1em "EB Garamond"', 'italic 500 1em "EB Garamond"'];
const CARD_FONT_FAMILIES = ['Cormorant Garamond', 'EB Garamond'];

// Larghezza di ogni carta all'ultimo adattamento (assente = da rifare): una carta che torna
// visibile con la stessa larghezza (es. cambio di pagina avanti e indietro) non si rifà
const fittedWidths = new WeakMap();

/**
 * Imposta la grandezza di un testo, in punti della carta.
 * @param {HTMLElement} element - l'elemento con il testo
 * @param {number} size - la grandezza in punti
 */
function setSize(element, size) {
  element.style.fontSize = size / 16 + 'em';
}

/**
 * Segnala in console (una volta sola per elemento) che un testo non entra neanche al minimo.
 * @param {HTMLElement} cardElement - la carta
 * @param {HTMLElement} element - l'elemento con il testo troppo lungo
 */
function warnTooLong(cardElement, element) {
  if (element.dataset.tooLong) {
    return;
  }
  element.dataset.tooLong = 'true';
  console.warn(
    'Testo troppo lungo per la carta "' + cardElement.querySelector('.card__name').textContent +
    '": va accorciato nel catalogo: sulla carta è tagliato con "…" (' + element.className + ').'
  );
}

/**
 * Un testo da adattare.
 * @typedef {Object} TextJob
 * @property {HTMLElement} card - la carta
 * @property {HTMLElement} element - l'elemento a cui si cambia la grandezza
 * @property {number} size - grandezza attuale, in punti
 * @property {number} min - grandezza minima, in punti
 * @property {boolean} oneLine - vero per nome e fasce (una riga sola), falso per la pergamena
 * @property {HTMLElement} [inner] - solo pergamena: il contenitore del testo
 * @property {boolean} [fits] - alla fine: vero se il testo entra
 */

/**
 * Vero se il testo esce dal suo riquadro (è una LETTURA del layout).
 * Nome e fasce: il testo è più largo del riquadro. Pergamena: il testo è più alto del riquadro.
 * @param {TextJob} job - il testo
 * @returns {boolean}
 */
function overflows(job) {
  if (job.oneLine) {
    return job.element.scrollWidth > job.element.clientWidth + 1;
  }
  return job.inner.offsetHeight > job.element.clientHeight + 1;
}

/**
 * Prepara i testi di una carta, alla grandezza di partenza e senza taglio (solo SCRITTURE).
 * @param {HTMLElement} card - la carta
 * @returns {TextJob[]} nome, le due fasce e la pergamena
 */
function startJobs(card) {
  const jobs = [];

  // nome: una riga sola
  jobs.push({ card, element: card.querySelector('.card__name'), size: NAME_START, min: NAME_MIN, oneLine: true });

  // "Scuola: ..." ed "Eco: ...": una riga sola
  for (const band of card.querySelectorAll('.card__school, .card__echo')) {
    jobs.push({ card, element: band, size: BAND_START, min: TEXT_MIN, oneLine: true });
  }

  // pergamena: il testo (dentro .card__body-inner) non deve essere più alto del riquadro
  const body = card.querySelector('.card__body');
  const bodyStart = body.classList.contains('card__body--effect') ? EFFECT_START : DESCRIPTION_START;
  // si riparte senza taglio: si misura il testo intero
  body.classList.remove('card__body--clamped');
  jobs.push({ card, element: body, inner: body.querySelector('.card__body-inner'), size: bodyStart, min: TEXT_MIN, oneLine: false });

  for (const job of jobs) {
    setSize(job.element, job.size);
  }
  return jobs;
}

/**
 * Adatta i testi di più carte insieme, a turni (vedi il commento in cima al file).
 * Il risultato è lo stesso di quando si scendeva di 1 punto alla volta, carta per carta:
 * ogni testo prende la grandezza più alta che entra, senza scendere sotto il minimo.
 * @param {HTMLElement[]} cards - le carte (.card) da adattare
 */
function fitCards(cards) {
  // lettura: solo le carte con una larghezza (quelle nascoste hanno 0 e si fanno quando compaiono).
  // La larghezza si ricorda: se la carta torna visibile con la stessa misura non va rifatta
  const visible = [];
  for (const card of cards) {
    const width = card.clientWidth;
    if (width) {
      visible.push(card);
      fittedWidths.set(card, width);
    }
  }
  if (visible.length === 0) {
    return;
  }

  // scrittura: tutti i testi alla grandezza di partenza
  const jobs = visible.flatMap(startJobs);

  // Turni: lettura di tutti i testi ancora da sistemare, poi scrittura delle nuove grandezze.
  // Al primo turno, per nome e fasce (una riga) si salta subito vicino alla grandezza giusta:
  // la larghezza del testo è proporzionale alla grandezza, quindi una misura basta a stimarla.
  // Si riparte 2 punti sopra la stima e si scende di 1, così il risultato è esatto anche se
  // la stima sbaglia di poco per gli arrotondamenti.
  let pending = jobs;
  let firstRound = true;
  while (pending.length > 0) {
    const next = [];
    for (const job of pending) {
      if (!overflows(job)) {
        job.fits = true;
      } else if (job.size <= job.min) {
        job.fits = false;
      } else {
        if (firstRound && job.oneLine) {
          const estimate = Math.floor(job.size * (job.element.clientWidth + 1) / job.element.scrollWidth);
          job.size = Math.max(job.min, Math.min(job.size - 1, estimate + 2));
        } else {
          job.size--;
        }
        next.push(job);
      }
    }
    for (const job of next) {
      setSize(job.element, job.size);
    }
    pending = next;
    firstRound = false;
  }

  // pergamene che non entrano neanche al minimo: taglio con "…" (lettura di tutte, poi scrittura)
  const tooLongBodies = jobs.filter((job) => !job.oneLine && !job.fits);
  const lines = tooLongBodies.map((job) => countLines(job.element, job.inner));
  tooLongBodies.forEach((job, index) => {
    job.inner.lastElementChild.style.setProperty('--lines', lines[index]);
    job.element.classList.add('card__body--clamped');
  });

  // segnalazioni in console (non toccano il layout)
  for (const job of jobs) {
    if (job.fits) {
      delete job.element.dataset.tooLong;
    } else {
      warnTooLong(job.card, job.element);
    }
  }
}

/**
 * Quante righe del testo entrano nella pergamena (solo LETTURE): servono al taglio con "…"
 * (line-clamp nel CSS) quando il testo non entra neanche alla grandezza minima.
 * Il testo intero resta nell'etichetta accessibile della carta.
 * @param {HTMLElement} body - la zona della pergamena
 * @param {HTMLElement} inner - il contenitore del testo dentro la pergamena
 * @returns {number} il numero di righe (almeno 1)
 */
function countLines(body, inner) {
  // l'ultimo elemento è il testo (dell'effetto o la descrizione); sopra può esserci il nome dell'effetto
  const text = inner.lastElementChild;
  const used = text.getBoundingClientRect().top - inner.getBoundingClientRect().top;
  const lineHeight = parseFloat(getComputedStyle(text).lineHeight);
  return Math.max(1, Math.floor((body.clientHeight - used) / lineHeight));
}

/**
 * Adatta subito i testi di UNA carta (usata dal dettaglio, dove la carta è una sola).
 * Se la carta è nascosta (larghezza 0) non fa niente.
 * @param {HTMLElement} cardElement - l'elemento .card
 */
export function fitCardTexts(cardElement) {
  fitCards([cardElement]);
}

// ---------------------------------------------------------------
// Carte della griglia: quando adattarle
// ---------------------------------------------------------------

// Le carte osservate e quelle vicine alla parte visibile (le segnala l'IntersectionObserver)
const watchedCards = new Set();
const nearCards = new Set();
let resizeObserver = null;
let intersectionObserver = null;
let frameRequested = false;
let resizeTimer = null;

/**
 * Vero se la carta va adattata: ha una larghezza ed è diversa da quella dell'ultimo adattamento.
 * @param {HTMLElement} card - la carta
 * @returns {boolean}
 */
function needsFit(card) {
  const width = card.clientWidth;
  return width > 0 && fittedWidths.get(card) !== width;
}

/** Adatta, tutte insieme, le carte vicine alla vista che ne hanno bisogno. */
function fitNearCards() {
  frameRequested = false;
  fitCards([...nearCards].filter(needsFit));
}

/**
 * Chiede di adattare le carte vicine alla vista al prossimo frame (requestAnimationFrame):
 * più richieste nello stesso momento diventano un passaggio solo, subito prima del disegno.
 */
function requestFit() {
  if (!frameRequested) {
    frameRequested = true;
    requestAnimationFrame(fitNearCards);
  }
}

/**
 * Scarica i font delle carte. cards.js la chiama insieme al download del catalogo, così le due
 * attese vanno in parallelo e le carte si adattano UNA volta sola, già con i font giusti (invece
 * di adattarsi col font di riserva e poi di nuovo quando arriva quello vero).
 * Se un font non arriva non blocca niente: le carte usano il font di riserva.
 * @returns {Promise<void>}
 */
export function loadCardFonts() {
  return Promise.all(CARD_FONTS.map((font) => document.fonts.load(font))).then(() => {}, () => {});
}

/**
 * È finito il caricamento di qualche font. Se tra questi c'è un font delle carte, le misure
 * fatte prima non valgono più e le carte si rifanno (quelle vicine subito, le altre quando
 * ci si avvicinano). Gli altri font della pagina (Inter, Cinzel) non toccano le carte.
 * @param {FontFaceSetLoadEvent} event - l'evento loadingdone, con i font appena caricati
 */
function onFontsChange(event) {
  const cardFontLoaded = event.fontfaces.some((face) => CARD_FONT_FAMILIES.includes(face.family.replaceAll('"', '')));
  if (!cardFontLoaded) {
    return;
  }
  for (const card of watchedCards) {
    fittedWidths.delete(card);
  }
  requestFit();
}

/**
 * Vero se la carta è vicina alla parte visibile (entro una schermata sopra o sotto).
 * Serve nel ResizeObserver, che può arrivare prima dell'IntersectionObserver.
 * @param {HTMLElement} card - la carta
 * @returns {boolean}
 */
function isNearViewport(card) {
  const box = card.getBoundingClientRect();
  return box.bottom > -window.innerHeight && box.top < 2 * window.innerHeight;
}

/**
 * Prepara, una volta sola, gli ascolti condivisi da tutte le carte:
 * - IntersectionObserver: segna quali carte sono vicine alla vista; solo quelle si adattano,
 *   le altre quando ci si avvicinano scorrendo;
 * - ResizeObserver: una carta che compare (cambio di pagina, filtri: da 0 a una larghezza) si
 *   adatta SUBITO, perché il ResizeObserver arriva prima che la pagina venga disegnata e così non
 *   si vede mai il testo non adattato; se invece cambia larghezza (finestra ridimensionata) si
 *   aspetta che il resize finisca (debounce);
 * - font: di norma sono già arrivati (loadCardFonts); se un font delle carte arriva dopo
 *   l'adattamento, le misure fatte prima non valgono più e le carte si rifanno, una volta.
 */
function startWatching() {
  intersectionObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        nearCards.add(entry.target);
      } else {
        nearCards.delete(entry.target);
      }
    }
    requestFit();
  }, { rootMargin: NEAR_MARGIN });

  resizeObserver = new ResizeObserver((entries) => {
    const shown = [];
    let resized = false;
    for (const entry of entries) {
      const card = entry.target;
      if (!needsFit(card)) {
        continue;
      }
      if (!fittedWidths.has(card) && isNearViewport(card)) {
        shown.push(card);
      } else {
        resized = true;
      }
    }
    fitCards(shown);
    if (resized) {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(requestFit, RESIZE_DELAY);
    }
  });

  document.fonts.addEventListener('loadingdone', onFontsChange);
}

/**
 * Tiene adattati i testi della carta: quando compare vicino alla vista, quando cambia larghezza
 * e quando cambiano i font (vedi startWatching). La carta può essere ancora fuori dalla pagina
 * o nascosta: si adatta da sola quando diventa visibile.
 * @param {HTMLElement} cardElement - l'elemento .card
 */
export function watchCardTexts(cardElement) {
  if (!resizeObserver) {
    startWatching();
  }
  watchedCards.add(cardElement);
  intersectionObserver.observe(cardElement);
  resizeObserver.observe(cardElement);
}
