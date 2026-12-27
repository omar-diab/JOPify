# Privacy Policy

**JOPify – Job Application Tracker** · Last updated: 27 December 2026

JOPify is a Chrome extension that helps you save and track your job applications. It was built to respect your privacy.

## The short version

**Your job data stays on your computer.** It is never sent to us or to anyone else.
The extension connects to only three places: **Dodo Payments**, only for the optional Premium plan, **omardiab.vercel.app**, to show public user reviews in the dashboard, and **GitHub**, to show how many stars the project has. None of them receives your jobs or anything about you.

## What the extension stores

The extension saves the jobs you choose to save: job title, company, location, link, status, notes and dates.

- This data is saved **only** in `chrome.storage.local`, inside your own Chrome browser, on your computer.
- It is **never sent** to us, to Dodo Payments, or to anyone else.
- Your language choice, your Premium status and your license key are also saved on your computer.

## What the extension does NOT do

- No analytics, no tracking, no ad networks, no cookies.
- Your job data is never sold, shared or sent over the internet.
- No remote code is loaded. All code is inside the extension.

## When a web page is read

The extension reads a page **only when you click its icon**, and only the tab you are looking at. It looks for the job title, company and location on that page, and shows them to you in the popup. Nothing is saved until you click **Save job**.

## "Star on GitHub" and "Write a review" cards

There are no ads. Inside the extension's popup and dashboard only (never on websites you visit), a small card marked **"From the developer"** may ask you to star the project on GitHub or to write a review on the Chrome Web Store.

- The cards are **built into the extension**. No ad network is used, and no code is loaded from the internet.
- **We track nothing:** we don't count views or clicks, and nothing about you or your jobs is sent to us.
- On your computer only, the extension remembers **the id of the last card shown** (to show a different one next time) and **which cards you already clicked** (so it does not ask again).
- If you click a card, GitHub or the Chrome Web Store opens in a new tab. **Those websites have their own privacy policies**, and we don't control them.

## User reviews in the dashboard

The dashboard shows reviews that other users wrote about the extension. They come from the developer's website, **[omardiab.vercel.app](https://omardiab.vercel.app)**.

- When you open the dashboard, the extension **downloads** the public list of reviews with one simple request: `GET https://omardiab.vercel.app/api/reviews/job-application-tracker`.
- **It sends no user data.** The request contains no jobs, no notes, no license key, no ids and no cookies. Like every browser request, it reaches the server with your IP address, and Chrome adds the extension's public id as its origin.
- Offline or if the site is down, the reviews are simply hidden. Everything else works.
- **"Add your opinion"** opens the review form on the website in a new tab. Anything you type there goes to the website, only if you choose to send it, and is covered by that website's own policy.

## GitHub star count in the dashboard

Next to the reviews, the dashboard shows how many stars the project has on GitHub.

- The extension gets this number from GitHub's public API with one simple request: `GET https://api.github.com/repos/omar-diab/Job-Application-Tracker`. It sends **no user data, no ids and no cookies**. Like every browser request, it reaches GitHub with your IP address. See the [GitHub privacy statement](https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement).
- The number is saved on your computer and asked again **at most every 6 hours**.
- Clicking the button opens the project's GitHub page in a new tab.

## Premium and payments

Premium is optional. All the main features are free.

- Payments are handled by **[Dodo Payments](https://dodopayments.com)**, which acts as the merchant of record (it sells Premium for us and handles taxes).
- **We never see your card details.** You type them on Dodo's secure payment page.
- Dodo Payments stores **the email address and payment details you give them**, to process the purchase and to send you your **license key**. See the [Dodo Payments privacy policy](https://dodopayments.com/privacy-policy).
- To check your license key, the extension talks to Dodo Payments (`dodopayments.com`):
  - when you enter your license key,
  - at most once every 12 hours after that, to know if your subscription is still active,
  - and when you remove the license from your computer.
- These requests contain **only your license key and a random activation id**. **They never contain your jobs, notes or any page you visited.**
- Your license key is saved only in `chrome.storage.local` on your computer.

## Permissions

| Permission | Why it is needed |
| --- | --- |
| `storage` | To save your jobs and settings on your computer. |
| `activeTab` | To read the current tab, only after you click the extension icon. |
| `scripting` | To run the small page reader in that tab and find the job details. |

The extension does **not** ask for access to all websites, your browsing history or your downloads.

## CSV export

When you click **Export CSV**, the file is created on your computer and saved like any normal download. It is not uploaded anywhere.

## Deleting your data

- Delete one job with the **Delete** button in the dashboard.
- **Uninstalling the extension deletes all saved data** from your browser.
- To delete your purchase data at Dodo Payments, contact Dodo Payments.

## Changes to this policy

If this policy changes, the new version will be published in this file with a new date.

## Contact

Questions? Open an issue on [GitHub](https://github.com/omar-diab/job-application-tracker/issues).
