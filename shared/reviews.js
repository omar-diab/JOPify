// User reviews in the dashboard, loaded from the developer's portfolio site.
//
// How it works:
// 1. When the dashboard opens, we GET the public list of approved reviews.
//    It is a plain GET with no cookies (credentials: 'omit'), no referrer and no data:
//    no jobs, no ids, nothing about the user is sent.
// 2. Each review is shown in the user's language when the site has a translation,
//    with a "See original" button to read what the person really wrote.
// 3. "Add your opinion" opens the review form on the site, in a new tab.
// 4. Offline or on any error, the list stays hidden. The link still works.
// 5. Many reviews are shown a few at a time (REVIEWS_PER_PAGE), with ‹ › buttons,
//    so the section keeps the same size however many reviews there are.
// 6. Next to it, a "★ Star on GitHub" button with the repository's star count
//    (a plain GET to api.github.com, saved for 6 hours).
//
// Both servers send Access-Control-Allow-Origin: *, so no host permission is needed.
// All review text comes from the public: it is only put in the page with h() / textContent.
//
// Uses h() and parseHttpUrl() from core.js, and t(), tCount(), I18n from i18n.js.

'use strict';

// The portfolio site. For local testing, change it to 'http://localhost:3000'.
const REVIEWS_SITE = 'https://omardiab.vercel.app';

// The project's slug on the site.
const REVIEWS_PROJECT = 'job-application-tracker';

// The GitHub repository. Its star count is shown next to "Add your opinion".
const GITHUB_REPO = 'omar-diab/Job-Application-Tracker';
const GITHUB_REPO_URL = 'https://github.com/' + GITHUB_REPO;

// The star count is saved on this computer: { count, checkedAt }.
// GitHub allows 60 requests per hour without a login, so we ask at most every 6 hours.
const GITHUB_STARS_KEY = 'github.stars';
const GITHUB_STARS_MAX_AGE_MS = 6 * 60 * 60 * 1000;

// Languages the site (and its review form) is available in. Other languages use English.
const REVIEW_SITE_LANGUAGES = Object.freeze(['en', 'ar', 'tr']);

// How many review cards are shown at once. More reviews get ‹ › page buttons.
const REVIEWS_PER_PAGE = 3;

// Give up after this long, so a slow network never leaves the section waiting.
const REVIEWS_TIMEOUT_MS = 10 * 1000;

// Limits for what we show. Anything longer is cut, anything broken is skipped.
const REVIEW_MAX = Object.freeze({
  name: 80,
  role: 80,
  message: 3000,
  avatarDataUrl: 512 * 1024
});

// Arabic script (Arabic, Arabic Supplement, Extended-A, Presentation Forms A and B).
const ARABIC_SCRIPT = /[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]/;

// A raster image as a base64 data URL (no SVG).
const AVATAR_DATA_URL = /^data:image\/(png|jpe?g|webp|gif|avif);base64,[A-Za-z0-9+/=\s]+$/;

// ---------------------------------------------------------------------------
// Small helpers (no DOM, tested in tools/test-core.js)
// ---------------------------------------------------------------------------

// "ar" for "ar", "en" for "en_GB", "pt" for "pt_BR".
function baseLanguage(code) {
  return String(code || '').split(/[_-]/)[0].toLowerCase();
}

// The site language for an extension language: en, ar or tr. Anything else is en.
function reviewSiteLanguage(lang) {
  const base = baseLanguage(lang);
  return REVIEW_SITE_LANGUAGES.includes(base) ? base : 'en';
}

// The review form on the site, in the user's language when the site has it.
function reviewFormUrl(lang) {
  return REVIEWS_SITE + '/' + reviewSiteLanguage(lang) + '/projects/' + REVIEWS_PROJECT + '#reviews';
}

function reviewsApiUrl() {
  return REVIEWS_SITE + '/api/reviews/' + REVIEWS_PROJECT;
}

// Trims a text and cuts it to maxLength characters. Not a string → ''.
function cleanReviewText(value, maxLength) {
  if (typeof value !== 'string') {
    return '';
  }
  return Array.from(value.trim()).slice(0, maxLength).join('');
}

// The letters in the round avatar when there is no photo.
// First letters of the first and last name ("Ahmed Hassan" → "AH"),
// but only one letter for Arabic names, because two Arabic letters would join.
function reviewInitials(name) {
  const words = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return '?';
  }
  const first = Array.from(words[0])[0];
  if (ARABIC_SCRIPT.test(first) || words.length === 1) {
    return first.toLocaleUpperCase();
  }
  const last = Array.from(words[words.length - 1])[0];
  return (first + last).toLocaleUpperCase();
}

// Which text to show for a review in this language:
// the original when it was written in this language, else the translation into it,
// else the English translation, else the original.
// Returns { text, lang, translated }.
function pickReviewText(review, lang) {
  const base = baseLanguage(lang);
  const original = { text: review.message, lang: review.locale, translated: false };
  if (review.locale === base) {
    return original;
  }
  const translations = review.translations || {};
  const choices = [[base, translations[base]], ['en', translations.en]];
  for (const [code, text] of choices) {
    if (text && text !== review.message) {
      return { text: text, lang: code, translated: true };
    }
  }
  return original;
}

// The avatar as an image address we accept: a raster data: URL, an https:// URL,
// or a URL on REVIEWS_SITE (so http://localhost:3000 works while testing). Else null.
function reviewAvatarSrc(avatar) {
  if (typeof avatar !== 'string' || !avatar) {
    return null;
  }
  if (avatar.startsWith('data:')) {
    return avatar.length <= REVIEW_MAX.avatarDataUrl && AVATAR_DATA_URL.test(avatar) ? avatar : null;
  }
  const url = parseHttpUrl(avatar);
  if (!url) {
    return null;
  }
  if (url.protocol === 'https:' || url.origin === new URL(REVIEWS_SITE).origin) {
    return url.href;
  }
  return null;
}

// A language code we can put in lang="" (like "en", "ar", "pt-BR"), else ''.
function cleanLocale(value) {
  return typeof value === 'string' && /^[a-z]{2,3}([_-][A-Za-z]{2,4})?$/.test(value) ? value : '';
}

// Checks one review from the server. Returns a clean copy, or null if it cannot be shown.
function cleanReview(raw) {
  if (!raw || typeof raw !== 'object') {
    return null;
  }
  const name = cleanReviewText(raw.name, REVIEW_MAX.name);
  const message = cleanReviewText(raw.message, REVIEW_MAX.message);
  const rating = Math.round(Number(raw.rating));
  if (!name || !message || !(rating >= 1 && rating <= 5)) {
    return null;
  }

  const translations = {};
  if (raw.translations && typeof raw.translations === 'object') {
    Object.keys(raw.translations).forEach(function (code) {
      const text = cleanReviewText(raw.translations[code], REVIEW_MAX.message);
      if (cleanLocale(code) && text) {
        translations[baseLanguage(code)] = text;
      }
    });
  }

  return {
    id: typeof raw.id === 'string' ? raw.id : '',
    name: name,
    role: cleanReviewText(raw.role, REVIEW_MAX.role),
    rating: rating,
    message: message,
    locale: baseLanguage(cleanLocale(raw.locale)),
    translations: translations,
    avatar: reviewAvatarSrc(raw.avatar)
  };
}

// Checks the whole answer from the server. Returns { average, count, reviews } or null.
function cleanReviewsResponse(data) {
  if (!data || typeof data !== 'object' || !Array.isArray(data.reviews)) {
    return null;
  }
  const reviews = data.reviews.map(cleanReview).filter(Boolean);
  let average = Number(data.average);
  if (data.average === null || !(average >= 1 && average <= 5)) {
    // No average from the server: work it out from the reviews we show.
    average = reviews.length
      ? reviews.reduce(function (sum, review) { return sum + review.rating; }, 0) / reviews.length
      : null;
  }
  return { average: average, count: reviews.length, reviews: reviews };
}

// ---------------------------------------------------------------------------
// Loading
// ---------------------------------------------------------------------------

// Loads the reviews. Returns the clean data, or null on any problem. Never throws.
async function fetchReviews() {
  const controller = new AbortController();
  const timer = setTimeout(function () {
    controller.abort();
  }, REVIEWS_TIMEOUT_MS);
  try {
    const response = await fetch(reviewsApiUrl(), {
      method: 'GET',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      headers: { Accept: 'application/json' },
      signal: controller.signal
    });
    if (!response.ok) {
      throw new Error('HTTP ' + response.status);
    }
    return cleanReviewsResponse(await response.json());
  } catch (error) {
    console.info('Reviews are not available right now:', error.message || error);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// ---------------------------------------------------------------------------
// GitHub stars
// ---------------------------------------------------------------------------

// The star count from GitHub's answer, or null if it is not a sensible number.
function cleanStarCount(data) {
  const count = data && data.stargazers_count;
  return Number.isInteger(count) && count >= 0 ? count : null;
}

// True if the saved count is recent enough to use without asking GitHub again.
function savedStarsAreFresh(saved, now) {
  return Boolean(saved) &&
    cleanStarCount({ stargazers_count: saved.count }) !== null &&
    typeof saved.checkedAt === 'number' &&
    saved.checkedAt <= now &&
    now - saved.checkedAt < GITHUB_STARS_MAX_AGE_MS;
}

// The number of stars: the saved one if it is recent, else asks GitHub (a plain GET,
// no cookies, no data). On any problem: the last saved count, or null. Never throws.
async function loadGithubStars() {
  let saved = null;
  try {
    saved = (await chrome.storage.local.get(GITHUB_STARS_KEY))[GITHUB_STARS_KEY] || null;
  } catch (error) {
    saved = null;
  }
  const now = Date.now();
  if (savedStarsAreFresh(saved, now)) {
    return saved.count;
  }

  const controller = new AbortController();
  const timer = setTimeout(function () {
    controller.abort();
  }, REVIEWS_TIMEOUT_MS);
  try {
    const response = await fetch('https://api.github.com/repos/' + GITHUB_REPO, {
      method: 'GET',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      headers: { Accept: 'application/vnd.github+json' },
      signal: controller.signal
    });
    if (!response.ok) {
      throw new Error('HTTP ' + response.status);
    }
    const count = cleanStarCount(await response.json());
    if (count === null) {
      throw new Error('no star count');
    }
    try {
      await chrome.storage.local.set({ [GITHUB_STARS_KEY]: { count: count, checkedAt: now } });
    } catch (error) {
      // Not saved: we simply ask again next time.
    }
    return count;
  } catch (error) {
    console.info('GitHub stars are not available right now:', error.message || error);
    return saved ? cleanStarCount({ stargazers_count: saved.count }) : null;
  } finally {
    clearTimeout(timer);
  }
}

// Which reviews are on a page. page counts from 0 and is kept between 0 and the last page,
// so it stays valid when the number of reviews changes.
// Returns { page, pages, start, end }: show reviews.slice(start, end).
function reviewPage(total, page, perPage) {
  const size = Math.max(1, Math.floor(perPage) || 1);
  const count = Math.max(0, Math.floor(total) || 0);
  const pages = Math.max(1, Math.ceil(count / size));
  const current = Math.min(Math.max(0, Math.floor(page) || 0), pages - 1);
  const start = current * size;
  return { page: current, pages: pages, start: start, end: Math.min(start + size, count) };
}

// ---------------------------------------------------------------------------
// Drawing (only with h() and textContent, never with HTML strings)
// ---------------------------------------------------------------------------

// The reviews section. data: null until loaded (or when loading failed).
const Reviews = {
  section: null,
  data: null,
  // The GitHub star count, or null when unknown (the link still shows, without a number).
  stars: null,
  // Ids of the reviews where the user clicked "See original".
  showingOriginal: new Set(),
  // The page of reviews shown (from 0).
  page: 0
};

// Stars for a rating. A real number like 4.5 fills part of a star.
// Screen readers hear "4.5 out of 5" instead of the star characters.
function starsElement(rating, extraClass) {
  const number = new Intl.NumberFormat(I18n.locale(), { maximumFractionDigits: 1 }).format(rating);
  const fill = h('span', { class: 'stars-fill', 'aria-hidden': 'true', text: '★★★★★' });
  fill.style.width = Math.max(0, Math.min(100, (rating / 5) * 100)) + '%';
  return h('span', {
    class: 'stars' + (extraClass ? ' ' + extraClass : ''),
    role: 'img',
    'aria-label': t('reviewsOutOf5', number)
  },
    h('span', { class: 'stars-base', 'aria-hidden': 'true', text: '★★★★★' }),
    fill
  );
}

// The round avatar: the photo, or the initials when there is none (or it fails to load).
function avatarElement(review) {
  const initials = h('span', { class: 'review-avatar review-initials', 'aria-hidden': 'true', dir: 'auto', text: reviewInitials(review.name) });
  if (!review.avatar) {
    return initials;
  }
  const img = h('img', {
    class: 'review-avatar',
    src: review.avatar,
    alt: '',
    width: 44,
    height: 44,
    loading: 'lazy',
    decoding: 'async',
    referrerpolicy: 'no-referrer',
    onerror: function () {
      img.replaceWith(initials);
    }
  });
  return img;
}

// One review card.
function reviewCard(review, index) {
  const key = review.id || String(index);
  const lang = I18n.lang;
  const shown = pickReviewText(review, lang);

  const text = h('p', { class: 'review-text', dir: 'auto' });
  let toggle = null;

  // Puts the original or the translation in the text, and updates the button.
  function fill() {
    const original = Reviews.showingOriginal.has(key);
    const part = original ? { text: review.message, lang: review.locale } : shown;
    text.textContent = part.text;
    if (part.lang) {
      text.setAttribute('lang', part.lang);
    } else {
      text.removeAttribute('lang');
    }
    if (toggle) {
      toggle.textContent = t(original ? 'reviewsSeeTranslation' : 'reviewsSeeOriginal');
      toggle.setAttribute('aria-pressed', String(original));
    }
  }

  if (shown.translated) {
    toggle = h('button', {
      type: 'button',
      class: 'review-toggle',
      onclick: function () {
        if (Reviews.showingOriginal.has(key)) {
          Reviews.showingOriginal.delete(key);
        } else {
          Reviews.showingOriginal.add(key);
        }
        fill();
      }
    });
  }
  fill();

  return h('li', { class: 'review-card' },
    h('div', { class: 'review-head' },
      avatarElement(review),
      h('div', { class: 'review-meta' },
        // Name, then the job title on its own line (never cut), then the stars.
        h('p', { class: 'review-author', dir: 'auto', text: review.name }),
        review.role ? h('p', { class: 'review-role', dir: 'auto', text: review.role }) : null,
        starsElement(review.rating, 'stars-sm')
      )
    ),
    text,
    toggle
  );
}

// The GitHub button: "★ Star on GitHub" and the count beside it, like on GitHub.
// Without a count (offline, first start) it shows the button alone.
function renderGithubStars(link) {
  if (!link) {
    return;
  }
  link.href = GITHUB_REPO_URL;
  const parts = [h('span', { class: 'github-stars-label', text: t('starCta') })];
  if (Reviews.stars !== null) {
    parts.push(
      h('span', {
        class: 'btn-count',
        'aria-hidden': 'true',
        text: new Intl.NumberFormat(I18n.locale(), { notation: 'compact' }).format(Reviews.stars)
      }),
      h('span', { class: 'visually-hidden', text: ' (' + tCount('githubStars', Reviews.stars) + ')' })
    );
  }
  link.replaceChildren(...parts);
}

// The "Add your opinion" button: a speech bubble icon (CSS), the label, and the number of reviews
// beside it, like the GitHub button. Without reviews it shows the button alone.
function renderAddLink(link, data) {
  link.href = reviewFormUrl(I18n.lang);
  link.setAttribute('hreflang', reviewSiteLanguage(I18n.lang));
  const parts = [h('span', { class: 'reviews-add-label', text: t('reviewsAdd') })];
  if (data && data.count > 0) {
    parts.push(
      h('span', {
        class: 'btn-count',
        'aria-hidden': 'true',
        text: new Intl.NumberFormat(I18n.locale(), { notation: 'compact' }).format(data.count)
      }),
      h('span', { class: 'visually-hidden', text: ' (' + tCount('reviewsCount', data.count) + ')' })
    );
  }
  link.replaceChildren(...parts);
}

// The ‹ 1 / 3 › buttons under the cards. Hidden when everything fits on one page.
// ‹ and › are mirrored by the browser in RTL, so "previous" still points back in Arabic.
function renderPager(pager, list, slice) {
  if (!pager) {
    return;
  }
  if (slice.pages <= 1) {
    pager.hidden = true;
    pager.replaceChildren();
    return;
  }
  const number = new Intl.NumberFormat(I18n.locale());

  function go(step, button) {
    const hadFocus = button === document.activeElement;
    Reviews.page = slice.page + step;
    renderReviews();
    // The buttons were drawn again: put the keyboard focus back on the same one,
    // or on the other one when it is now disabled (first or last page).
    const again = pager.querySelector('[data-step="' + step + '"]');
    const target = again && !again.disabled ? again : pager.querySelector('button:not([disabled])');
    if (hadFocus && target) {
      target.focus();
    }
    // Show the new cards from the top, inside the panel and on the page.
    list.scrollIntoView({ block: 'nearest' });
  }

  function button(step, symbol, label, disabled) {
    const el = h('button', {
      type: 'button',
      class: 'btn btn-sm reviews-page-btn',
      'aria-label': label,
      title: label,
      disabled: disabled,
      dataset: { step: String(step) },
      onclick: function () {
        go(step, el);
      }
    }, h('span', { 'aria-hidden': 'true', text: symbol }));
    return el;
  }

  pager.replaceChildren(
    button(-1, '‹', t('reviewsPrev'), slice.page === 0),
    h('span', {
      class: 'reviews-page',
      'aria-live': 'polite',
      text: number.format(slice.page + 1) + ' / ' + number.format(slice.pages)
    }),
    button(1, '›', t('reviewsNext'), slice.page === slice.pages - 1)
  );
  // Screen readers hear "Page 1 of 3", not "1 / 3".
  pager.querySelector('.reviews-page').setAttribute('aria-label', t('reviewsPageOf', [slice.page + 1, slice.pages]));
  pager.hidden = false;
}

// Draws the section again from Reviews.data and the current language.
// Safe to call at any time: it never throws.
function renderReviews() {
  const section = Reviews.section;
  if (!section) {
    return;
  }
  try {
    renderGithubStars(section.querySelector('#githubStarsLink'));
  } catch (error) {
    console.warn('Could not show the GitHub stars:', error);
  }
  try {
    const summary = section.querySelector('#reviewsSummary');
    const list = section.querySelector('#reviewsList');
    const pager = section.querySelector('#reviewsPager');
    const data = Reviews.data;

    // The link always works, even offline.
    renderAddLink(section.querySelector('#reviewsAddLink'), data);

    if (!data || data.count === 0) {
      summary.hidden = true;
      summary.replaceChildren();
      list.hidden = true;
      list.replaceChildren();
      renderPager(pager, list, reviewPage(0, 0, REVIEWS_PER_PAGE));
      return;
    }

    const average = new Intl.NumberFormat(I18n.locale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(data.average);
    summary.replaceChildren(
      h('span', { class: 'reviews-average', 'aria-hidden': 'true', text: average }),
      starsElement(data.average, null),
      h('span', { class: 'reviews-count', text: tCount('reviewsCount', data.count) })
    );
    summary.hidden = false;

    const slice = reviewPage(data.reviews.length, Reviews.page, REVIEWS_PER_PAGE);
    Reviews.page = slice.page;
    list.replaceChildren(...data.reviews.slice(slice.start, slice.end).map(function (review, i) {
      return reviewCard(review, slice.start + i);
    }));
    list.hidden = false;
    renderPager(pager, list, slice);
  } catch (error) {
    console.warn('Could not show the reviews:', error);
  }
}

// Shows the link at once, then loads the reviews in the background.
// Does not wait: the rest of the dashboard never waits for the network.
function startReviews(section) {
  Reviews.section = section;
  if (!section) {
    return;
  }
  section.hidden = false;
  renderReviews();
  fetchReviews().then(function (data) {
    Reviews.data = data;
    renderReviews();
  });
  loadGithubStars().then(function (count) {
    Reviews.stars = count;
    renderReviews();
  });
}

// After a language change: the "See original" choices were for the old language.
function refreshReviews() {
  Reviews.showingOriginal.clear();
  renderReviews();
}
