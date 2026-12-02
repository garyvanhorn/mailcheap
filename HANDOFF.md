# HANDOFF: mailto:bot (repo mailcheap)

mailto:bot is Gary's fork of MailCheap, the open source newsletter app (AGPL-3.0). It runs at app.mailtobot.io
(Vercel project `mailtobot`, team GVX Digital) and sends MachinaTechnica. Read `AGENTS.md` before changing code.
Upstream is `marclou/mailcheap`; this fork is `garyvanhorn/mailcheap`, default branch `main`.

## Now
- Dec 1: the Nov 29 "bounces or complaints are high" warning is signup abuse, not a bad import. Scripts post strangers' addresses to machinatechnica.com's `/api/waitlist`, which forwards them with the signups-only key. Since Nov 27 that's 259 pending `waitlist` contacts (77, 45, 55, 42, then 37 on Dec 1), each mailed a confirmation. The waitlist key was last used about an hour before the check, so it's still going on. Admin, last 7 days: about 315 emails, 8 hard bounces (2.54%) and 1 spam complaint (0.317%). All 9 are pending `waitlist` contacts added through the API from machinatechnica.com (the Worker's form endpoint), not an import: no contact came from an import, and all 268 came in that way. Each got one confirmation. Campaigns: 0.00% bounced (Overview, 30 days).
- The 8 bounces and the complaint were already on the account's suppression list (`lib/email-events.js` `suppress()`), and campaign, confirmation and welcome sends all skip suppressed addresses: nothing mails them again. No reminders go to pending contacts. Contacts still shows them as Pending (0 bounced), because the status change from a bounce or complaint leaves out `pending`. No soft bounces show in the dashboard.
- Dec 2: revoking the waitlist key is waiting on Gary's click in Chrome (see Needs Gary). Before the revoke: 269 contacts, the newest added Dec 2 at 03:37 UTC. Pending contacts get one confirmation and nothing more (no reminders, campaigns go to active contacts only), so once the key is revoked, nothing more is mailed to the 259 fake signups and they need no suppressing. No contacts deleted, no deploy.
- Nov 30: PR #11 (Gmail delay detection on Resend) is finished and ready, not merged. When Gmail delays at least 20 of one send's emails in an hour, and at least one in ten of its Gmail emails (`GMAIL_DELAYS` in `lib/config.js`), Cloud backs the newsletter off and a self-hosted server like app.mailtobot.io emails the owner once a day per send ("Gmail is holding back a send"). Full `npm test` (1225 tests, with `mongod`) and lint pass; Nov 30 added the missing `gmail-delays` entry in `lib/alert-kinds.js`.
- Held back on purpose: merging to `main` auto-deploys app.mailtobot.io on Vercel, and Transmission 004 is scheduled Tue Dec 1, 9:15 AM ET. Merge after 10 AM ET Dec 1.
- `npm run build` compiles every page, then stops with Next.js's `SecurityFatalError`: the installed `next` 16.4.1 has a known advisory. This is on `main` too, not from PR #11. If Vercel's build now hits the same error, deploys from `main` fail until `next` is upgraded.
- PR #10 merged Nov 4 (`c862205`): #9's changes are on `main`.
- Sending goes through Resend (`EMAIL_PROVIDER=resend`). Amazon SES production access was denied on Nov 1, 2026: don't reapply. The SES code path stays in the code.
- Transmission 001 went out on Oct 29 from app.mailtobot.io (MachinaTechnica's newsletter). Its design is Midnight with custom colors: don't reset it.
- The dark email template is checked in Gmail web and Gmail iOS only; Outlook, Yahoo, Apple Mail, Gmail Android and iCloud are untested.

## Needs Gary
- Revoke the waitlist key: on Dec 2 you chose "Revoke now, then fix". The confirm dialog for revoking "machinatechnica.com waitlist" is open in Chrome on https://app.mailtobot.io/api-keys: click OK there (an agent isn't allowed to accept it). Then tell the session to check that no new pending signups arrive.
- Decide what happens to the 259 pending `waitlist` contacts (bot-added; a few may be real people). They get nothing more unless they're submitted again.
- Merge PR #11 after Dec 1, 10 AM ET (after Transmission 004 is out), since merging deploys: https://github.com/garyvanhorn/mailcheap/pull/11
- Assumed a self-hosted server (what app.mailtobot.io runs, unless `MAILCHEAP_CLOUD=true` is set) only emails you when Gmail delays pile up, instead of pausing the send by itself: the automatic pause and resume belong to the Cloud warm-up. Say if you want it to pause by itself too.
- Assumed 20 delayed Gmail emails in an hour, and at least 10% of the send's Gmail emails, as the threshold; say if MachinaTechnica's list is small enough that you want it lower.
- Assumed this fork keeps the AGPL source link pointing at upstream until `NEXT_PUBLIC_SOURCE_URL` is set in Vercel to `https://github.com/garyvanhorn/mailcheap`; set it if you want the fork's own link shown (no code change needed).
- Add a database name to `MONGODB_URI` in Vercel (Gary's to set).

## Next
- Repair the MachinaTechnica waitlist form (the Chief of Staff starts it in `~/Code/machinatechnica`): add Cloudflare Turnstile to the form and check it in the Worker for JSON posts too (the honeypot only catches the HTML form), make a new signups-only key on https://app.mailtobot.io/api-keys, and set it with `npx wrangler secret put MAILCHEAP_API_KEY`. Gary deploys.
- Code: let a hard bounce or complaint move a `pending` contact to bounced/complained (`contactStatusFrom` in `lib/email-event-rules.js`), with its test, so Contacts shows them.
- The 7-day bounce rate drops as the Nov 27–Dec 1 sends age out, but only once new bot signups stop.
- Upgrade `next` past the 16.4.1 security advisory in its own PR (build stops on it), after Transmission 004.
- Once the delay detection is merged and a send has gone out: check Vercel logs for `[alert] ... Gmail is holding back a send` to see whether the threshold is right.
- Show delayed emails on a campaign's report (the `email.delivery_delayed` events are already stored in `Event`).
- Fork cosmetics: README badges, Deploy button and `SECURITY.md` still point at `marclou/mailcheap`; decide which stay as upstream credit and which point at the fork (`lib/site.js` already reads `NEXT_PUBLIC_SOURCE_URL`). Plus a mailtobot.io favicon.
- Stacked PRs: merge the bottom one, then retarget the next to `main` before merging it, or its changes land on a dead branch (what happened to #9).
- Dark email: test in Outlook and Yahoo only if Gary sets up inboxes there.

## Reference
- Vercel blocks deployments of commits GitHub can't verify ("commit signature couldn't be verified"). Local commits here aren't signed: land changes through GitHub-signed commits (the GitHub API's `createCommitOnBranch`, or a squash merge), or set up a signing key.
- Tests: `npm test` (Node 22+). Lint: `npm run lint`.
- Env var names only (values are Gary's): `MONGODB_URI`, `EMAIL_PROVIDER`, `RESEND_API_KEY`, `RESEND_WEBHOOK_SECRET`, `SENDING_ENABLED`, plus the AWS SES variables.
- Sign-in is by a code emailed to Gary. An agent never types the code.
- MachinaTechnica's notes on this app: `~/Code/machinatechnica/docs/HANDOFF.md` (read only from here).
