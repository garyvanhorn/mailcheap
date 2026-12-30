import Link from "next/link";
import { TriangleAlert } from "lucide-react";
import LinkHelp from "@/components/LinkHelp";
import { Button } from "@/components/ui/button";
import { CONFIRMATION_BRAKE } from "@/lib/config";
import { formatPercent } from "@/lib/format";

// On the Contacts page while almost nobody confirms (lib/confirmation-brake.js): new signups may be waiting for a
// confirmation email that won't come. pendingHref: the pending contacts, or null when the page already shows them.
export default function NoticeConfirmationsSlowed({ pendingHref }) {
	const { days, minConfirmedShare, perDay } = CONFIRMATION_BRAKE;
	return (
		<div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-amber-500/10 p-3.5 text-sm">
			<p className="flex min-w-0 flex-1 basis-64 gap-2.5">
				<TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
				<span className="text-pretty">
					<span className="font-medium">Confirmation emails are slowed down to {perDay} a day.</span> Fewer than{" "}
					{formatPercent(minConfirmedShare)} of the people asked to confirm in the last {days} days did, so a script may be signing
					up strangers. If your newest pending contacts are fake, delete them to lift this.{" "}
					<LinkHelp article="newsletters" section="confirm-signups" />
				</span>
			</p>
			{pendingHref && (
				<Button asChild size="sm" variant="outline">
					<Link href={pendingHref}>See pending</Link>
				</Button>
			)}
		</div>
	);
}
