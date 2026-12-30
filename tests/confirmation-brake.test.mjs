import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { CONFIRMATION_BRAKE } from "../lib/config.js";
import { activate, as, callApi, catchRedirect, form, platformEmails, signIn, startTestApp } from "./helpers/app.mjs";
import { flushAfter } from "./stubs/next-server.mjs";

// A script that signs up strangers slowly stays under the signup limits, so a newsletter whose confirmation emails go
// almost all unanswered sends only a few a day (lib/confirmation-brake.js).
const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;
const { minAsked, perDay } = CONFIRMATION_BRAKE;
let app;
let m;

before(async () => {
	app = await startTestApp();
	m = {
		newsletters: await import("../app/(app)/newsletters/actions.js"),
		apiKeys: await import("../app/(app)/api-keys/actions.js"),
		contactsPage: await import("../app/(app)/contacts/page.js"),
		TooltipProvider: (await import("../components/ui/tooltip.jsx")).TooltipProvider,
		Newsletter: (await import("../models/Newsletter.js")).default,
		brake: await import("../lib/confirmation-brake.js"),
		Contact: (await import("../models/Contact.js")).default,
		Message: (await import("../models/Message.js")).default,
	};
});

after(() => app?.stop());

async function customer(slug) {
	const user = await signIn(`${slug}@example.com`);
	await activate(user);
	const settings = { name: `${slug} news`, slug, fromEmail: `hello@${slug}.mailcheapmail.com`, postalAddress: "1 Main St, Paris", requireConfirmation: "on" };
	const url = await as(user, () => catchRedirect(m.newsletters.saveNewsletter(null, form(settings))));
	user.slug = slug;
	user.newsletterId = url.split("/").at(-1);
	user.key = (await as(user, () => m.apiKeys.createApiKey(null, form({ name: "Site", level: "signups" })))).key;
	return user;
}

// People asked to confirm `ago` ms back; the first `confirmed` of them did. sent: false for signups that got no email.
async function askedToConfirm(user, count, { ago, confirmed = 0, sent = true }) {
	const at = new Date(Date.now() - ago);
	const owner = { accountId: user.accountId, newsletterId: user.newsletterId };
	const contacts = await m.Contact.insertMany(
		Array.from({ length: count }, (_, index) => ({
			...owner,
			email: `asked-${ago}-${index}@example.org`,
			status: index < confirmed ? "active" : "pending",
			...(index < confirmed && { confirmedAt: at }),
			createdAt: at,
			subscribedAt: at,
		}))
	);
	if (!sent) return contacts;
	await m.Message.insertMany(
		contacts.map(({ _id, email }) => ({ ...owner, kind: "confirmation", contactId: _id, email, status: "delivered", sentAt: at, createdAt: at }))
	);
	return contacts;
}

async function signUp(user, email) {
	const response = await callApi("POST", "/api/v1/contacts", { key: user.key, body: { newsletter: user.slug, email } });
	assert.equal(response.status, 201, JSON.stringify(response.body));
	assert.equal(response.body.status, "pending");
	await flushAfter();
	return Boolean(await m.Message.exists({ accountId: user.accountId, kind: "confirmation", email }));
}

async function renderContacts(user, searchParams = {}) {
	const page = await as(user, () => m.contactsPage.default({ searchParams: Promise.resolve(searchParams) }));
	return renderToStaticMarkup(createElement(m.TooltipProvider, null, page));
}

const alertsSince = (index) => platformEmails.slice(index).filter(({ subject }) => subject === "[MailCheap] Confirmation emails slowed down");

describe("confirmation emails almost nobody answers", () => {
	test("slow down to a few a day, the owner hears once, and deleting the fake contacts lifts it", async () => {
		const user = await customer("brake-flood");
		const fakes = await askedToConfirm(user, minAsked, { ago: 2 * DAY_MS });
		await askedToConfirm(user, perDay - 1, { ago: HOUR_MS });
		const emailsBefore = platformEmails.length;
		assert.equal(await signUp(user, "last-today@example.org"), true, "the day's last one still goes out");
		assert.equal(alertsSince(emailsBefore).length, 0);

		assert.equal(await signUp(user, "held-1@example.org"), false);
		assert.equal(await signUp(user, "held-2@example.org"), false);
		const [alert, ...others] = alertsSince(emailsBefore);
		assert.equal(others.length, 0, "once a day");
		assert.match(alert.text, /Fewer than 10% of the people brake-flood news asked to confirm in the last 7 days did/);
		assert.match(alert.text, /It sends 10 confirmation emails a day/);

		await m.Contact.deleteMany({ accountId: user.accountId, _id: { $in: fakes.map(({ _id }) => _id) } });
		assert.equal(await signUp(user, "after-cleanup@example.org"), true);
	});

	test("a list that confirms keeps sending", async () => {
		const user = await customer("brake-healthy");
		await askedToConfirm(user, 60, { ago: 2 * DAY_MS, confirmed: 6 });
		await askedToConfirm(user, perDay, { ago: HOUR_MS });
		assert.equal(await signUp(user, "reader@example.org"), true);
	});

	test("a burst of new signups isn't judged before it had time to confirm", async () => {
		const user = await customer("brake-burst");
		await askedToConfirm(user, 80, { ago: HOUR_MS });
		assert.equal(await signUp(user, "reader@example.org"), true);
	});

	test("signups the brake held back don't keep it on", async () => {
		const user = await customer("brake-held");
		await askedToConfirm(user, 10, { ago: 2 * DAY_MS, confirmed: 5 });
		await askedToConfirm(user, 100, { ago: 3 * DAY_MS, sent: false });
		await askedToConfirm(user, perDay, { ago: HOUR_MS });
		assert.equal(await signUp(user, "reader@example.org"), true);
	});

	test("Contacts says so while it lasts, before the day's last email too, and only with double opt-in", async () => {
		const user = await customer("brake-notice");
		const notice = /Confirmation emails are slowed down to 10 a day\./;
		const fakes = await askedToConfirm(user, minAsked, { ago: 2 * DAY_MS });
		const html = await renderContacts(user);
		assert.match(html, notice);
		assert.match(html, /href="\/contacts\?status=pending"[^>]*>See pending</);
		const pending = await renderContacts(user, { status: "pending" });
		assert.match(pending, notice);
		assert.doesNotMatch(pending, /See pending/);

		const setConfirmation = (requireConfirmation) =>
			m.Newsletter.updateOne({ accountId: user.accountId, _id: user.newsletterId }, { $set: { requireConfirmation } });
		await setConfirmation(false);
		assert.doesNotMatch(await renderContacts(user), notice);
		await setConfirmation(true);

		await m.Contact.deleteMany({ accountId: user.accountId, _id: { $in: fakes.slice(1).map(({ _id }) => _id) } });
		assert.doesNotMatch(await renderContacts(user), notice, "deleting the fake contacts lifts it");

		const healthy = await customer("brake-no-notice");
		await askedToConfirm(healthy, 60, { ago: 2 * DAY_MS, confirmed: 6 });
		assert.doesNotMatch(await renderContacts(healthy), notice);
	});

	test("isMostlyUnconfirmed: under one in ten, of at least 30 people", () => {
		const { isMostlyUnconfirmed } = m.brake;
		assert.equal(isMostlyUnconfirmed({ asked: 30, confirmed: 2 }), true);
		assert.equal(isMostlyUnconfirmed({ asked: 30, confirmed: 3 }), false);
		assert.equal(isMostlyUnconfirmed({ asked: 29, confirmed: 0 }), false);
		assert.equal(isMostlyUnconfirmed({ asked: 0, confirmed: 0 }), false);
	});
});
