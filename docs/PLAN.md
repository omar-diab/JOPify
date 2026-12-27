# JOPify: plan

Last updated: 27 December 2026.

This file is the plan for the next work sessions. **Start every new chat by reading it.**
Mark a task done with `[x]` when it is finished.

---

## 0. Where we stopped (read first)

### The state of the code

- **Main working branch: `start-fresh`** (on GitHub). All work goes here from now on.
  Everything up to 27 December is committed and pushed there (commit `b8de7f2`).
  `main` still has the store version 1.0.0; the old local branch `feature/reviews-section` is not needed.
- `manifest.json` says version `1.1.0`. The store has `1.0.0`. Decide the next version number when it ships.
- All checks pass: `node tools/check-locales.js` (13 languages), `node tools/check-ads.js` and `tools/test-core.html` (41 tests).

### What was done on 27 December

- **New name: JOPify.** It shows in the header, popup and tab titles. The store name is
  "JOPify – Job Application Tracker", with the second part translated. The job count under the name was removed.
- **Layout:** on screens 1300px and wider, reviews are a side panel (jobs 9 columns, reviews 3).
  RTL works. The table turns into cards when its column is narrow (a container query).
- **Toolbar:** search, sort, Export CSV (green, with an icon) and + Add job are on one row, with the filter chips under them.
- **Filter chips:** Applied, Interview, Offer, Rejected and Follow up have a colored background and a red count badge.
  The orange follow-up banner was removed.
- **Status colors:** Saved is now teal (it was gray).
- **Rows:** icon buttons for View (blue eye), Edit (amber pencil) and Delete (red trash).
  View opens a read-only details window with the full notes.
- **Animations:** a "Saved ✓" popup after saving, an "Are you sure?" window before deleting, and a "Deleted" popup after.
- **Reviews:** "Add your opinion" shows an icon and the review count. Reviews are paged, 3 at a time (`REVIEWS_PER_PAGE`).
  The reviewer's job title is on its own line.
- **Language picker:** flag + short code ("🇬🇧 EN"). The menu shows the flag + full name.
- **Notes field:** cannot be resized.
- **Premium is OFF** for v1: `PREMIUM_ENABLED = false` in `shared/premium.js`.
  This hides the Go Premium button, the popup link, the "Remove ads" links and the Premium ad.
  The new Free / Pro / Max plans window is built and waits behind this switch.
- The "From the developer" card is no longer shown in the dashboard. The big sponsored window
  (every minute) and the popup's sponsored line still show.

### Things on this computer (not in git)

- **Icon ideas:** `~/Downloads/JOPify-icons/`. There are 6 robot mascot ideas, each with 16/48/128/512 px PNG
  and an SVG. Open `compare-all.html` there to compare them.
- The local preview servers were only for testing. They are gone after a restart: a new chat
  can make a new one (serve the folder, fake `chrome.storage`).

### Questions still open

- [ ] "Remove the word plan": which one? The window title "Choose your plan", or the Free card button "Your plan"?
- [ ] Arabic uses the 🇸🇦 flag in the language picker. Keep it, or choose another?
- [ ] Windows does not draw flag emojis (it shows letters like "GB"). Switch to small flag images?
- [ ] Teal for "Saved" is close to green ("Offer"). Keep it, or use yellow or pink?
- [ ] Store name: keep "JOPify – Job Application Tracker", or only "JOPify"?
- [x] The GitHub repo is now `omar-diab/JOPify` (renamed 27 December). All links in the code and docs point there.
- [x] New store screenshots and a promo tile are in `docs/store/` (27 December). `docs/store/LISTING.md` has the store description to paste.

---

## 1. FIRST TASK: commit today's work

- [x] Commit everything to the new branch `start-fresh` and push it (27 December, `b8de7f2`).
- [ ] Try the extension in Chrome from `start-fresh` (load unpacked, then reload) and check it all works.
- [ ] Decide later how `start-fresh` goes back into `main` (a pull request, or making it the default branch on GitHub).

---

## 2. Notes and decisions to make BEFORE the big work

### Task 2.1: a new logo, with the mascot "Jope"

Goal: one logo the app can keep for years. The same character is used later as **Jope**,
the friendly AI buddy ("Ask Jope") who helps you find work.

- [x] The old 6 robot ideas were deleted. 8 new "work" ideas are in `~/Downloads/JOPify-logos/compare.html`.
- [x] Decided (27 December): **#8 "Work ID badge" in Ocean blue**. The whole app now uses Ocean blue too
      (`--primary` in `shared/base.css`).
- [ ] Write down the rules so the logo can be drawn again the same way:
  - [x] Main colors: Ocean blue gradient `#0ea5e9` to `#2563eb`, ink `#1d4ed8`. App buttons: `#2563eb`.
  - [x] Shape: rounded square, corner radius 28 of 128. A white ID card on a strap, with a person on it.
  - [x] Face: the person on the badge has two white eyes and a smile (at 16 px: 1-pixel eyes, a 4-pixel smile).
  - [ ] Jope mascot: the smiling badge person could become Jope later (not decided).
  - [x] It reads at 16 px: the 16 px icon is drawn pixel by pixel in `tools/make-icons.js`.
  - [ ] Versions: app icon, mascot alone (no background), a waving / happy / thinking face for Ask Jope.
- [x] Saved the SVG: `icons/source/logo.svg`.
- [x] Made the PNGs `icons/icon16.png`, `icon48.png`, `icon128.png` from `tools/make-icons.html`.
- [ ] Update the README images and the store images.

### Task 2.2: real ads for the free plan

**Decision (27 December): the first launch ships with NO paid ads**, so the launch is not late.
Only our own cards show ("From the developer"): **Star on GitHub** and **Write a review** (Chrome Web Store reviews page).
- A card the user clicked is never shown again (`ads.clicked` in storage).
- The big center window shows **every 30 seconds** (your choice; `SPOTLIGHT_INTERVAL_MS` in `shared/ads.js`), never on the first visit.
  Closing it brings it back 30 seconds later; only clicking its button stops that card. Watch the store reviews for complaints.
- In the popup line, our own cards have no label (so the title fits). Paid ads will always keep "Sponsored".
- The READMEs (all 12 languages) and PRIVACY.md now say "no ads".

**Coursera (Impact): declined and blocked from reapplying.** The Impact account still exists and can apply to other brands.
Before applying again anywhere: make a small JOPify website (GitHub Pages) to use as the "property".
Chrome Web Store rule since June 2025: affiliate programs must be disclosed in the extension, the store listing and before install.

Rules we must follow (Chrome Web Store):
- Ads only inside our own pages (popup and dashboard). **Never on other websites.**
- Ads must be clearly marked ("Sponsored"). This already works.
- **No remote code.** Ad network scripts (like Google AdSense) are not allowed in the extension.
  Only **data** (text, image, link) may come from a server.
- The privacy policy must say what is sent (for example clicks).

Ways to get real ads (pick one or more):
- [ ] **Affiliate links** (easiest to start): job sites, resume builders, interview courses, LinkedIn Premium and so on.
      We earn when someone signs up. No server needed: just put the links in `ads.json`.
- [ ] **Direct sponsors**: a company pays to show its card for a month. Needs a small page
      "Advertise in JOPify" with prices and the number of users.
- [ ] **Remote ads list**: put `ads.json` on our own server (for example on the portfolio site)
      so ads can change without a new extension version. The extension downloads the list (data only),
      and keeps the built-in list as a fallback when offline.

Steps:
- [ ] Choose the first partners or affiliate programs and sign up.
- [ ] Decide where the ads show: the popup line, the big window every minute (maybe too often?),
      and whether the dashboard card comes back.
- [ ] (Optional) Count views and clicks without tracking people: only totals, no user id.
- [ ] Update PRIVACY.md and the README "Is it free?" part.
- [ ] Later, when Premium comes back, "Remove ads" will be one of its reasons to buy.

---

## 3. Big project: accounts, sync, and the phone app

Idea: the user signs in with Google, the jobs sync online, and a phone app (Android and iPhone)
shows the jobs table for a quick check. In the dashboard, the place where "Go Premium" was gets
a **Download the app** button, and after sign-in it shows the **user's Google photo** (avatar).
Clicking the avatar opens a small menu (contents not decided yet).

### Main decisions (write the answers here)

- [ ] **Sign-in is optional.** Without it, everything stays on the computer like today (our privacy promise).
      Signing in = "turn on sync to see your jobs on your phone". (Recommended.)
- [ ] **Backend:** Firebase (Google sign-in + Firestore database, works offline) — recommended.
      Other choice: Supabase.
- [ ] **First phone version:** a mobile web app first (no store, no $99, works on Android and iPhone),
      then real store apps? Or store apps directly?
- [ ] **Store apps tool:** React Native (Expo) or Flutter: one code for both phones.
- [ ] Is sync free, or part of Pro later? (Servers cost money as users grow.)

### Phase A: backend

- [ ] Create a Firebase project (test and live).
- [ ] Turn on Google sign-in. Create the OAuth client for the extension id.
- [ ] Firestore data: `users/{uid}/jobs/{jobId}`, with the same fields as today
      (`id, title, company, location, url, notes, status, dateSaved, dateApplied, statusChangedAt, createdAt, updatedAt`).
- [ ] Security rules: a user can only read and write their own jobs.
- [ ] A way to delete the account and all its data (needed by the stores).

### Phase B: the extension

- [ ] Add a small build step (for example esbuild) to bundle the Firebase library.
      Today the extension is plain JS files with no build.
- [ ] Add the `identity` permission (Google sign-in in Chrome).
- [ ] Header: "Sign in with Google" button where Go Premium was. After sign-in: the avatar (Google photo).
- [ ] Avatar menu (decide the contents): name and email, sync status ("Synced 2 min ago"), sign out,
      delete my online data, download the app.
- [ ] Sync engine:
  - [ ] Local first: the extension keeps working offline. Changes upload when online.
  - [ ] Conflicts: the newer `updatedAt` wins.
  - [ ] Deletes: keep a "deleted" mark for a while so other devices also delete the job.
  - [ ] First sign-in: upload the jobs already on this computer (merge, no duplicates: links are already normalized).
- [ ] Translations for all new text (13 languages, `node tools/check-locales.js`).
- [ ] Tests for the merge logic in `tools/test-core.js`.

### Phase C: privacy and store paperwork

- [ ] Rewrite PRIVACY.md: what is stored online, where, how to delete it.
- [ ] Chrome Web Store: update the privacy and data disclosure (account info, job data).
- [ ] READMEs (`README.md` and every file in `readmes/`): explain sync and that it is optional.

### Phase D: the phone app

- [ ] (If chosen) Mobile web app first: Google sign-in, the jobs list with status colors, filters and search.
      Read only at first.
- [ ] Store apps (Expo or Flutter):
  - [ ] Same screens: sign-in, the jobs list, job details.
  - [ ] iPhone: add **Sign in with Apple** too (Apple usually requires it when Google sign-in is offered).
  - [ ] Apple developer account ($99/year) and Google Play account ($25 once).
  - [ ] App privacy forms in both stores, screenshots, icons (from Task 2.1).
  - [ ] Publish (Android first is easier).
- [ ] Later: edit jobs from the phone, and notifications ("follow up with Acme today").

### Phase E: the "Download the app" button

- [ ] While the apps are not in the stores: hide it, or show "Coming soon".
- [ ] When ready: links to Google Play and the App Store, and a QR code for the phone.

---

## 4. Later (parked)

- **Premium (Free / Pro / Max):** set `PREMIUM_ENABLED = true` in `shared/premium.js` when ready.
  - [ ] Final prices for Pro and Max (monthly and yearly).
  - [ ] Create the Max products in Dodo and put their product ids in `PREMIUM_PLANS`.
  - [ ] The final feature list for each plan (now English placeholders in `PLAN_FEATURES` in
        `dashboard/dashboard.js`), then translate it into the 13 languages.
  - [ ] Switch Dodo from `test` to `live` mode.
- **Ask Jope** (AI helper, the mascot from Task 2.1). Ideas: match jobs to the profile, write follow-up emails,
  remind about follow-ups.
- **Earlier v1 idea (not decided):** "manual mode" — the user opens a job, clicks the icon and fills the missing
  fields by hand, plus a small "Star on GitHub / Write a review" popup. Today the popup already reads the page
  automatically, so check whether this is still wanted.
