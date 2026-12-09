# HANDOFF: mailto:bot (repo mailcheap)

mailto:bot is Gary's fork of MailCheap, the open source newsletter app (AGPL-3.0). It runs at app.mailtobot.io
(Vercel project `mailtobot`, team GVX Digital) and sends MachinaTechnica. Read `AGENTS.md` before changing code.
Upstream is `marclou/mailcheap`; this fork is `garyvanhorn/mailcheap`, default branch `main`.

## Now
- Dec 9: PR #15 (https://github.com/garyvanhorn/mailcheap/pull/15, branch `claude/next-2026-12-09`) makes a hard bounce or spam complaint move a `pending` contact to bounced or complained (`contactStatusFrom` in `lib/email-event-rules.js`). Contacts then shows the bot signups whose confirmation bounced. It only changes the status shown, since those addresses were already suppressed. It applies to new events only, so the 9 from Nov 27 to Dec 1 stay Pending. The help center's Contacts article says this. Unit tests (32) and lint pass. The integration tests, including the new pending-contact case in `tests/resend.test.mjs`, need `mongod`, which this cloud container can't download, so they haven't run.
- Dec 1: the Nov 29 "bounces or complaints are high" warning is signup abuse, not a bad import. Scripts post strangers' addresses to machinatechnica.com's `/api/waitlist`, which forwards them with the signups-only key. Since Nov 27 that's 259 pending `waitlist` contacts (77, 45, 55, 42, then 37 on Dec 1), each mailed a confirmation. The waitlist key was last used about an hour before the check, so it's still going on. Admin, last 7 days: about 315 emails, 8 hard bounces (2.54%) and 1 spam complaint (0.317%). All 9 are pending `waitlist` contacts added through the API from machinatechnica.com (the Worker's form endpoint), not an import: no contact came from an import, and all 268 came in that way. Each got one confirmation. Campaigns: 0.00% bounced (Overview, 30 days).
- The 8 bounces and the complaint were already on the account's suppression list (`lib/email-events.js` `suppress()`), and campaign, confirmation and welcome sends all skip suppressed addresses: nothing mails them again. No reminders go to pending contacts. Contacts still shows them as Pending (0 bounced), because the status change from a bounce or complaint leaves out `pending`. No soft bounces show in the dashboard.
- Dec 2, about 11:45 UTC: the "machinatechnica.com waitlist" key is revoked (Gary's OK), and the API keys page shows it as Revoked. Checked at 11:48 UTC: still 269 contacts, the newest from 03:37 UTC, so nothing new since. The MachinaTechnica sign-up form fails until the repair under Next. Pending contacts get one confirmation and nothing more (no reminders, campaigns go to active contacts only), so the 259 fake signups get no more mail and needed no suppressing. No contacts deleted, no deploy.
- Dec 2, 18:52 UTC: PR #11 (Gmail delay detection on Resend) is merged into `main` as `b7866f9` (squash, GitHub-signed) and deployed to app.mailtobot.io. Checked after the deploy: the dashboard loads (Transmission 005 still scheduled for Dec 4, 9:15 AM), the API answers (401 without a key), and there were no error logs in the 30 minutes after. Its previews had been blocked only because the branch's tip commits were unsigned. Full `npm test` (1225), `tests/resend.test.mjs` (16) and lint pass.
- How PR #11 works: when Gmail delays at least 20 of one send's emails in an hour, and at least one in ten of its Gmail emails (`GMAIL_DELAYS` in `lib/config.js`), Cloud backs the newsletter off and a self-hosted server like app.mailtobot.io emails the owner once a day per send ("Gmail is holding back a send"). Full `npm test` (1225 tests, with `mongod`) and lint pass; Nov 30 added the missing `gmail-delays` entry in `lib/alert-kinds.js`.
- `npm run build` compiles every page, then stops with Next.js's `SecurityFatalError`: the installed `next` 16.4.1 has a known advisory. Vercel's build doesn't stop on it (the Dec 2 deploy built fine), so it only affects local builds.
- PR #10 merged Nov 4 (`c862205`): #9's changes are on `main`.
- Sending goes through Resend (`EMAIL_PROVIDER=resend`). Amazon SES production access was denied on Nov 1, 2026: don't reapply. The SES code path stays in the code.
- Transmission 001 went out on Oct 29 from app.mailtobot.io (MachinaTechnica's newsletter). Its design is Midnight with custom colors: don't reset it.
- The dark email template is checked in Gmail web and Gmail iOS only; Outlook, Yahoo, Apple Mail, Gmail Android and iCloud are untested.

## Needs Gary
- Run `npm test` with `mongod` on PR #15 (https://github.com/garyvanhorn/mailcheap/pull/15) before merging: the cloud run couldn't start mongod. Assumed a complaint about a confirmation email counts like any other complaint (the contact becomes complained and is never emailed again); say if you want otherwise.
- Decide what happens to the 259 pending `waitlist` contacts (bot-added; a few may be real people). They get nothing more unless they're submitted again.
- Assumed a self-hosted server (what app.mailtobot.io runs, unless `MAILCHEAP_CLOUD=true` is set) only emails you when Gmail delays pile up, instead of pausing the send by itself: the automatic pause and resume belong to the Cloud warm-up. Say if you want it to pause by itself too.
- Assumed 20 delayed Gmail emails in an hour, and at least 10% of the send's Gmail emails, as the threshold; say if MachinaTechnica's list is small enough that you want it lower.
- Assumed this fork keeps the AGPL source link pointing at upstream until `NEXT_PUBLIC_SOURCE_URL` is set in Vercel to `https://github.com/garyvanhorn/mailcheap`; set it if you want the fork's own link shown (no code change needed).
- Add a database name to `MONGODB_URI` in Vercel (Gary's to set).

## Next
- Repair the MachinaTechnica waitlist form (the Chief of Staff starts it in `~/Code/machinatechnica`): add Cloudflare Turnstile to the form and check it in the Worker for JSON posts too (the honeypot only catches the HTML form), make a new signups-only key on https://app.mailtobot.io/api-keys, and set it with `npx wrangler secret put MAILCHEAP_API_KEY`. Gary deploys.
- Optional, needs Gary's OK because it changes production data: a one-off script that moves the 9 pending `waitlist` contacts that already bounced or complained (they're on the suppression list) to bounced or complained, so Contacts shows them now.
- The 7-day bounce rate drops as the Nov 27–Dec 1 sends age out, but only once new bot signups stop.
- Upgrade `next` past the 16.4.1 security advisory in its own PR (local builds stop on it).
- After Transmission 005 (Dec 4): check Vercel logs for `[alert] ... Gmail is holding back a send` to see whether the threshold is right.
- PR #12 (delayed emails on a campaign's report) and PR #13 (source link, README, SECURITY.md) are open; check they're still based right now that #11 is on `main`.
- Fork cosmetics: README badges, Deploy button and `SECURITY.md` still point at `marclou/mailcheap`; decide which stay as upstream credit and which point at the fork (`lib/site.js` already reads `NEXT_PUBLIC_SOURCE_URL`). Plus a mailtobot.io favicon.
- Stacked PRs: merge the bottom one, then retarget the next to `main` before merging it, or its changes land on a dead branch (what happened to #9).
- Dark email: test in Outlook and Yahoo only if Gary sets up inboxes there.

## Reference
- Vercel blocks deployments of commits GitHub can't verify ("commit signature couldn't be verified"). Local commits here aren't signed: land changes through GitHub-signed commits (the GitHub API's `createCommitOnBranch`, or a squash merge), or set up a signing key.
- Tests: `npm test` (Node 22+). Lint: `npm run lint`.
- Env var names only (values are Gary's): `MONGODB_URI`, `EMAIL_PROVIDER`, `RESEND_API_KEY`, `RESEND_WEBHOOK_SECRET`, `SENDING_ENABLED`, plus the AWS SES variables.
- Sign-in is by a code emailed to Gary. An agent never types the code.
- MachinaTechnica's notes on this app: `~/Code/machinatechnica/docs/HANDOFF.md` (read only from here).
