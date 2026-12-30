import "server-only";
import { blockAccount } from "@/lib/account-blocks";
import { sendAlert } from "@/lib/alerts";
import { CONFIRMATION_BRAKE } from "@/lib/config";
import { areConfirmationsSlowed } from "@/lib/confirmation-brake";
import { connectDb } from "@/lib/db";
import { ACCOUNT_CHECK_DAYS, getAccountRateProblem } from "@/lib/sending-rules";
import Account from "@/models/Account";
import Message from "@/models/Message";
import Newsletter from "@/models/Newsletter";

// A burst of bounces runs the check once a minute at most, not once per event.
const CHECK_INTERVAL_MS = 60_000;
const WARNING_COOLDOWN_MINUTES = 24 * 60;
const COUNTED_KINDS = ["campaign", "last-chance", "welcome", "confirmation"];
// Confirmation emails that bounce or draw complaints go to addresses someone typed into a signup form or posted
// with an API key: when they're most of the problem, a script is likely signing up strangers.
const SIGNUP_ABUSE_SHARE = 0.5;
const SIGNUP_ABUSE_HINT =
	"Most of them are confirmation emails to new signups, so a script may be signing up strangers' addresses through your form or an API key. Check your newest pending contacts, and revoke the key if that isn't your site.";
const SLOWED_HINT = `MailCheap already slowed them down to ${CONFIRMATION_BRAKE.perDay} a day until more people confirm.`;

async function claimCheck(accountId, now) {
	const cutoff = new Date(now.getTime() - CHECK_INTERVAL_MS);
	const { modifiedCount } = await Account.updateOne(
		{ _id: accountId, $or: [{ "health.checkedAt": { $lt: cutoff } }, { "health.checkedAt": null }] },
		{ $set: { "health.checkedAt": now } }
	);
	return modifiedCount > 0;
}

export async function countRecentSends(accountId, now = new Date()) {
	const since = new Date(now.getTime() - ACCOUNT_CHECK_DAYS * 24 * 60 * 60 * 1000);
	const [counts] = await Message.aggregate([
		{ $match: { accountId, sentAt: { $gte: since }, kind: { $in: COUNTED_KINDS } } },
		{
			$group: {
				_id: null,
				sent: { $sum: 1 },
				delivered: { $sum: { $cond: [{ $ifNull: ["$deliveredAt", false] }, 1, 0] } },
				bounced: { $sum: { $cond: [{ $ifNull: ["$bouncedAt", false] }, 1, 0] } },
				complained: { $sum: { $cond: [{ $ifNull: ["$complainedAt", false] }, 1, 0] } },
				signupProblems: {
					$sum: {
						$cond: [
							{
								$and: [
									{ $eq: ["$kind", "confirmation"] },
									{ $or: [{ $ifNull: ["$bouncedAt", false] }, { $ifNull: ["$complainedAt", false] }] },
								],
							},
							1,
							0,
						],
					},
				},
			},
		},
	]);
	return {
		sent: counts?.sent ?? 0,
		delivered: counts?.delivered ?? 0,
		bounced: counts?.bounced ?? 0,
		complained: counts?.complained ?? 0,
		signupProblems: counts?.signupProblems ?? 0,
	};
}

// An email that both bounced and drew a complaint counts once in signupProblems but twice here: the share errs low.
export function isSignupAbuse({ bounced = 0, complained = 0, signupProblems = 0 }) {
	const problems = bounced + complained;
	return problems > 0 && signupProblems / problems >= SIGNUP_ABUSE_SHARE;
}

// The signup abuse part of the warning, which says so when the brake (lib/confirmation-brake.js) already limits it.
async function describeSignupAbuse(accountId, now) {
	const newsletters = await Newsletter.find({ accountId, requireConfirmation: true }).select({ accountId: 1 }).lean();
	const slowed = await Promise.all(newsletters.map((newsletter) => areConfirmationsSlowed(newsletter, now.getTime())));
	return slowed.some(Boolean) ? `${SIGNUP_ABUSE_HINT} ${SLOWED_HINT}` : SIGNUP_ABUSE_HINT;
}

// After each bounce or complaint: per-campaign limits catch one bad send, this catches an account whose sends
// are each just under them. Over the block level, the whole account is blocked until an admin unblocks it; over the
// pause level, its owner is warned at most once a day. isUrgent: runs even within a minute of the last check.
export async function checkAccountHealth(accountId, { now = new Date(), isUrgent = false } = {}) {
	await connectDb();
	if (!(await claimCheck(accountId, now)) && !isUrgent) return null;
	const counts = await countRecentSends(accountId, now);
	const ratio = (value) => (counts.sent ? value / counts.sent : 0);
	await Account.updateOne(
		{ _id: accountId },
		{
			$set: {
				"health.sent": counts.sent,
				"health.delivered": counts.delivered,
				"health.bounceRate": ratio(counts.bounced),
				"health.complaintRate": ratio(counts.complained),
			},
		}
	);
	const problem = getAccountRateProblem(counts);
	if (problem?.level === "block") await blockAccount(accountId, { reason: problem.reason, by: "rates" });
	if (problem?.level === "pause") {
		const isAbuse = isSignupAbuse(counts);
		await sendAlert({
			accountId,
			key: "rates-warning",
			title: "Bounces or complaints are high",
			detail: isAbuse ? `${problem.reason} ${await describeSignupAbuse(accountId, now)}` : problem.reason,
			path: isAbuse ? "/contacts?status=pending" : "/",
			cooldownMinutes: WARNING_COOLDOWN_MINUTES,
		});
	}
	return { ...counts, level: problem?.level ?? null, reason: problem?.reason ?? null };
}
