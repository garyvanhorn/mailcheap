# HANDOFF: mailto:bot (repo mailcheap)

mailto:bot is Gary's fork of MailCheap, the open source newsletter app (AGPL-3.0). It runs at app.mailtobot.io
(Vercel project `mailtobot`, team GVX Digital) and sends MachinaTechnica. Read `AGENTS.md` before changing code.
Upstream is `marclou/mailcheap`; this fork is `garyvanhorn/mailcheap`, default branch `main`.

## Now
- Dec 16: PR "Name signup abuse in the high bounces warning" (branch `claude/next-2026-12-16`, link under Needs Gary). When most of an account's bounces and complaints over 7 days come from confirmation emails (`isSignupAbuse` in `lib/account-health.js`, at least half), the "Bounces or complaints are high" email says a script may be signing up strangers and links to pending contacts (`/contacts?status=pending`). That's what took the Dec 1 investigation to find. Help center: deliverability article, "When an account is blocked". Lint and `tests/help.test.mjs` pass; the integration tests (including the 2 new ones in `tests/account-blocks.test.mjs`) couldn't run here, because this cloud session can't download `mongod`. Not deployed.
- Dec 1: the Nov 29 "bounces or complaints are high" warning is signup abuse, not a bad import. Scripts post strangers' addresses to machinatechnica.com's `/api/waitlist`, which forwards them with the signups-only key. Since Nov 27 that's 259 pending `waitlist` contacts (77, 45, 55, 42, then 37 on Dec 1), each mailed a confirmation. The waitlist key was last used about an hour before the check, so it's still going on. Admin, last 7 days: about 315 emails, 8 hard bounces (2.54%) and 1 spam complaint (0.317%). All 9 are pending `waitlist` contacts added through the API from machinatechnica.com (the Worker's form endpoint), not an import: no contact came from an import, and all 268 came in that way. Each got one confirmation. Campaigns: 0.00% bounced (Overview, 30 days).
- The 8 bounces and the complaint were already on the account's suppression list (`lib/email-events.js` `suppress()`), and campaign, confirmation and welcome sends all skip suppressed addresses: nothing mails them again. No reminders go to pending contacts. Contacts still shows them as Pending (0 bounced), because the status change from a bounce or complaint leaves out `pending`. No soft bounces show in the dashboard.
- Dec 2, about 11:45 UTC: the "machinatechnica.com waitlist" key is revoked (Gary's OK), and the API keys page shows it as Revoked. Checked at 11:48 UTC: still 269 contacts, the newest from 03:37 UTC, so nothing new since. The MachinaTechnica sign-up form fails until the repair under Next. Pending contacts get one confirmation and nothing more (no reminders, campaigns go to active contacts only), so the 259 fake signups get no more mail and needed no suppressing. No contacts deleted, no deploy.
- Dec 2, 18:52 UTC: PR #11 (Gmail delay detection on Resend) is merged into `main` as `b7866f9` (squash, GitHub-signed) and deployed to app.mailtobot.io. Checked after the deploy: the dashboard loads (Transmission 005 still scheduled for Dec 4, 9:15 AM), the API answers (401 without a key), and there were no error logs in the 30 minutes after. Its previews had been blocked only because the branch's tip commits were unsigned. Full `npm test` (1225), `tests/resend.test.mjs` (16) and lint pass.
- How PR #11 works: when Gmail delays at least 20 of one send's emails in an hour, and at least one in ten of its Gmail emails (`GMAIL_DELAYS` in `lib/config.js`), Cloud backs the newsletter off and a self-hosted server like app.mailtobot.io emails the owner once a day per send ("Gmail is holding back a send"). Full `npm test` (1225 tests, with `mongod`) and lint pass; Nov 30 added the missing `gmail-delays` entry in `lib/alert-kinds.js`.
- Dec 11: `next` upgraded 16.4.1 -> 16.4.6 (PR #14, merged), so local `npm run build` passes its security check again.
- Dec 11: PRs #12 (delayed emails on a campaign's report), #13 (source link, README, SECURITY.md point at the fork), #14 (next 16.4.6) and #15 (pending contacts whose confirmation bounces show as bounced or complained) are merged into `main`. Checked: lint and the full `npm test` (1225+) pass and the Vercel preview of each passed; production deploys of `main` not checked.
- PR #10 merged Nov 4 (`c862205`): #9's changes are on `main`.
- Sending goes through Resend (`EMAIL_PROVIDER=resend`). Amazon SES production access was denied on Nov 1, 2026: don't reapply. The SES code path stays in the code.
- Transmission 001 went out on Oct 29 from app.mailtobot.io (MachinaTechnica's newsletter). Its design is Midnight with custom colors: don't reset it.
- The dark email template is checked in Gmail web and Gmail iOS only; Outlook, Yahoo, Apple Mail, Gmail Android and iCloud are untested.

## Needs Gary
- Review the Dec 16 PR (https://github.com/garyvanhorn/mailcheap/pulls?q=head%3Aclaude%2Fnext-2026-12-16): run `npm test` locally (needs `mongod`) before merging, since it couldn't run in the cloud. Its commit isn't GitHub-signed, so its Vercel preview may be blocked; a squash merge signs it. Assumed "at least half of bounces and complaints from confirmation emails" as the signup-abuse threshold; say if you want otherwise.
- Decide what to do with the 259 pending `waitlist` contacts (bot signups, a few may be real). They get no more mail unless submitted again.
- Add a database name to `MONGODB_URI` in Vercel (check: may already be done).

## Next
- Scheduled cloud runs can't run the integration tests (MongoDB's download hosts are blocked by the environment's network policy). Allowing `fastdl.mongodb.org` in the cloud environment, or a GitHub Actions workflow running `npm test`, would let these runs check their own changes.
- Upstream the signup-abuse hint to `marclou/mailcheap` if it proves useful (Gary's call).
- Repair the MachinaTechnica waitlist form (the Chief of Staff starts it in `~/Code/machinatechnica`): add Cloudflare Turnstile to the form and check it in the Worker for JSON posts too (the honeypot only catches the HTML form), make a new signups-only key on https://app.mailtobot.io/api-keys, and set it with `npx wrangler secret put MAILCHEAP_API_KEY`. Gary deploys.
- The 7-day bounce rate drops as the Nov 27–Dec 1 sends age out, but only once new bot signups stop.
- After Transmission 005 (Dec 4): check Vercel logs for `[alert] ... Gmail is holding back a send` to see whether the threshold is right.
- Fork cosmetics left: a mailto:bot favicon. (README, SECURITY.md and the source link now point at the fork, PR #13.)
- Dark email: test in Outlook and Yahoo only if Gary sets up inboxes there.

## Reference
- Vercel blocks deployments of commits GitHub can't verify ("commit signature couldn't be verified"). Local commits here aren't signed: land changes through GitHub-signed commits (the GitHub API's `createCommitOnBranch`, or a squash merge), or set up a signing key.
- Tests: `npm test` (Node 22+). Lint: `npm run lint`.
- Env var names only (values are Gary's): `MONGODB_URI`, `EMAIL_PROVIDER`, `RESEND_API_KEY`, `RESEND_WEBHOOK_SECRET`, `SENDING_ENABLED`, plus the AWS SES variables.
- Sign-in is by a code emailed to Gary. An agent never types the code.
- MachinaTechnica's notes on this app: `~/Code/machinatechnica/docs/HANDOFF.md` (read only from here).
