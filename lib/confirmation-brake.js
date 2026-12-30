import "server-only";
import { CONFIRMATION_BRAKE } from "@/lib/config";
import Contact from "@/models/Contact";
import Message from "@/models/Message";

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;

// asked: the contacts whose confirmation email had time to be answered; confirmed: those who clicked it.
export function isMostlyUnconfirmed({ asked, confirmed }) {
	return asked >= CONFIRMATION_BRAKE.minAsked && confirmed / asked < CONFIRMATION_BRAKE.minConfirmedShare;
}

// Whether the newsletter's latest confirmation emails went almost all unanswered (CONFIRMATION_BRAKE in lib/config.js), so
// it sends only a few a day: what the dashboard and the owner's warning say. Counts the emails that went out, not the
// signups: the ones the brake held back could never confirm, and would keep it on. Contacts deleted since don't count,
// so deleting the fake ones lifts it.
export async function areConfirmationsSlowed({ accountId, _id: newsletterId }, now = Date.now()) {
	const answeredBy = new Date(now - CONFIRMATION_BRAKE.answerHours * HOUR_MS);
	const since = new Date(now - CONFIRMATION_BRAKE.days * DAY_MS);
	// Nearly every newsletter stops at this one short, indexed count.
	const pending = await Contact.countDocuments({
		accountId,
		newsletterId,
		status: "pending",
		createdAt: { $gte: since },
	}).limit(CONFIRMATION_BRAKE.minPending);
	if (pending < CONFIRMATION_BRAKE.minPending) return false;

	const messages = await Message.find({
		accountId,
		newsletterId,
		kind: "confirmation",
		sentAt: { $ne: null },
		createdAt: { $gte: since, $lte: answeredBy },
	})
		.sort({ createdAt: -1 })
		.limit(CONFIRMATION_BRAKE.sample)
		.select({ contactId: 1 })
		.lean();
	const ids = [...new Set(messages.map(({ contactId }) => String(contactId)))];
	const contacts = await Contact.find({ accountId, _id: { $in: ids } }).select({ confirmedAt: 1 }).lean();
	return isMostlyUnconfirmed({ asked: contacts.length, confirmed: contacts.filter(({ confirmedAt }) => confirmedAt).length });
}

// Whether the next confirmation email is held back: the newsletter is slowed down, and today's few already went out.
export async function isConfirmationBrakeOn(newsletter, now = Date.now()) {
	if (!(await areConfirmationsSlowed(newsletter, now))) return false;
	const sentToday = await Message.countDocuments({
		accountId: newsletter.accountId,
		newsletterId: newsletter._id,
		kind: "confirmation",
		createdAt: { $gte: new Date(now - DAY_MS) },
	}).limit(CONFIRMATION_BRAKE.perDay);
	return sentToday >= CONFIRMATION_BRAKE.perDay;
}
