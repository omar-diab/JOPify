// Simple tests for shared/core.js. Open tools/test-core.html in Chrome to run them.

'use strict';

// ---------------------------------------------------------------------------
// Fake chrome.storage.local
// ---------------------------------------------------------------------------
// When this page is opened as a normal file, chrome.storage does not exist.
// This small fake keeps the data in memory, so the Store tests can run.
if (!(window.chrome && chrome.storage && chrome.storage.local)) {
  const memory = {};
  window.chrome = window.chrome || {};
  chrome.storage = {
    local: {
      async get(key) {
        const result = {};
        if (key in memory) {
          result[key] = structuredClone(memory[key]);
        }
        return result;
      },
      async set(items) {
        Object.keys(items).forEach(function (key) {
          memory[key] = structuredClone(items[key]);
        });
      },
      async remove(key) {
        delete memory[key];
      }
    }
  };
}

// ---------------------------------------------------------------------------
// Small test tools
// ---------------------------------------------------------------------------

const tests = [];

function test(name, fn) {
  tests.push({ name: name, fn: fn });
}

// Stops the test with a clear message if actual is not the same as expected.
function assertEqual(actual, expected, message) {
  if (actual !== expected) {
    throw new Error(
      (message ? message + '\n' : '') +
      'expected: ' + JSON.stringify(expected) + '\n' +
      'actual:   ' + JSON.stringify(actual)
    );
  }
}

// A "YYYY-MM-DD" date some days before today.
function daysAgo(days) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return toDateStr(date);
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

test('LinkedIn: /jobs/view/ID link', function () {
  assertEqual(
    normalizeJobUrl('https://www.linkedin.com/jobs/view/123456'),
    'https://www.linkedin.com/jobs/view/123456/'
  );
});

test('LinkedIn: title-ID link with tracking', function () {
  assertEqual(
    normalizeJobUrl('https://ae.linkedin.com/jobs/view/frontend-developer-at-acme-3901234567/?trk=public&refId=abc'),
    'https://www.linkedin.com/jobs/view/3901234567/'
  );
});

test('LinkedIn: currentJobId parameter', function () {
  assertEqual(
    normalizeJobUrl('https://www.linkedin.com/jobs/search/?currentJobId=3901234567&keywords=developer'),
    'https://www.linkedin.com/jobs/view/3901234567/'
  );
});

test('Indeed: jk and vjk, any country', function () {
  assertEqual(
    normalizeJobUrl('https://ae.indeed.com/viewjob?jk=a1b2c3d4e5&from=serp&tk=xyz'),
    'https://ae.indeed.com/viewjob?jk=a1b2c3d4e5'
  );
  assertEqual(
    normalizeJobUrl('https://www.indeed.co.uk/jobs?q=developer&vjk=f6e5d4c3b2'),
    'https://www.indeed.co.uk/viewjob?jk=f6e5d4c3b2'
  );
});

test('Other sites: tracking params, #hash and trailing slash removed', function () {
  assertEqual(
    normalizeJobUrl('https://jobs.example.com/careers/42/?utm_source=x&utm_medium=y&gclid=1&fbclid=2#apply'),
    'https://jobs.example.com/careers/42'
  );
  assertEqual(
    normalizeJobUrl('https://jobs.example.com/careers?id=42&gh_src=abc'),
    'https://jobs.example.com/careers?id=42',
    'normal parameters must stay'
  );
});

test('Not a link: returns the trimmed text', function () {
  assertEqual(normalizeJobUrl('   not a link  '), 'not a link');
  assertEqual(normalizeJobUrl(''), '');
});

test('safeHref blocks javascript: and allows https:', function () {
  assertEqual(safeHref('javascript:alert(1)'), null);
  assertEqual(safeHref('  JavaScript:alert(1)'), null);
  assertEqual(safeHref('data:text/html,hi'), null);
  assertEqual(safeHref('https://example.com/job'), 'https://example.com/job');
});

test('Dates: toDateStr and parseDateStr use local time', function () {
  assertEqual(toDateStr(new Date(2026, 0, 5)), '2026-01-05');
  const date = parseDateStr('2026-10-24');
  assertEqual(date.getFullYear() + '/' + date.getMonth() + '/' + date.getDate(), '2026/9/24');
  assertEqual(parseDateStr('2026-02-31'), null, 'a day that does not exist');
  assertEqual(parseDateStr('2026-10-24T09:30:00.000Z') instanceof Date, true, 'full ISO timestamp');
  assertEqual(parseDateStr('hello'), null);
});

test('Dates: formatDate and daysSince', function () {
  assertEqual(formatDate('2026-10-24'), 'Oct 24, 2026', 'English (default language)');
  assertEqual(formatDate(''), '—');
  assertEqual(daysSince(todayStr()), 0);
  assertEqual(daysSince(daysAgo(8)), 8);
  assertEqual(daysSince(''), null);
});

test('i18n: placeholders, plurals and English fallback', function () {
  const saved = { lang: I18n.lang, messages: I18n.messages, fallback: I18n.fallback };
  try {
    I18n.fallback = {
      hello: { message: 'Hello $NAME$, you have $$5', placeholders: { name: { content: '$1' } } },
      itemOne: { message: '1 item', placeholders: { count: { content: '$1' } } },
      itemOther: { message: '$COUNT$ items', placeholders: { count: { content: '$1' } } },
      onlyEnglish: { message: 'Only in English' },
      statusApplied: { message: 'Applied' }
    };
    I18n.messages = { statusApplied: { message: 'تم التقديم' } };
    I18n.lang = 'ar';

    assertEqual(t('hello', 'Omar'), 'Hello Omar, you have $5', 'placeholder and $$');
    assertEqual(tCount('item', 1), '1 item');
    assertEqual(tCount('item', 4), '4 items');
    assertEqual(t('onlyEnglish'), 'Only in English', 'missing key falls back to English');
    assertEqual(t('noSuchKey'), 'noSuchKey', 'unknown key returns the key');
    assertEqual(statusLabel('applied'), 'تم التقديم', 'status label is translated');
    assertEqual(I18n.locale(), 'ar');
    assertEqual(I18n.isRtl(), true);
    assertEqual(I18n.match('en-US'), 'en');
    assertEqual(I18n.match('ar-AE'), 'ar');
    assertEqual(I18n.match('xx'), null);
    assertEqual(I18n.match('tr-TR'), 'tr', 'Turkish browser');
    assertEqual(I18n.match('pt-BR'), 'pt_BR');
    assertEqual(I18n.match('pt-PT'), 'pt_BR', 'same language from another country');
    assertEqual(I18n.match('zh-TW'), 'zh_CN');
    assertEqual(I18n.match('en-GB'), 'en_GB');
    assertEqual(I18n.match('es-MX'), 'es');
  } finally {
    I18n.lang = saved.lang;
    I18n.messages = saved.messages;
    I18n.fallback = saved.fallback;
  }
});

test('cleanFields: trims, collapses, limits, rejects bad values', function () {
  const clean = cleanFields({
    title: '  Senior    Developer \n ',
    notes: '  Line one  \r\n\r\n\r\n\r\nLine   two ',
    company: 'x'.repeat(250),
    status: 'hacked',
    dateApplied: '2026-13-01'
  });
  assertEqual(clean.title, 'Senior Developer');
  assertEqual(clean.notes, 'Line one\n\nLine two', 'notes keep line breaks');
  assertEqual(clean.company.length, 200);
  assertEqual('status' in clean, false, 'bad status is ignored');
  assertEqual('dateApplied' in clean, false, 'bad date is ignored');
});

test('createJob: defaults, and "applied" sets dateApplied', function () {
  const job = createJob({ title: 'Designer', company: 'شركة' });
  assertEqual(job.status, 'saved');
  assertEqual(job.dateSaved, todayStr());
  assertEqual(job.dateApplied, '');
  assertEqual(job.company, 'شركة', 'Arabic text is kept');
  assertEqual(typeof job.id, 'string');

  const applied = createJob({ title: 'Designer', status: 'applied' });
  assertEqual(applied.dateApplied, todayStr());
});

test('updateJob: returns a new object and tracks status change', function () {
  const oldJob = Object.assign(createJob({ title: 'Old title' }), {
    statusChangedAt: '2020-01-01T00:00:00.000Z'
  });
  const newJob = updateJob(oldJob, { title: 'New title', status: 'applied' });

  assertEqual(oldJob.title, 'Old title', 'old job must not change');
  assertEqual(newJob.title, 'New title');
  assertEqual(newJob.id, oldJob.id);
  assertEqual(newJob.status, 'applied');
  assertEqual(newJob.dateApplied, todayStr());
  assertEqual(newJob.statusChangedAt !== oldJob.statusChangedAt, true, 'statusChangedAt must change');

  const sameStatus = updateJob(newJob, { notes: 'hi' });
  assertEqual(sameStatus.statusChangedAt, newJob.statusChangedAt, 'same status keeps statusChangedAt');
});

test('followUpDue: applied 8 days ago → true', function () {
  const oldApplied = createJob({ title: 'A', status: 'applied', dateApplied: daysAgo(8) });
  const newApplied = createJob({ title: 'B', status: 'applied', dateApplied: daysAgo(3) });
  const interview = createJob({ title: 'C', status: 'interview', dateApplied: daysAgo(8) });

  assertEqual(followUpDays(oldApplied), 8);
  assertEqual(followUpDue(oldApplied), true);
  assertEqual(followUpDue(newApplied), false, '3 days is too early');
  assertEqual(followUpDue(interview), false, 'only "applied" jobs need a follow up');
});

test('Store: add, update and remove', async function () {
  await Store.saveAll([]);
  const job = createJob({ title: 'Store test' });

  await Store.upsert(job);
  assertEqual((await Store.all()).length, 1, 'after add');

  await Store.upsert(updateJob(job, { status: 'interview' }));
  const jobs = await Store.all();
  assertEqual(jobs.length, 1, 'update must replace, not add');
  assertEqual(jobs[0].status, 'interview');

  await Store.remove(job.id);
  assertEqual((await Store.all()).length, 0, 'after remove');
});

test('Store.findByUrl: finds the same job from a different link', async function () {
  await Store.saveAll([]);
  const job = createJob({ title: 'Find me', url: 'https://www.linkedin.com/jobs/view/3901234567/' });
  await Store.upsert(job);
  const jobs = await Store.all();

  const found = Store.findByUrl(jobs, 'https://www.linkedin.com/jobs/search/?currentJobId=3901234567');
  assertEqual(found && found.id, job.id);
  assertEqual(Store.findByUrl(jobs, 'https://www.linkedin.com/jobs/view/111/'), null, 'other job');
  assertEqual(Store.findByUrl(jobs, ''), null, 'empty url never matches');
});

test('h(): "<b>hi</b>" is plain text, not bold', function () {
  const el = h('p', { text: '<b>hi</b>' });
  assertEqual(el.textContent, '<b>hi</b>');
  assertEqual(el.querySelector('b'), null, 'no <b> element must be created');

  const child = h('div', null, '<i>x</i>', null, false);
  assertEqual(child.textContent, '<i>x</i>');
  assertEqual(child.children.length, 0);
});

test('h(): attributes, true/false values, dataset and events', function () {
  let clicks = 0;
  const option = h('option', { value: 'applied', selected: true, disabled: false });
  const button = h('button', { class: 'btn', dataset: { id: '42' }, onclick: function () { clicks++; } });
  button.click();

  assertEqual(option.getAttribute('selected'), '');
  assertEqual(option.hasAttribute('disabled'), false);
  assertEqual(button.className, 'btn');
  assertEqual(button.dataset.id, '42');
  assertEqual(clicks, 1);

  const unsafe = h('a', { onclick: 'alert(1)', onmouseover: 'alert(2)' });
  assertEqual(unsafe.hasAttribute('onclick') || unsafe.hasAttribute('onmouseover'), false, 'text event handlers are never added');
});

// ---------------------------------------------------------------------------
// Premium (with a fake Dodo server, so no internet is needed)
// ---------------------------------------------------------------------------

// The fake Dodo license server. fakeDodo.keys maps a key to 'active', 'disabled' or 'full'.
const fakeDodo = { keys: {}, networkDown: false, validateCalls: 0 };

window.fetch = async function (url, options) {
  if (fakeDodo.networkDown) {
    throw new TypeError('Failed to fetch');
  }
  const body = JSON.parse(options.body);
  const state = fakeDodo.keys[body.license_key];
  const reply = function (status, data) {
    return new Response(JSON.stringify(data), { status: status, headers: { 'Content-Type': 'application/json' } });
  };
  if (url.endsWith('/licenses/activate')) {
    if (!state) return reply(404, { code: 'NOT_FOUND' });
    if (state === 'disabled') return reply(403, { code: 'INACTIVE' });
    if (state === 'full') return reply(422, { code: 'LIMIT' });
    return reply(200, { id: 'lki_test_1', name: body.name });
  }
  if (url.endsWith('/licenses/validate')) {
    fakeDodo.validateCalls++;
    return reply(200, { valid: state === 'active' });
  }
  if (url.endsWith('/licenses/deactivate')) {
    return reply(200, {});
  }
  return reply(404, {});
};

async function resetLicense() {
  await chrome.storage.local.set({ license: null });
  fakeDodo.keys = {};
  fakeDodo.networkDown = false;
  fakeDodo.validateCalls = 0;
}

// Runs fn and returns the error code it throws (or 'no error').
async function errorCode(fn) {
  try {
    await fn();
    return 'no error';
  } catch (error) {
    return error.code;
  }
}

test('Premium: free by default, premium after activating a key', async function () {
  await resetLicense();
  assertEqual(await isPremium(), false, 'no license saved yet');

  fakeDodo.keys['GOOD-KEY-1234'] = 'active';
  const license = await activateLicense('  GOOD-KEY-1234  ');
  assertEqual(license.premium, true);
  assertEqual(license.licenseKey, 'GOOD-KEY-1234', 'spaces are removed');
  assertEqual(license.instanceId, 'lki_test_1');
  assertEqual(await isPremium(), true);
  assertEqual(maskLicenseKey(license.licenseKey), '•••• 1234', 'only the end of the key is shown');
});

test('Premium: wrong, disabled, full and empty keys give clear errors', async function () {
  await resetLicense();
  fakeDodo.keys['OLD-KEY'] = 'disabled';
  fakeDodo.keys['FULL-KEY'] = 'full';
  assertEqual(await errorCode(() => activateLicense('NO-SUCH-KEY')), 'not_found');
  assertEqual(await errorCode(() => activateLicense('OLD-KEY')), 'inactive');
  assertEqual(await errorCode(() => activateLicense('FULL-KEY')), 'limit');
  assertEqual(await errorCode(() => activateLicense('   ')), 'empty');
  fakeDodo.networkDown = true;
  assertEqual(await errorCode(() => activateLicense('ANY-KEY')), 'network');
  assertEqual(await isPremium(), false, 'a failed activation never gives Premium');
});

test('Premium: no internet keeps the saved Premium', async function () {
  await resetLicense();
  fakeDodo.keys['GOOD-KEY'] = 'active';
  await activateLicense('GOOD-KEY');

  fakeDodo.networkDown = true;
  await refreshLicense({ force: true });
  assertEqual(await isPremium(), true, 'a network error must never remove Premium');
});

test('Premium: checks online at most every 12 hours', async function () {
  await resetLicense();
  fakeDodo.keys['GOOD-KEY'] = 'active';
  await activateLicense('GOOD-KEY');

  await refreshLicense();
  assertEqual(fakeDodo.validateCalls, 0, 'a fresh license is not checked again');

  const saved = (await chrome.storage.local.get('license')).license;
  saved.checkedAt = new Date(Date.now() - 13 * 60 * 60 * 1000).toISOString();
  await chrome.storage.local.set({ license: saved });
  await refreshLicense();
  assertEqual(fakeDodo.validateCalls, 1, 'a license older than 12 hours is checked again');
});

test('Premium: an ended subscription removes Premium, removing the key frees it', async function () {
  await resetLicense();
  fakeDodo.keys['GOOD-KEY'] = 'active';
  await activateLicense('GOOD-KEY');

  fakeDodo.keys['GOOD-KEY'] = 'disabled';
  const license = await refreshLicense({ force: true });
  assertEqual(license.premium, false, 'Dodo disabled the key');

  await removeLicense();
  assertEqual(await isPremium(), false);
  assertEqual((await chrome.storage.local.get('license')).license, undefined, 'license removed');
  await resetLicense();
});

// ---------------------------------------------------------------------------
// Sponsored cards
// ---------------------------------------------------------------------------

test('Ads: unsafe or broken ads are rejected', function () {
  const good = { id: 'a', title: 'Title', cta: 'Go', url: 'https://example.com' };
  assertEqual(isValidAd(good), true);
  assertEqual(isValidAd(Object.assign({}, good, { url: '#premium' })), true, 'house ad');
  assertEqual(isValidAd(Object.assign({}, good, { url: 'javascript:alert(1)' })), false, 'javascript: link');
  assertEqual(isValidAd(Object.assign({}, good, { image: 'https://evil.com/ad.png' })), false, 'image from the internet');
  assertEqual(isValidAd(Object.assign({}, good, { image: 'icons/ads/../../x.png' })), false, 'image outside icons/ads');
  assertEqual(isValidAd(Object.assign({}, good, { image: 'icons/ads/star.svg' })), true, 'local image');
  assertEqual(isValidAd(Object.assign({}, good, { title: '  ' })), false, 'empty title');
  assertEqual(isValidAd(Object.assign({}, good, { endDate: '2026-02-31' })), false, 'wrong date');
});

test('Ads: translated texts and "From the developer" label', function () {
  const own = { id: 'star', titleKey: 'starTitle', ctaKey: 'starCta', url: 'https://example.com', sponsored: false };
  assertEqual(isValidAd(own), true, 'texts can be translation keys');
  assertEqual(isValidAd(Object.assign({}, own, { titleKey: 'bad key!' })), false, 'bad key');
  assertEqual(isValidAd(Object.assign({}, own, { sponsored: 'no' })), false, 'sponsored must be true or false');

  const ownCard = buildAdCard(own, {});
  assertEqual(ownCard.querySelector('.ad-label').textContent, t('adFromDeveloper'), 'own card label');
  assertEqual(ownCard.querySelector('.ad-title').textContent, t('starTitle'), 'translated title');
  assertEqual(ownCard.querySelector('a').rel, 'noopener noreferrer', 'own link is not marked sponsored');

  const paid = buildAdCard({ id: 'paid', title: 'Paid', cta: 'Go', url: 'https://example.com' }, {});
  assertEqual(paid.querySelector('.ad-label').textContent, t('adSponsored'), 'paid ads say Sponsored');
  assertEqual(paid.querySelector('a').rel, 'noopener noreferrer sponsored');

  // The one-line popup card: our own cards skip the label to make room, paid ads keep it.
  assertEqual(buildAdCard(own, { compact: true }).querySelector('.ad-label'), null, 'compact own card: no label');
  assertEqual(buildAdCard({ id: 'paid', title: 'Paid', cta: 'Go', url: 'https://example.com' }, { compact: true })
    .querySelector('.ad-label').textContent, t('adSponsored'), 'compact paid ad: Sponsored');
});

test('Ads: big center card every 30 seconds, never on the first visit', function () {
  const now = Date.now();
  assertEqual(spotlightIsDue(null, now), false, 'first visit: no big card');
  assertEqual(spotlightIsDue(now - 10 * 1000, now), false, '10 seconds: too early');
  assertEqual(spotlightIsDue(now - 30 * 1000, now), true, '30 seconds: show it');
});

test('Ads: language and end date filters', function () {
  const ads = [
    { id: 'all', title: 't', cta: 'c', url: 'https://example.com' },
    { id: 'ar', title: 't', cta: 'c', url: 'https://example.com', languages: ['ar'] },
    { id: 'en', title: 't', cta: 'c', url: 'https://example.com', languages: ['en'] },
    { id: 'old', title: 't', cta: 'c', url: 'https://example.com', endDate: '2026-01-01' },
    { id: 'today', title: 't', cta: 'c', url: 'https://example.com', endDate: '2026-10-25' }
  ];
  const ids = function (list) {
    return list.map(function (ad) {
      return ad.id;
    }).join(',');
  };
  assertEqual(ids(filterAds(ads, 'ar', '2026-10-25')), 'all,ar,today', 'Arabic, and the last day still counts');
  assertEqual(ids(filterAds(ads, 'en_GB', '2026-10-25')), 'all,en,today', '"en" also matches en_GB');
  assertEqual(ids(filterAds(ads, 'en', '2026-10-26')), 'all,en', 'ended ads are removed');
});

test('Ads: never the same ad twice in a row', function () {
  const ads = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  for (let i = 0; i < 10; i++) {
    const value = i / 10;
    assertEqual(chooseAd(ads, 'b', function () { return value; }).id !== 'b', true, 'random value ' + value);
  }
  assertEqual(chooseAd([{ id: 'only' }], 'only').id, 'only', 'a single ad can repeat');
  assertEqual(chooseAd([], null), null, 'no ads');
});

test('Ads: our own cards are not shown again after a click', function () {
  const ids = function (list) {
    return list.map(function (ad) {
      return ad.id;
    }).join(',');
  };
  const ownAndSponsored = [{ id: 'star', sponsored: false }, { id: 'review', sponsored: false }, { id: 'paid' }];
  assertEqual(ids(removeClickedAds(ownAndSponsored, ['star'])), 'review,paid', 'a clicked own card is not shown again');
  assertEqual(ids(removeClickedAds(ownAndSponsored, ['paid'])), 'star,review,paid', 'sponsored ads stay after a click');
  assertEqual(ids(removeClickedAds(ownAndSponsored, null)), 'star,review,paid', 'nothing clicked yet');
});

// ---------------------------------------------------------------------------
// shared/reviews.js
// ---------------------------------------------------------------------------

test('Reviews: site language and form link', function () {
  assertEqual(reviewSiteLanguage('ar'), 'ar');
  assertEqual(reviewSiteLanguage('tr'), 'tr');
  assertEqual(reviewSiteLanguage('en_GB'), 'en');
  assertEqual(reviewSiteLanguage('de'), 'en', 'not on the site → English');
  assertEqual(reviewSiteLanguage(undefined), 'en');
  assertEqual(reviewFormUrl('ar'), REVIEWS_SITE + '/ar/projects/job-application-tracker#reviews');
  assertEqual(reviewFormUrl('ja'), REVIEWS_SITE + '/en/projects/job-application-tracker#reviews');
});

test('Reviews: initials (one letter for Arabic names)', function () {
  assertEqual(reviewInitials('Ahmed Hassan'), 'AH');
  assertEqual(reviewInitials('  maria  de la cruz '), 'MC', 'first and last name');
  assertEqual(reviewInitials('Cher'), 'C');
  assertEqual(reviewInitials('أحمد حسن'), 'أ', 'Arabic: only the first letter');
  assertEqual(reviewInitials('Ömer Çelik'), 'ÖÇ');
  assertEqual(reviewInitials(''), '?');
});

test('Reviews: which text to show, and when it is a translation', function () {
  const review = { message: 'Original EN', locale: 'en', translations: { ar: 'نص عربي', tr: 'Türkçe metin' } };
  assertEqual(pickReviewText(review, 'en').translated, false, 'same language → original');
  assertEqual(pickReviewText(review, 'en_GB').text, 'Original EN', 'en_GB is English');
  assertEqual(pickReviewText(review, 'ar').text, 'نص عربي');
  assertEqual(pickReviewText(review, 'ar').translated, true);
  assertEqual(pickReviewText(review, 'de').text, 'Original EN', 'no de, no en translation → original');
  assertEqual(pickReviewText(review, 'de').translated, false);

  const arabic = { message: 'رائعة', locale: 'ar', translations: { en: 'Great' } };
  assertEqual(pickReviewText(arabic, 'fr').text, 'Great', 'falls back to the English translation');
  assertEqual(pickReviewText(arabic, 'fr').lang, 'en');
  assertEqual(pickReviewText(arabic, 'tr').text, 'Great', 'partial translations');
  assertEqual(pickReviewText({ message: 'x', locale: 'tr' }, 'ar').text, 'x', 'no translations at all');
});

test('Reviews: only safe avatar addresses', function () {
  assertEqual(reviewAvatarSrc('data:image/webp;base64,UklGRg=='), 'data:image/webp;base64,UklGRg==');
  assertEqual(reviewAvatarSrc('https://example.com/a.png'), 'https://example.com/a.png');
  assertEqual(reviewAvatarSrc('http://example.com/a.png'), null, 'plain http from another site');
  assertEqual(reviewAvatarSrc('data:image/svg+xml;base64,PHN2Zz4='), null, 'no SVG');
  assertEqual(reviewAvatarSrc('data:text/html;base64,PGI+'), null);
  assertEqual(reviewAvatarSrc('javascript:alert(1)'), null);
  assertEqual(reviewAvatarSrc(42), null);
});

test('Reviews: pages of reviews', function () {
  assertEqual(JSON.stringify(reviewPage(7, 0, 3)), JSON.stringify({ page: 0, pages: 3, start: 0, end: 3 }));
  assertEqual(JSON.stringify(reviewPage(7, 2, 3)), JSON.stringify({ page: 2, pages: 3, start: 6, end: 7 }), 'last page is shorter');
  assertEqual(reviewPage(7, 9, 3).page, 2, 'too far → last page');
  assertEqual(reviewPage(7, -1, 3).page, 0, 'negative → first page');
  assertEqual(reviewPage(4, 2, 3).page, 1, 'fewer reviews than before → still a real page');
  assertEqual(JSON.stringify(reviewPage(3, 0, 3)), JSON.stringify({ page: 0, pages: 1, start: 0, end: 3 }), 'exactly one page');
  assertEqual(JSON.stringify(reviewPage(0, 0, 3)), JSON.stringify({ page: 0, pages: 1, start: 0, end: 0 }), 'no reviews');
  assertEqual(reviewPage(5, NaN, 3).page, 0, 'broken page number');
  assertEqual(reviewPage(5, 0, 0).pages, 5, 'broken page size → 1 per page');
});

test('Reviews: broken reviews are skipped, average is checked', function () {
  const data = cleanReviewsResponse({
    average: 4.5,
    count: 9,
    reviews: [
      { id: 'a', name: 'A B', rating: 5, message: 'Good', locale: 'en' },
      { id: 'b', name: 'C', rating: 4, message: 'Fine', locale: 'en', role: 42, translations: { ar: 7, tr: 'İyi' } },
      { id: 'c', name: '', rating: 5, message: 'no name' },
      { id: 'd', name: 'D', rating: 9, message: 'bad rating' },
      { id: 'e', name: 'E', rating: 3, message: '   ' },
      null
    ]
  });
  assertEqual(data.count, 2, 'only the 2 good reviews');
  assertEqual(data.average, 4.5);
  assertEqual(data.reviews[1].role, '', 'a role that is not text is dropped');
  assertEqual(JSON.stringify(data.reviews[1].translations), '{"tr":"İyi"}');
  assertEqual(cleanReviewsResponse({ average: null, reviews: [] }).average, null, 'no reviews → no average');
  assertEqual(cleanReviewsResponse({ average: null, reviews: [{ name: 'A', rating: 4, message: 'm' }] }).average, 4);
  assertEqual(cleanReviewsResponse('<html>'), null, 'not JSON data');
  assertEqual(cleanReviewsResponse({ reviews: 'x' }), null);
});

test('GitHub stars: count and 6-hour cache', function () {
  assertEqual(cleanStarCount({ stargazers_count: 4 }), 4);
  assertEqual(cleanStarCount({ stargazers_count: 0 }), 0);
  assertEqual(cleanStarCount({ stargazers_count: '4' }), null, 'text is not a count');
  assertEqual(cleanStarCount({ stargazers_count: -1 }), null);
  assertEqual(cleanStarCount(null), null);

  const now = Date.now();
  const hour = 60 * 60 * 1000;
  assertEqual(savedStarsAreFresh({ count: 4, checkedAt: now - hour }, now), true, '1 hour old');
  assertEqual(savedStarsAreFresh({ count: 4, checkedAt: now - 7 * hour }, now), false, '7 hours old');
  assertEqual(savedStarsAreFresh({ count: 4, checkedAt: now + hour }, now), false, 'from the future');
  assertEqual(savedStarsAreFresh({ count: 'x', checkedAt: now }, now), false);
  assertEqual(savedStarsAreFresh(null, now), false);
});

test('GitHub stars: asks GitHub only when needed, old count when offline', async function () {
  const realFetch = window.fetch;
  let calls = 0;
  let answer = function () {
    return new Response(JSON.stringify({ stargazers_count: 12 }), { status: 200 });
  };
  window.fetch = async function (url, options) {
    calls++;
    assertEqual(url, 'https://api.github.com/repos/' + GITHUB_REPO);
    assertEqual(options.credentials, 'omit', 'no cookies');
    return answer();
  };
  try {
    await chrome.storage.local.remove(GITHUB_STARS_KEY);
    assertEqual(await loadGithubStars(), 12, 'first time: from GitHub');
    assertEqual(await loadGithubStars(), 12, 'second time: saved');
    assertEqual(calls, 1, 'GitHub was asked only once');

    // 7 hours later, offline: the old number is still shown.
    await chrome.storage.local.set({ [GITHUB_STARS_KEY]: { count: 12, checkedAt: Date.now() - 7 * 60 * 60 * 1000 } });
    answer = function () {
      throw new TypeError('Failed to fetch');
    };
    assertEqual(await loadGithubStars(), 12, 'offline: old count');

    // Offline and nothing saved: no number.
    await chrome.storage.local.remove(GITHUB_STARS_KEY);
    assertEqual(await loadGithubStars(), null, 'offline, nothing saved');
  } finally {
    window.fetch = realFetch;
    await chrome.storage.local.remove(GITHUB_STARS_KEY);
  }
});

test('GitHub stars: the button, with and without a count', function () {
  const link = h('a', { id: 'githubStarsLink' });
  const section = h('section', null, link, h('p', { id: 'reviewsSummary' }), h('a', { id: 'reviewsAddLink' }), h('ul', { id: 'reviewsList' }));
  const saved = { section: Reviews.section, data: Reviews.data, stars: Reviews.stars };
  try {
    Reviews.section = section;
    Reviews.data = null;
    Reviews.stars = 4;
    renderReviews();
    assertEqual(link.href, GITHUB_REPO_URL);
    assertEqual(link.querySelector('.btn-count').textContent, new Intl.NumberFormat(I18n.locale(), { notation: 'compact' }).format(4));

    Reviews.stars = null;
    renderReviews();
    assertEqual(link.querySelector('.btn-count'), null, 'no count: the button alone');
    assertEqual(link.href, GITHUB_REPO_URL);
  } finally {
    Reviews.section = saved.section;
    Reviews.data = saved.data;
    Reviews.stars = saved.stars;
  }
});

test('Reviews: the add button shows the number of reviews', function () {
  const add = h('a', { id: 'reviewsAddLink' });
  const section = h('section', null, h('p', { id: 'reviewsSummary' }), add, h('ul', { id: 'reviewsList' }), h('nav', { id: 'reviewsPager' }));
  const saved = { section: Reviews.section, data: Reviews.data };
  try {
    Reviews.section = section;
    Reviews.data = null;
    renderReviews();
    assertEqual(add.querySelector('.btn-count'), null, 'offline: the button alone');
    assertEqual(add.querySelector('.reviews-add-label').textContent, t('reviewsAdd'));

    Reviews.data = cleanReviewsResponse({ average: 5, reviews: [{ id: 'a', name: 'A', rating: 5, message: 'Hi', locale: 'en' }, { id: 'b', name: 'B', rating: 5, message: 'Yo', locale: 'en' }] });
    renderReviews();
    assertEqual(add.querySelector('.btn-count').textContent, new Intl.NumberFormat(I18n.locale(), { notation: 'compact' }).format(2));
    assertEqual(add.querySelector('.visually-hidden').textContent, ' (' + tCount('reviewsCount', 2) + ')');
  } finally {
    Reviews.section = saved.section;
    Reviews.data = saved.data;
  }
});

test('Reviews: pager with many reviews', function () {
  const list = h('ul', { id: 'reviewsList' });
  const pager = h('nav', { id: 'reviewsPager' });
  const section = h('section', null, h('p', { id: 'reviewsSummary' }), h('a', { id: 'reviewsAddLink' }), list, pager);
  const saved = { section: Reviews.section, data: Reviews.data, page: Reviews.page };
  const many = [];
  for (let i = 0; i < REVIEWS_PER_PAGE * 2 + 1; i++) {
    many.push({ id: 'r' + i, name: 'Name ' + i, rating: 5, message: 'Text ' + i, locale: 'en' });
  }
  try {
    Reviews.section = section;
    Reviews.data = cleanReviewsResponse({ average: 5, reviews: many });
    Reviews.page = 0;
    renderReviews();
    assertEqual(list.children.length, REVIEWS_PER_PAGE, 'one page of cards');
    assertEqual(pager.hidden, false);
    const [prev, next] = pager.querySelectorAll('button');
    assertEqual(prev.disabled, true, 'first page: no previous');
    assertEqual(next.disabled, false);

    // The buttons are drawn again after each click, so find "next" again each time.
    next.click();
    pager.querySelector('[data-step="1"]').click();
    assertEqual(Reviews.page, 2, 'last page');
    assertEqual(list.children.length, 1, 'the last page has the rest');
    assertEqual(list.querySelector('.review-text').textContent, 'Text ' + (REVIEWS_PER_PAGE * 2));
    assertEqual(pager.querySelector('[data-step="1"]').disabled, true, 'last page: no next');
    assertEqual(pager.querySelector('.reviews-page').getAttribute('aria-label'), t('reviewsPageOf', [3, 3]));

    // Fewer reviews later: the page stays real, and one page has no pager.
    Reviews.data = cleanReviewsResponse({ average: 5, reviews: many.slice(0, 2) });
    renderReviews();
    assertEqual(Reviews.page, 0);
    assertEqual(list.children.length, 2);
    assertEqual(pager.hidden, true, 'one page: no pager');
  } finally {
    Reviews.section = saved.section;
    Reviews.data = saved.data;
    Reviews.page = saved.page;
  }
});

test('Reviews: text from the public is never read as HTML', function () {
  const section = h('section', null,
    h('p', { id: 'reviewsSummary' }),
    h('a', { id: 'reviewsAddLink' }),
    h('ul', { id: 'reviewsList' }),
    h('nav', { id: 'reviewsPager' })
  );
  const saved = { section: Reviews.section, data: Reviews.data };
  Reviews.section = section;
  Reviews.data = cleanReviewsResponse({
    average: 5,
    reviews: [{ id: 'x', name: '<img src=x onerror=alert(1)>', role: '<b>r</b>', rating: 5, message: '<script>alert(1)</script>', locale: 'en' }]
  });
  try {
    renderReviews();
    const list = section.querySelector('#reviewsList');
    assertEqual(list.hidden, false);
    assertEqual(list.querySelectorAll('script, b, img[onerror]').length, 0, 'no elements from the review text');
    assertEqual(list.querySelector('.review-text').textContent, '<script>alert(1)</script>');
    assertEqual(list.querySelector('.review-author').textContent, '<img src=x onerror=alert(1)>');
    assertEqual(list.querySelector('.review-role').textContent, '<b>r</b>');
    assertEqual(list.querySelector('.review-text').getAttribute('dir'), 'auto');
    assertEqual(section.querySelector('#reviewsAddLink').href.endsWith('#reviews'), true);

    // Offline: no list, but the link is still there.
    Reviews.data = null;
    renderReviews();
    assertEqual(list.hidden, true);
    assertEqual(section.querySelector('#reviewsSummary').hidden, true);
    assertEqual(section.querySelector('#reviewsAddLink').href.endsWith('#reviews'), true);
  } finally {
    Reviews.section = saved.section;
    Reviews.data = saved.data;
  }
});

// ---------------------------------------------------------------------------
// Run all tests and show the results
// ---------------------------------------------------------------------------

async function runTests() {
  const list = document.getElementById('results');
  let passed = 0;

  for (const t of tests) {
    try {
      await t.fn();
      passed++;
      list.appendChild(h('li', { class: 'pass' }, 'PASS  ' + t.name));
    } catch (error) {
      list.appendChild(
        h('li', { class: 'fail' }, 'FAIL  ' + t.name, h('span', { class: 'error', text: error.message }))
      );
    }
  }

  const summary = document.getElementById('summary');
  summary.textContent = passed + ' / ' + tests.length + ' tests passed';
  summary.className = passed === tests.length ? 'pass' : 'fail';
}

runTests();
