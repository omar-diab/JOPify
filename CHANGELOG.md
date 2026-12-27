# Changelog

All notable changes to this project are listed in this file.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project uses [Semantic Versioning](https://semver.org/).

## [Unreleased] (planned: 1.1.0)

### Added

- **Premium** (optional): monthly or yearly plan with Dodo Payments and license keys. Removes the sponsored cards and the "Remove ads" link opens it. All current features stay free.
- **Reviews** in the dashboard: public user reviews from omardiab.vercel.app, with the average rating, translations ("See original" to read the real text) and an "Add your opinion" button with the number of reviews. Shows 3 reviews at a time, with ‹ › page buttons when there are more. Only downloads the reviews: no user data is sent. Hidden when offline.
- **GitHub stars** button next to the reviews, with the project's star count (from GitHub's public API, checked at most every 6 hours).

### Changed

- **New name: JOPify.** The dashboard, popup and tab title say "JOPify". In Chrome and the Web Store it is "JOPify – Job Application Tracker" (the second part in each language). The job count under the name is gone (the "All" filter shows it).
- **Dashboard layout**: on wide screens (1300px+), the reviews are a side panel next to the jobs (9 of 12 columns for the jobs, 3 for the reviews), on the left in Arabic. The table becomes cards whenever its column is too narrow, so it is never cut off.
- **Toolbar**: Export CSV and + Add job moved from the top bar to the right of the search field, and the filter chips are on their own line right above the table. The sponsored card is no longer shown in the dashboard.
- **Row actions**: View (eye), Edit (pencil) and Delete (trash) are icon buttons. View opens all the details of a job, with the full notes.
- **Colors**: Saved is teal (it was gray). Applied, Interview, Offer, Rejected and Follow up chips get a red count badge when they have jobs.
- **Follow-up**: the orange banner is gone. The "⏰ Follow up" filter chip now has the orange background, and its tooltip says how many applications need a follow-up.

## [1.0.0] - 2026-10-25

First public release.

### Added

- **Popup**: reads the job title, company, location and link from the current page.
  - LinkedIn and Indeed (all countries) support.
  - Any site with `JobPosting` JSON-LD structured data.
  - Page title as a fallback, with a warning to check the fields.
- **Duplicate check**: links are normalized, so a job that is already saved is shown and updated instead of saved twice.
- **5 statuses** with their own colors: Saved, Applied, Interview, Offer, Rejected.
- **Dashboard** in a full tab:
  - Filter by status with counts, search, and 7 sort options.
  - Change the status from the list, edit, delete, and add jobs by hand.
  - "Maybe follow up" hint and banner for jobs "Applied" 7+ days ago.
  - Updates by itself when a job is saved in the popup.
  - Card view on small screens.
- **CSV export** that opens correctly in Excel (UTF-8 BOM, Arabic text, protection against formula injection).
- **Light and dark mode**, following the system setting.
- **13 languages** (English, English UK, Arabic, German, Spanish, French, Indonesian, Portuguese (Brazil), Russian, Turkish, Hindi, Chinese (Simplified), Japanese), with a language picker in the dashboard, right-to-left layout for Arabic, and dates and sorting in the chosen language.
- **Arabic and right-to-left text** in all fields.
- **Styled dropdown menus** that open below the field, in the app's colors.
- **Sponsored cards**: the extension is free for everyone and shows one small card in the dashboard and one line in the popup, clearly labeled "Sponsored". Built into the extension (`shared/ads.json`), no ad network, no tracking. Never shown on websites.
- **Privacy**: data saved only in `chrome.storage.local`, only 3 permissions (`storage`, `activeTab`, `scripting`).
- Developer tools: icon maker, test pages for `core.js` and `extractor.js`, and checks for translations and ads (`tools/check-locales.js`, `tools/check-ads.js`), also run by GitHub Actions.

[1.0.0]: https://github.com/omar-diab/job-application-tracker/releases/tag/v1.0.0
