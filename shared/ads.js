// "Sponsored" cards for FREE users, shown only inside our own popup and dashboard.
//
// Rules (Chrome Web Store policy):
// - Never on LinkedIn, Indeed or any other website. Only in our own pages.
// - No ad network and no code from the internet: the ads are in shared/ads.json,
//   inside the extension, and images are local files in icons/ads/.
// - Always labeled "Sponsored". No tracking, no cookies, nothing is sent anywhere.
// - A card never covers content and never pops up.
//
// Load this file after i18n.js, core.js and premium.js. Then:
//   showAds(container, { compact: false, onRemoveAds: openPremiumDialog });

'use strict';

const ADS_FILE = 'shared/ads.json';

// The id of the last ad shown, so the next one is different. Saved only on this computer.
const ADS_LAST_KEY = 'ads.lastShown';

// The ids of our own cards ("sponsored": false) that the user already clicked,
// like "Star on GitHub" or "Write a review". We do not ask again. Saved only on this computer.
const ADS_CLICKED_KEY = 'ads.clicked';

// An ad with this url opens the Premium window instead of a website.
const PREMIUM_AD_URL = '#premium';

// Ad images must be local files in icons/ads/.
const AD_IMAGE_PATTERN = /^icons\/ads\/[a-z0-9_-]+\.(png|jpg|jpeg|webp|svg)$/i;

let adsCache = null;

function isFilledText(value) {
  return typeof value === 'string' && value.trim() !== '';
}

// A translation key, like "starTitle" (see _locales/en/messages.json).
function isMessageKey(value) {
  return typeof value === 'string' && /^[A-Za-z0-9_]+$/.test(value);
}

// True if an ad from ads.json has everything it needs and nothing unsafe.
// Texts are either fixed ("title") or a translation key ("titleKey"), so one card
// can be shown in every language.
function isValidAd(ad) {
  return Boolean(ad) &&
    typeof ad.id === 'string' && ad.id !== '' &&
    (isFilledText(ad.title) || isMessageKey(ad.titleKey)) &&
    (isFilledText(ad.cta) || isMessageKey(ad.ctaKey)) &&
    (ad.text === undefined || typeof ad.text === 'string') &&
    (ad.textKey === undefined || isMessageKey(ad.textKey)) &&
    (ad.sponsored === undefined || typeof ad.sponsored === 'boolean') &&
    (ad.url === PREMIUM_AD_URL || safeHref(ad.url) !== null) &&
    (ad.image === undefined || AD_IMAGE_PATTERN.test(ad.image)) &&
    (ad.endDate === undefined || isDateStr(ad.endDate)) &&
    (ad.languages === undefined || Array.isArray(ad.languages));
}

// Loads shared/ads.json once (from inside the extension, not from the internet).
async function loadAds() {
  if (adsCache) {
    return adsCache;
  }
  try {
    const response = await fetch(chrome.runtime.getURL(ADS_FILE));
    const data = await response.json();
    adsCache = Array.isArray(data) ? data.filter(isValidAd) : [];
  } catch (error) {
    console.warn('Could not load the ads:', error);
    adsCache = [];
  }
  return adsCache;
}

// Keeps the ads that have not ended and that are for this language.
// An ad without "languages" is for everyone. "en" also matches "en_GB".
function filterAds(ads, lang, today) {
  const base = String(lang).split('_')[0];
  return ads.filter(function (ad) {
    if (ad.endDate && ad.endDate < today) {
      return false;
    }
    if (Array.isArray(ad.languages) && ad.languages.length) {
      return ad.languages.includes(lang) || ad.languages.includes(base);
    }
    return true;
  });
}

// Picks a random ad, but not the one shown last time (unless it is the only one).
function chooseAd(ads, lastId, random) {
  if (!ads.length) {
    return null;
  }
  const choices = ads.length > 1
    ? ads.filter(function (ad) {
        return ad.id !== lastId;
      })
    : ads;
  const value = typeof random === 'function' ? random() : Math.random();
  return choices[Math.min(choices.length - 1, Math.floor(value * choices.length))];
}

// Removes our own cards that the user already clicked. Sponsored ads always stay.
function removeClickedAds(ads, clickedIds) {
  const clicked = Array.isArray(clickedIds) ? clickedIds : [];
  return ads.filter(function (ad) {
    return ad.sponsored !== false || !clicked.includes(ad.id);
  });
}

async function getClickedAdIds() {
  try {
    const saved = (await chrome.storage.local.get(ADS_CLICKED_KEY))[ADS_CLICKED_KEY];
    return Array.isArray(saved) ? saved : [];
  } catch (error) {
    return [];
  }
}

// Called when the user clicks the button of one of our own cards: we will not show it again.
async function rememberAdClick(ad) {
  if (ad.sponsored !== false) {
    return;
  }
  const clicked = await getClickedAdIds();
  if (!clicked.includes(ad.id)) {
    clicked.push(ad.id);
    try {
      await chrome.storage.local.set({ [ADS_CLICKED_KEY]: clicked });
    } catch (error) {
      // Not important: the card may just be shown again.
    }
  }
}

// Picks one ad for this language, different from the last one, and remembers it.
async function pickAd(lang) {
  // Without Premium (PREMIUM_ENABLED in premium.js), the Premium ad is never shown.
  const ads = removeClickedAds(filterAds(await loadAds(), lang, todayStr()), await getClickedAdIds())
    .filter(function (ad) {
      return PREMIUM_ENABLED || ad.url !== PREMIUM_AD_URL;
    });
  let lastId = null;
  try {
    lastId = (await chrome.storage.local.get(ADS_LAST_KEY))[ADS_LAST_KEY] || null;
  } catch (error) {
    lastId = null;
  }
  const ad = chooseAd(ads, lastId);
  if (ad) {
    try {
      await chrome.storage.local.set({ [ADS_LAST_KEY]: ad.id });
    } catch (error) {
      // Not important: the next ad may just be the same one.
    }
  }
  return ad;
}

// The text of an ad field: translated when the ad uses a key ("titleKey"), else the fixed text.
function adText(ad, field) {
  const key = ad[field + 'Key'];
  return key ? t(key) : ad[field] || '';
}

// Builds one card with h() only (never innerHTML).
// compact: one line for the popup. onRemoveAds: opens the Premium window.
// An ad with "sponsored": false is our own (like "Star on GitHub" or Premium),
// so it is labeled "From the developer" instead of "Sponsored".
function buildAdCard(ad, options) {
  const isPremiumAd = ad.url === PREMIUM_AD_URL;
  const isSponsored = ad.sponsored !== false;
  const labelText = t(isSponsored ? 'adSponsored' : 'adFromDeveloper');
  const title = adText(ad, 'title');
  const text = adText(ad, 'text');
  const ctaText = adText(ad, 'cta');

  const cta = isPremiumAd
    ? h('button', { type: 'button', class: 'ad-cta', onclick: options.onRemoveAds }, ctaText)
    : h('a', {
        class: 'ad-cta',
        href: safeHref(ad.url),
        target: '_blank',
        rel: isSponsored ? 'noopener noreferrer sponsored' : 'noopener noreferrer',
        onclick: function () {
          rememberAdClick(ad);
        }
      }, ctaText);

  // The Premium ad already says "Go Premium", so it does not need a second link.
  // Without Premium (PREMIUM_ENABLED), there is nothing to remove the ads with: no link.
  const remove = isPremiumAd || !PREMIUM_ENABLED
    ? null
    : h('button', { type: 'button', class: 'ad-remove', onclick: options.onRemoveAds }, t('adRemoveAds'));

  const label = h('span', { class: 'ad-label', text: labelText });

  if (options.compact) {
    // One line is short, so "Remove ads" is only the ⭐ icon here (the full text is the tooltip).
    const removeIcon = isPremiumAd || !PREMIUM_ENABLED
      ? null
      : h('button', {
          type: 'button',
          class: 'ad-remove',
          title: t('adRemoveAds'),
          'aria-label': t('adRemoveAds'),
          onclick: options.onRemoveAds
        }, '⭐');
    // One line has little room: our own cards skip the label so the title fits.
    // Paid ads always keep "Sponsored" (Chrome Web Store rule).
    return h('aside', { class: 'ad-card ad-compact', 'aria-label': labelText },
      isSponsored ? label : null,
      h('span', { class: 'ad-title', dir: 'auto', title: title, text: title }),
      cta,
      removeIcon
    );
  }

  return h('aside', { class: 'ad-card', 'aria-label': labelText },
    ad.image ? h('img', { class: 'ad-image', src: chrome.runtime.getURL(ad.image), alt: '', width: 40, height: 40 }) : null,
    h('div', { class: 'ad-body' },
      label,
      h('p', { class: 'ad-title', dir: 'auto', text: title }),
      text ? h('p', { class: 'ad-text', dir: 'auto', text: text }) : null
    ),
    h('div', { class: 'ad-actions' }, cta, remove)
  );
}

function clearAd(container) {
  container.replaceChildren();
  container.hidden = true;
}

// Each call gets a number. If a newer call starts before an older one finishes,
// the older one does nothing, so two ads never fight for the same container.
let adRequestCount = 0;

// Shows one ad in the container, or nothing for Premium users.
async function renderAd(container, options) {
  const opts = options || {};
  const request = String(++adRequestCount);
  container.dataset.adRequest = request;

  const premium = await isPremium();
  const ad = premium ? null : await pickAd(I18n.lang);
  if (container.dataset.adRequest !== request) {
    return null;
  }
  if (!ad) {
    clearAd(container);
    return null;
  }
  container.replaceChildren(buildAdCard(ad, opts));
  container.hidden = false;
  return ad;
}

// Shows an ad now, and keeps it right when Premium changes:
// the ad disappears at once when the user gets Premium (no reload needed).
function showAds(container, options) {
  renderAd(container, options);
  onPremiumChange(function (premium) {
    if (premium) {
      container.dataset.adRequest = '';
      clearAd(container);
    } else {
      renderAd(container, options);
    }
  });
}

// ---------------------------------------------------------------------------
// Rotation: the small card shows a new ad every minute
// ---------------------------------------------------------------------------

const AD_ROTATION_MS = 60 * 1000;

// Shows a new ad in the container every minute, but only while the page is visible.
function startAdRotation(container, options) {
  setInterval(function () {
    if (document.visibilityState === 'visible') {
      renderAd(container, options);
    }
  }, AD_ROTATION_MS);
}

// ---------------------------------------------------------------------------
// Spotlight: one big card in the center of the dashboard, every 30 seconds
// ---------------------------------------------------------------------------
// Honest by design: "Close" only closes it, and only the main button opens the link.
// To change how often it shows, change SPOTLIGHT_INTERVAL_MS (for example 60 * 60 * 1000 = 1 hour).
// A card the user clicked is not shown again (see rememberAdClick).

const SPOTLIGHT_INTERVAL_MS = 30 * 1000;
const SPOTLIGHT_LAST_KEY = 'ads.spotlightAt';

// True if the big card may be shown now (SPOTLIGHT_INTERVAL_MS after the last one).
// Not on the very first visit (lastShownAt is null), so new users first see the extension.
function spotlightIsDue(lastShownAt, now) {
  if (typeof lastShownAt !== 'number') {
    return false;
  }
  return now - lastShownAt >= SPOTLIGHT_INTERVAL_MS;
}

// Builds the inside of the big card with h() only.
function buildSpotlight(ad, dialog, options) {
  const isPremiumAd = ad.url === PREMIUM_AD_URL;
  const isSponsored = ad.sponsored !== false;
  const close = function () {
    dialog.close();
  };

  const mainButton = isPremiumAd
    ? h('button', {
        type: 'button',
        class: 'btn btn-primary spotlight-cta',
        onclick: function () {
          close();
          options.onRemoveAds();
        }
      }, adText(ad, 'cta'))
    : h('a', {
        class: 'btn btn-primary spotlight-cta',
        href: safeHref(ad.url),
        target: '_blank',
        rel: isSponsored ? 'noopener noreferrer sponsored' : 'noopener noreferrer',
        onclick: function () {
          rememberAdClick(ad);
          close();
        }
      }, adText(ad, 'cta'));

  return h('div', { class: 'spotlight' },
    h('button', { type: 'button', class: 'spotlight-x', 'aria-label': t('close'), title: t('close'), onclick: close }, '✕'),
    h('span', { class: 'ad-label', text: t(isSponsored ? 'adSponsored' : 'adFromDeveloper') }),
    ad.image ? h('img', { class: 'spotlight-image', src: chrome.runtime.getURL(ad.image), alt: '', width: 72, height: 72 }) : null,
    h('h2', { id: 'spotlightTitle', class: 'spotlight-title', dir: 'auto', text: adText(ad, 'title') }),
    adText(ad, 'text') ? h('p', { class: 'spotlight-text', dir: 'auto', text: adText(ad, 'text') }) : null,
    h('div', { class: 'spotlight-actions' },
      mainButton,
      h('button', { type: 'button', class: 'btn', onclick: close }, t('close'))
    )
  );
}

// Opens the big card in the center if it is time (and never for Premium users).
async function maybeShowSpotlight(dialog, options) {
  if (await isPremium()) {
    return false;
  }
  let lastShownAt = null;
  try {
    lastShownAt = (await chrome.storage.local.get(SPOTLIGHT_LAST_KEY))[SPOTLIGHT_LAST_KEY];
  } catch (error) {
    return false;
  }
  const now = Date.now();
  if (!spotlightIsDue(lastShownAt, now)) {
    if (typeof lastShownAt !== 'number') {
      // First visit: start the clock without showing anything.
      await chrome.storage.local.set({ [SPOTLIGHT_LAST_KEY]: now });
    }
    return false;
  }
  // Never on top of another window, and never while the user is typing.
  const active = document.activeElement;
  if (document.querySelector('dialog[open]') || (active && /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName))) {
    return false;
  }
  const ad = await pickAd(I18n.lang);
  if (!ad) {
    return false;
  }
  await chrome.storage.local.set({ [SPOTLIGHT_LAST_KEY]: now });
  dialog.replaceChildren(buildSpotlight(ad, dialog, options || {}));
  dialog.showModal();
  return true;
}

// Checks every few seconds if it is time for the big card (only while the page is visible).
function startSpotlight(dialog, options) {
  setInterval(function () {
    if (document.visibilityState === 'visible') {
      maybeShowSpotlight(dialog, options);
    }
  }, 5000);
}
