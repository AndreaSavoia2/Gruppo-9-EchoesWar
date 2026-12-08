// Shrinks long card texts until they fit. CSS alone can't: clamp() follows width, not text length.
// Sizes are in card "points" (750 x 1050, 16 points = 1em), so they scale with the card.
// Cards are fitted in batches, all reads then all writes, to limit forced reflows.

// Minimum sizes from the card specs; longer texts must be shortened in the catalog.
const NAME_MIN = 27;
const TEXT_MIN = 22;

// Starting sizes: must match _cards.scss.
const NAME_START = 40;
const BAND_START = 26;
const EFFECT_START = 25;
const DESCRIPTION_START = 29;

// Debounce in ms: during a resize texts stay proportional anyway, since the card is sized in em.
const RESIZE_DELAY = 150;

// Fit cards within one screen of the viewport, so they are ready before scrolling into view.
const NEAR_MARGIN = '100% 0px';

// Only the fonts of fitted texts: the numbers (Playfair Display) never change size.
const CARD_FONTS = ['700 1em "Cormorant Garamond"', '400 1em "EB Garamond"', 'italic 500 1em "EB Garamond"'];
const CARD_FONT_FAMILIES = ['Cormorant Garamond', 'EB Garamond'];

// Card width at the last fit (missing = to be fitted), to skip cards that haven't changed.
const fittedWidths = new WeakMap();

/**
 * Sets a text size in card points.
 * @param {HTMLElement} element
 * @param {number} size - size in points
 */
function setSize(element, size) {
  element.style.fontSize = size / 16 + 'em';
}

/**
 * Warns in the console, once per element, that a text doesn't fit even at its minimum size.
 * @param {HTMLElement} cardElement
 * @param {HTMLElement} element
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
 * A text to fit.
 * @typedef {Object} TextJob
 * @property {HTMLElement} card
 * @property {HTMLElement} element - element whose size changes
 * @property {number} size - current size in points
 * @property {number} min - minimum size in points
 * @property {boolean} oneLine - true for the name and the school/Echo bands, false for the body
 * @property {HTMLElement} [inner] - body only: text wrapper
 * @property {boolean} [fits]
 */

/**
 * Checks whether a text overflows its box: in width for one-line texts, in height for the body.
 * Reads the layout.
 * @param {TextJob} job
 * @returns {boolean}
 */
function overflows(job) {
  if (job.oneLine) {
    return job.element.scrollWidth > job.element.clientWidth + 1;
  }
  return job.inner.offsetHeight > job.element.clientHeight + 1;
}

/**
 * Resets a card's texts to their starting size, without clamping. Only writes the layout.
 * @param {HTMLElement} card
 * @returns {TextJob[]} name, school and Echo bands, body
 */
function startJobs(card) {
  const jobs = [];

  jobs.push({ card, element: card.querySelector('.card__name'), size: NAME_START, min: NAME_MIN, oneLine: true });

  for (const band of card.querySelectorAll('.card__school, .card__echo')) {
    jobs.push({ card, element: band, size: BAND_START, min: TEXT_MIN, oneLine: true });
  }

  const body = card.querySelector('.card__body');
  const bodyStart = body.classList.contains('card__body--effect') ? EFFECT_START : DESCRIPTION_START;
  // Measure the full text, not a previously clamped one.
  body.classList.remove('card__body--clamped');
  jobs.push({ card, element: body, inner: body.querySelector('.card__body-inner'), size: bodyStart, min: TEXT_MIN, oneLine: false });

  for (const job of jobs) {
    setSize(job.element, job.size);
  }
  return jobs;
}

/**
 * Gives each text the largest size that fits, never below its minimum. Hidden cards are skipped.
 * Body texts that still don't fit are clamped.
 * @param {HTMLElement[]} cards - .card elements
 */
function fitCards(cards) {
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

  const jobs = visible.flatMap(startJobs);

  // Each round reads every pending text, then writes the new sizes. One-line text width is
  // proportional to its size, so the first round jumps to 2 points above the estimate
  // (rounding margin) and then steps down by 1.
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

  const tooLongBodies = jobs.filter((job) => !job.oneLine && !job.fits);
  const lines = tooLongBodies.map((job) => countLines(job.element, job.inner));
  tooLongBodies.forEach((job, index) => {
    job.inner.lastElementChild.style.setProperty('--lines', lines[index]);
    job.element.classList.add('card__body--clamped');
  });

  for (const job of jobs) {
    if (job.fits) {
      delete job.element.dataset.tooLong;
    } else {
      warnTooLong(job.card, job.element);
    }
  }
}

/**
 * Counts the text lines that fit in the body, for the CSS line-clamp. Only reads the layout.
 * @param {HTMLElement} body
 * @param {HTMLElement} inner
 * @returns {number} number of lines, at least 1
 */
function countLines(body, inner) {
  // The last child is the text; the effect name may sit above it.
  const text = inner.lastElementChild;
  const used = text.getBoundingClientRect().top - inner.getBoundingClientRect().top;
  const lineHeight = parseFloat(getComputedStyle(text).lineHeight);
  return Math.max(1, Math.floor((body.clientHeight - used) / lineHeight));
}

/**
 * Fits one card's texts immediately (detail view). Does nothing if the card is hidden.
 * @param {HTMLElement} cardElement - .card element
 */
export function fitCardTexts(cardElement) {
  fitCards([cardElement]);
}

// ---------------------------------------------------------------
// When to fit the grid cards
// ---------------------------------------------------------------

const watchedCards = new Set();
const nearCards = new Set();
let resizeObserver = null;
let intersectionObserver = null;
let frameRequested = false;
let resizeTimer = null;

/**
 * Checks whether a card is visible and its width changed since the last fit.
 * @param {HTMLElement} card
 * @returns {boolean}
 */
function needsFit(card) {
  const width = card.clientWidth;
  return width > 0 && fittedWidths.get(card) !== width;
}

/** Fits, in one batch, the cards near the viewport that need it. */
function fitNearCards() {
  frameRequested = false;
  fitCards([...nearCards].filter(needsFit));
}

/**
 * Schedules fitNearCards() on the next frame, merging simultaneous requests.
 */
function requestFit() {
  if (!frameRequested) {
    frameRequested = true;
    requestAnimationFrame(fitNearCards);
  }
}

/**
 * Preloads the card fonts so cards are fitted once, not again after a font swap.
 * Never rejects: if a font fails, cards use the fallback.
 * @returns {Promise<void>}
 */
export function loadCardFonts() {
  return Promise.all(CARD_FONTS.map((font) => document.fonts.load(font))).then(() => {}, () => {});
}

/**
 * Refits the watched cards when a card font loads late, since earlier measurements are stale.
 * @param {FontFaceSetLoadEvent} event - "loadingdone" event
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
 * Checks whether a card is within one screen of the viewport.
 * Needed because the ResizeObserver can fire before the IntersectionObserver.
 * @param {HTMLElement} card
 * @returns {boolean}
 */
function isNearViewport(card) {
  const box = card.getBoundingClientRect();
  return box.bottom > -window.innerHeight && box.top < 2 * window.innerHeight;
}

/**
 * Creates the observers and the font listener shared by all cards.
 * A near card never fitted before is fitted at once (the ResizeObserver runs before paint,
 * so unfitted text is never shown); width changes are debounced.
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
 * Keeps a card's texts fitted when it appears near the viewport, resizes or fonts load.
 * The card may still be detached or hidden.
 * @param {HTMLElement} cardElement - .card element
 */
export function watchCardTexts(cardElement) {
  if (!resizeObserver) {
    startWatching();
  }
  watchedCards.add(cardElement);
  intersectionObserver.observe(cardElement);
  resizeObserver.observe(cardElement);
}
