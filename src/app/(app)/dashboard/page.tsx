import type { Metadata } from "next";
import Link from "next/link";
import { CampaignBars } from "@/components/charts/campaign-bars";
import { MonthlyGivingChart } from "@/components/charts/monthly-giving-chart";
import { requireUser } from "@/lib/auth/session";
import { FOLLOW_UP_LABELS } from "@/lib/dashboard/metrics";
import { getDashboardData } from "@/lib/dashboard/queries";
import { formatCents } from "@/lib/money";

export const metadata: Metadata = { title: "Dashboard" };

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="border-line border-l-2 pl-4">
      <dt className="text-ink-muted text-sm">{label}</dt>
      <dd className="tabular mt-1 text-2xl font-semibold">{value}</dd>
      {note ? <dd className="text-ink-muted text-sm">{note}</dd> : null}
    </div>
  );
}

export default async function DashboardPage() {
  const user = await requireUser();
  const data = await getDashboardData();

  const changeNote =
    data.raisedChange === null
      ? "No gifts in the 12 months before"
      : `${data.raisedChange >= 0 ? "Up" : "Down"} ${Math.abs(data.raisedChange)}% on the 12 months before`;

  return (
    <div className="max-w-6xl">
      <h1 className="text-3xl">Welcome back, {user.name.split(" ")[0]}</h1>

      <section aria-labelledby="raised-heading" className="mt-6">
        <h2 id="raised-heading" className="sr-only">
          Giving in the last 12 months
        </h2>
        <p className="text-ink-muted">Raised in the last 12 months</p>
        <p className="tabular text-marigold font-serif text-5xl">{formatCents(data.raisedCents)}</p>
        <p className="text-ink-muted mt-1 text-sm">{changeNote}</p>

        <dl className="mt-6 grid grid-cols-2 gap-6 sm:grid-cols-3">
          <Stat
            label="Donors"
            value={data.donorCount.toLocaleString("en-CA")}
            note="Gave at least once"
          />
          <Stat label="Average gift" value={formatCents(data.averageGiftCents)} />
          <Stat label="Active contacts" value={data.activeContacts.toLocaleString("en-CA")} />
        </dl>
      </section>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_22rem]">
        <section aria-labelledby="monthly-heading" className="min-w-0">
          <h2 id="monthly-heading" className="text-2xl">
            Donations by month
          </h2>
          <p className="text-ink-muted text-sm">Total received each month, last 12 months</p>
          <div className="mt-4">
            <MonthlyGivingChart months={data.months} />
          </div>
        </section>

        <section aria-labelledby="campaign-heading">
          <h2 id="campaign-heading" className="text-2xl">
            By campaign
          </h2>
          <p className="text-ink-muted text-sm">Last 12 months</p>
          <div className="mt-4">
            <CampaignBars rows={data.campaigns} />
          </div>
        </section>
      </div>

      <section aria-labelledby="followup-heading" className="mt-12">
        <h2 id="followup-heading" className="text-2xl">
          Who to follow up with
        </h2>
        <p className="text-ink-muted text-sm">
          Based on giving history: major donors not contacted in 90 days, new donors, and donors who
          lapsed in the last two years.
        </p>
        {data.followUps.length === 0 ? (
          <p className="text-ink-muted mt-4">Everyone is up to date. Nice work.</p>
        ) : (
          <ul className="divide-line border-line bg-surface mt-4 divide-y rounded-md border">
            {data.followUps.map((item) => (
              <li
                key={item.contactId}
                className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3"
              >
                <span className="text-evergreen w-28 shrink-0 text-sm font-medium">
                  {FOLLOW_UP_LABELS[item.reason]}
                </span>
                <Link
                  href={`/contacts/${item.contactId}`}
                  className="font-medium underline-offset-2 hover:underline"
                >
                  {item.name}
                </Link>
                <span className="text-ink-muted text-sm">{item.detail}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
