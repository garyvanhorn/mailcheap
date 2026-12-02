# HANDOFF: mailto:bot (repo mailcheap)

mailto:bot is Gary's fork of MailCheap, the open source newsletter app (AGPL-3.0). It runs at app.mailtobot.io
(Vercel project `mailtobot`, team GVX Digital) and sends MachinaTechnica. Read `AGENTS.md` before changing code.
Upstream is `marclou/mailcheap`; this fork is `garyvanhorn/mailcheap`, default branch `main`.

## Now
- Dec 2: branch `claude/next-2026-12-02` (draft PR #14) upgrades `next` and `eslint-config-next` from 16.4.1 to 16.4.6, the latest 16.4 patch. With 16.4.1, `npm run build` compiled every page and then stopped with `SecurityFatalError` on a known advisory; with 16.4.6 the build finishes. Lint passes. Only `package.json` and `package-lock.json` change, so it doesn't conflict with #11, #12 or #13 beyond `HANDOFF.md` (keep the newest).
- Open PRs, none merged: #11 (Gmail delay detection), #12 (Delayed column on the report), #13 (source link, README and SECURITY.md point at the fork). `main` is still at `c862205` (Nov 4).
- Dec 1: the Nov 29 "bounces or complaints are high" warning is signup abuse, not a bad import. Scripts post strangers' addresses to machinatechnica.com's `/api/waitlist`, which forwards them with the signups-only key. Since Nov 27 that's 259 pending `waitlist` contacts (77, 45, 55, 42, then 37 on Dec 1), each mailed a confirmation. The waitlist key was last used about an hour before the check, so it's still going on. Admin, last 7 days: about 315 emails, 8 hard bounces (2.54%) and 1 spam complaint (0.317%). All 9 are pending `waitlist` contacts added through the API from machinatechnica.com (the Worker's form endpoint), not an import: no contact came from an import, and all 268 came in that way. Each got one confirmation. Campaigns: 0.00% bounced (Overview, 30 days).
- The 8 bounces and the complaint were already on the account's suppression list (`lib/email-events.js` `suppress()`), and campaign, confirmation and welcome sends all skip suppressed addresses: nothing mails them again. No reminders go to pending contacts. Contacts still shows them as Pending (0 bounced), because the status change from a bounce or complaint leaves out `pending`. No soft bounces show in the dashboard.
- Dec 2, about 11:45 UTC: the "machinatechnica.com waitlist" key is revoked (Gary's OK), and the API keys page shows it as Revoked. Checked at 11:48 UTC: still 269 contacts, the newest from 03:37 UTC, so nothing new since. The MachinaTechnica sign-up form fails until the repair under Next. Pending contacts get one confirmation and nothing more (no reminders, campaigns go to active contacts only), so the 259 fake signups get no more mail and needed no suppressing. No contacts deleted, no deploy.
- Nov 30: PR #11 (Gmail delay detection on Resend) is finished and ready, not merged. When Gmail delays at least 20 of one send's emails in an hour, and at least one in ten of its Gmail emails (`GMAIL_DELAYS` in `lib/config.js`), Cloud backs the newsletter off and a self-hosted server like app.mailtobot.io emails the owner once a day per send ("Gmail is holding back a send"). Full `npm test` (1225 tests, with `mongod`) and lint pass; Nov 30 added the missing `gmail-delays` entry in `lib/alert-kinds.js`.
- Held back on purpose: merging to `main` auto-deploys app.mailtobot.io on Vercel, and Transmission 004 is scheduled Tue Dec 1, 9:15 AM ET. Merge after 10 AM ET Dec 1.
- `npm run build` compiles every page, then stops with Next.js's `SecurityFatalError`: the installed `next` 16.4.1 has a known advisory. This is on `main` too, not from PR #11. If Vercel's build now hits the same error, deploys from `main` fail until `next` is upgraded.
- PR #10 merged Nov 4 (`c862205`): #9's changes are on `main`.
- Sending goes through Resend (`EMAIL_PROVIDER=resend`). Amazon SES production access was denied on Nov 1, 2026: don't reapply. The SES code path stays in the code.
- Transmission 001 went out on Oct 29 from app.mailtobot.io (MachinaTechnica's newsletter). Its design is Midnight with custom colors: don't reset it.
- The dark email template is checked in Gmail web and Gmail iOS only; Outlook, Yahoo, Apple Mail, Gmail Android and iCloud are untested.

## Needs Gary
- Merge PR #14 first: if Vercel's build hits the same `SecurityFatalError`, every other merge fails to deploy until it's in. It's a patch upgrade, but merging deploys app.mailtobot.io, so pick a time with no send scheduled: https://github.com/garyvanhorn/mailcheap/pull/14
- Assumed the latest patch in the same minor (16.4.6, released Nov 9) rather than a newer minor, to keep the change small; say if you want to move further.
- Decide what happens to the 259 pending `waitlist` contacts (bot-added; a few may be real people). They get nothing more unless they're submitted again.
- Merge PR #11 after Dec 1, 10 AM ET (after Transmission 004 is out), since merging deploys: https://github.com/garyvanhorn/mailcheap/pull/11
- Assumed a self-hosted server (what app.mailtobot.io runs, unless `MAILCHEAP_CLOUD=true` is set) only emails you when Gmail delays pile up, instead of pausing the send by itself: the automatic pause and resume belong to the Cloud warm-up. Say if you want it to pause by itself too.
- Assumed 20 delayed Gmail emails in an hour, and at least 10% of the send's Gmail emails, as the threshold; say if MachinaTechnica's list is small enough that you want it lower.
- Assumed this fork keeps the AGPL source link pointing at upstream until `NEXT_PUBLIC_SOURCE_URL` is set in Vercel to `https://github.com/garyvanhorn/mailcheap`; set it if you want the fork's own link shown (no code change needed).
- Add a database name to `MONGODB_URI` in Vercel (Gary's to set): https://vercel.com/dashboard
- Review PR #12 (Delayed column) and PR #13 (fork links); for #13, turn on private vulnerability reporting or SECURITY.md's link leads nowhere: https://github.com/garyvanhorn/mailcheap/pull/12, https://github.com/garyvanhorn/mailcheap/pull/13, https://github.com/garyvanhorn/mailcheap/settings/security_analysis
- Optional: allow `fastdl.mongodb.org` in this cloud environment's network policy, so scheduled runs can run the integration tests (https://code.claude.com/docs/en/claude-code-on-the-web).

## Next
- Repair the MachinaTechnica waitlist form (the Chief of Staff starts it in `~/Code/machinatechnica`): add Cloudflare Turnstile to the form and check it in the Worker for JSON posts too (the honeypot only catches the HTML form), make a new signups-only key on https://app.mailtobot.io/api-keys, and set it with `npx wrangler secret put MAILCHEAP_API_KEY`. Gary deploys.
- Code: let a hard bounce or complaint move a `pending` contact to bounced/complained (`contactStatusFrom` in `lib/email-event-rules.js`), with its test, so Contacts shows them.
- The 7-day bounce rate drops as the Nov 27–Dec 1 sends age out, but only once new bot signups stop.
- Once the delay detection is merged and a send has gone out: check Vercel logs for `[alert] ... Gmail is holding back a send` to see whether the threshold is right.
- Once #12 is merged: delayed emails on the admin campaign page (`app/admin/campaigns/[id]`) and in the daily summary (`lib/summary-data.js`), if the column proves useful.
- A mailtobot.io favicon and README logo, once Gary has a mark to use.
- Stacked PRs: merge the bottom one, then retarget the next to `main` before merging it, or its changes land on a dead branch (what happened to #9).
- Dark email: test in Outlook and Yahoo only if Gary sets up inboxes there.

## Reference
- Vercel blocks deployments of commits GitHub can't verify ("commit signature couldn't be verified"). Local commits here aren't signed: land changes through GitHub-signed commits (the GitHub API's `createCommitOnBranch`, or a squash merge), or set up a signing key.
- Tests: `npm test` (Node 22+). Lint: `npm run lint`.
- Env var names only (values are Gary's): `MONGODB_URI`, `EMAIL_PROVIDER`, `RESEND_API_KEY`, `RESEND_WEBHOOK_SECRET`, `SENDING_ENABLED`, plus the AWS SES variables.
- Sign-in is by a code emailed to Gary. An agent never types the code.
- MachinaTechnica's notes on this app: `~/Code/machinatechnica/docs/HANDOFF.md` (read only from here).
