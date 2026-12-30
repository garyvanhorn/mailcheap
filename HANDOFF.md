# HANDOFF: mailto:bot (repo mailcheap)

mailto:bot is Gary's fork of MailCheap, the open source newsletter app (AGPL-3.0). It runs at app.mailtobot.io
(Vercel project `mailtobot`, team GVX Digital) and sends MachinaTechnica. Read `AGENTS.md` before changing code.
Upstream is `marclou/mailcheap`; this fork is `garyvanhorn/mailcheap`, default branch `main`.

## Now
- Dec 30: open PR #20 from `claude/next-2026-12-30`, "Show on Contacts when confirmation emails are slowed down". While fewer than 10% of at least 30 people asked to confirm in 7 days did (the brake from #18), Contacts shows a notice at the top with a link to the pending contacts, and the "Bounces or complaints are high" warning says the emails are already slowed down. When the brake holds an email back hasn't changed. Help center: newsletters and deliverability articles. Lint, build and the full `npm test` (1238, with `mongod`) pass. No migrations, indexes or new env vars. Not merged, not deployed.
- Dec 23, 17:36 ET: `main` (#17 and #18, `a125c9e`) is live at app.mailtobot.io: Vercel deployed each merge on its own (deployment `mailtobot-vmx7qx0dx`; #17 was `mailtobot-jehz5r4l2`). No migrations or new indexes. Checked live: `/signin` and `/help` load (200), `/api/v1/contacts` answers 401 without a key, and the newsletters help article has the brake text. No signups or emails sent. Rollback to the version before both PRs: `vercel rollback https://mailtobot-frie43usx-gvx-digital.vercel.app --scope gvx-digital`.
- Dec 23: PR #17 (signup abuse named in the "Bounces or complaints are high" warning) merged into `main`. When at least half of the 7-day bounces and complaints come from confirmation emails (`isSignupAbuse`, `lib/account-health.js`), the warning says a script may be signing up strangers and links to `/contacts?status=pending`. Help center: deliverability article. Full `npm test` and lint pass (fixed one unscoped query in its new test). Deployed.
- Dec 1: the Nov 29 "bounces or complaints are high" warning is signup abuse, not a bad import. Scripts post strangers' addresses to machinatechnica.com's `/api/waitlist`, which forwards them with the signups-only key. Since Nov 27 that's 259 pending `waitlist` contacts (77, 45, 55, 42, then 37 on Dec 1), each mailed a confirmation. The waitlist key was last used about an hour before the check, so it's still going on. Admin, last 7 days: about 315 emails, 8 hard bounces (2.54%) and 1 spam complaint (0.317%). All 9 are pending `waitlist` contacts added through the API from machinatechnica.com (the Worker's form endpoint), not an import: no contact came from an import, and all 268 came in that way. Each got one confirmation. Campaigns: 0.00% bounced (Overview, 30 days).
- The 8 bounces and the complaint were already on the account's suppression list (`lib/email-events.js` `suppress()`), and campaign, confirmation and welcome sends all skip suppressed addresses: nothing mails them again. No reminders go to pending contacts. Contacts still shows them as Pending (0 bounced), because the status change from a bounce or complaint leaves out `pending`. No soft bounces show in the dashboard.
- Dec 2, about 11:45 UTC: the "machinatechnica.com waitlist" key is revoked (Gary's OK), and the API keys page shows it as Revoked. Checked at 11:48 UTC: still 269 contacts, the newest from 03:37 UTC, so nothing new since. The MachinaTechnica sign-up form fails until the repair under Next. Pending contacts get one confirmation and nothing more (no reminders, campaigns go to active contacts only), so the 259 fake signups get no more mail and needed no suppressing. No contacts deleted, no deploy.
- Dec 2, 18:52 UTC: PR #11 (Gmail delay detection on Resend) is merged into `main` as `b7866f9` (squash, GitHub-signed) and deployed to app.mailtobot.io. Checked after the deploy: the dashboard loads (Transmission 005 still scheduled for Dec 4, 9:15 AM), the API answers (401 without a key), and there were no error logs in the 30 minutes after. Its previews had been blocked only because the branch's tip commits were unsigned. Full `npm test` (1225), `tests/resend.test.mjs` (16) and lint pass.
- How PR #11 works: when Gmail delays at least 20 of one send's emails in an hour, and at least one in ten of its Gmail emails (`GMAIL_DELAYS` in `lib/config.js`), Cloud backs the newsletter off and a self-hosted server like app.mailtobot.io emails the owner once a day per send ("Gmail is holding back a send"). Full `npm test` (1225 tests, with `mongod`) and lint pass; Nov 30 added the missing `gmail-delays` entry in `lib/alert-kinds.js`.
- Dec 11: `next` upgraded 16.4.1 -> 16.4.6 (PR #14, merged), so local `npm run build` passes its security check again.
- Dec 11: PRs #12 (delayed emails on a campaign's report), #13 (source link, README, SECURITY.md point at the fork), #14 (next 16.4.6) and #15 (pending contacts whose confirmation bounces show as bounced or complained) are merged into `main`. Checked: lint and the full `npm test` (1225+) pass and the Vercel preview of each passed; production deploys of `main` not checked.
- Dec 23: PR #18 merged into `main`, "Slow confirmation emails when almost nobody confirms". The November signup abuse ran at about 50 confirmations a day, far under the only cap there was (per 10 minutes). Now a newsletter where fewer than 10% of at least 30 people asked to confirm in 7 days did sends 10 confirmation emails a day until more confirm, and its owner gets an email (`lib/confirmation-brake.js`, `CONFIRMATION_BRAKE` in `lib/config.js`). Signups are still saved, as pending. Deleting the fake contacts lifts it. Lint, build and the full `npm test` (1234, with `mongod`) pass. Deployed. Assumed 10% of at least 30 people and 10 emails a day (`CONFIRMATION_BRAKE`, `lib/config.js`); while it's on, real people past the day's 10 get no confirmation email unless they sign up again later. Deployed.
- PR #10 merged Nov 4 (`c862205`): #9's changes are on `main`.
- Sending goes through Resend (`EMAIL_PROVIDER=resend`). Amazon SES production access was denied on Nov 1, 2026: don't reapply. The SES code path stays in the code.
- Transmission 001 went out on Oct 29 from app.mailtobot.io (MachinaTechnica's newsletter). Its design is Midnight with custom colors: don't reset it.
- The dark email template is checked in Gmail web and Gmail iOS only; Outlook, Yahoo, Apple Mail, Gmail Android and iCloud are untested.

## Needs Gary
- Review and merge the Dec 30 PR (a draft): https://github.com/garyvanhorn/mailcheap/pull/20
- Assumed the notice shows for as long as the newsletter is slowed down, not only once the day's 10 emails are used up; say if you want otherwise.
- Decide what to do with the 259 pending `waitlist` contacts (bot signups, a few may be real). They get no more mail unless submitted again.
- Add a database name to `MONGODB_URI` in Vercel (check: may already be done).

## Next
- A GitHub Actions workflow running lint and `npm test` on pull requests (there is none). Scheduled cloud runs can run the full suite themselves with `mongod` from conda-forge (see Reference).
- Signups the brake held back get no confirmation email later, even once it lifts: a way to send it to the real ones from Contacts would help.
- Upstream the signup-abuse hint to `marclou/mailcheap` if it proves useful (Gary's call).
- Repair the MachinaTechnica waitlist form (the Chief of Staff starts it in `~/Code/machinatechnica`): add Cloudflare Turnstile to the form and check it in the Worker for JSON posts too (the honeypot only catches the HTML form), make a new signups-only key on https://app.mailtobot.io/api-keys, and set it with `npx wrangler secret put MAILCHEAP_API_KEY`. Gary deploys.
- The 7-day bounce rate drops as the Nov 27–Dec 1 sends age out, but only once new bot signups stop.
- After Transmission 005 (Dec 4): check Vercel logs for `[alert] ... Gmail is holding back a send` to see whether the threshold is right.
- Fork cosmetics left: a mailto:bot favicon. (README, SECURITY.md and the source link now point at the fork, PR #13.)
- Dark email: test in Outlook and Yahoo only if Gary sets up inboxes there.

## Reference
- Vercel blocks deployments of commits GitHub can't verify ("commit signature couldn't be verified"). Local commits here aren't signed: land changes through GitHub-signed commits (the GitHub API's `createCommitOnBranch`, or a squash merge), or set up a signing key.
- Tests: `npm test` (Node 22+). Lint: `npm run lint`.
- `mongod` in a cloud session: MongoDB's own download hosts are blocked, but conda-forge isn't. Get `micromamba` from conda.anaconda.org, run `micromamba create -n mongo -c conda-forge --override-channels mongodb=8.0`, and set `MONGOD_PATH` to that environment's `bin/mongod`.
- Env var names only (values are Gary's): `MONGODB_URI`, `EMAIL_PROVIDER`, `RESEND_API_KEY`, `RESEND_WEBHOOK_SECRET`, `SENDING_ENABLED`, plus the AWS SES variables.
- Sign-in is by a code emailed to Gary. An agent never types the code.
- MachinaTechnica's notes on this app: `~/Code/machinatechnica/docs/HANDOFF.md` (read only from here).
