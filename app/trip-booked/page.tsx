import type { Metadata } from "next";
import { getSiteSettings } from "../../lib/queries";
import { tripBookStrings } from "../../lib/trip-book-i18n";

// BSA Phase 27 Area 7 (US-VMAS-TRAVEL-17, template v71) — where the payment
// provider (Square / demo) sends the customer back after paying for a trip.
// The booking is confirmed by the provider's webhook, not by landing here, so
// this page asks the control plane for the booking's real status and, while
// the webhook hasn't arrived yet, reloads itself every few seconds.

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

const BASE = "https://mcp.vibemeasite.com/api/public-trips/";
const ID_RE = /^[A-Za-z0-9_-]{10,40}$/;
const MAX_POLLS = 40;

interface Status {
  ok: boolean;
  status?: string;
  tripTitle?: string;
  tripPath?: string;
  seats?: number;
  email?: string;
  paid?: string | null;
  total?: string;
  isDeposit?: boolean;
  startOpensAt?: string | null;
}

export default async function TripBookedPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const settings = await getSiteSettings();
  const defaultLocale = settings.defaultLocale ?? "en";
  const available = (settings.availableLocales as string[] | null) ?? [];
  // "l", not "lang": middleware.ts 308s any ?lang= URL to a /{lang}/ path.
  const wanted = typeof sp.l === "string" ? sp.l : defaultLocale;
  const locale = wanted === defaultLocale || available.includes(wanted) ? wanted : defaultLocale;
  const t = tripBookStrings(locale);
  const prefix = locale === defaultLocale ? "" : `/${locale}`;
  const poll = Math.min(MAX_POLLS, Math.max(0, parseInt(typeof sp.n === "string" ? sp.n : "0", 10) || 0));

  const booking = typeof sp.booking === "string" && ID_RE.test(sp.booking) ? sp.booking : null;
  const pid = (settings as { visitorAuthPublicId?: string | null }).visitorAuthPublicId;
  let s: Status = { ok: false };
  if (booking && pid) {
    try {
      const r = await fetch(`${BASE}booking-status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pid, booking, lang: locale }),
        cache: "no-store",
        signal: AbortSignal.timeout(15000),
      });
      s = (await r.json()) as Status;
    } catch {
      s = { ok: false };
    }
  }

  const tripHref = s.tripPath ? `${prefix}${s.tripPath}` : `${prefix}/`;
  const fill = (x: string) => x.replace("{email}", s.email ?? "").replace("{trip}", s.tripTitle ?? "");
  const pending = s.ok && s.status === "awaiting_payment";
  const nextPoll = `?booking=${booking ?? ""}&l=${encodeURIComponent(locale)}&n=${poll + 1}`;
  const startOpens = s.startOpensAt
    ? new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric" }).format(new Date(s.startOpensAt))
    : null;

  return (
    <main className="vms-tripbooked" lang={locale}>
      <div className="vms-tripbooked__card">
        {!s.ok && <p className="vms-tripbooked__lead">{t.notFound}</p>}

        {s.ok && (s.status === "paid" || s.status === "deposit_paid") && (
          <>
            <div className="vms-tripbooked__icon" aria-hidden="true">✓</div>
            <h1 className="vms-tripbooked__title">{t.okTitle}</h1>
            <p className="vms-tripbooked__lead">{fill(t.okBody)}</p>
            <dl className="vms-tripbooked__facts">
              <div><dt>{t.seats}</dt><dd>{s.seats}</dd></div>
              <div><dt>{s.isDeposit ? t.deposit : t.paid}</dt><dd>{s.paid}</dd></div>
              {s.isDeposit && <div><dt>{t.tripTotal}</dt><dd>{s.total}</dd></div>}
            </dl>
            <h2 className="vms-tripbooked__h2">{t.okNext}</h2>
            <ol className="vms-tripbooked__steps">
              {t.okSteps.map((step) => <li key={step}>{fill(step)}</li>)}
            </ol>
            {startOpens && <p className="vms-tripbooked__note">{t.startOpens.replace("{date}", startOpens)}</p>}
            <a className="vms-tripbooked__cta" href={tripHref}>{t.openTrip}</a>
            <p className="vms-tripbooked__fine">{t.okReceipt}</p>
          </>
        )}

        {pending && (
          <>
            <div className="vms-tripbooked__spinner" aria-hidden="true" />
            <h1 className="vms-tripbooked__title">{t.pendingTitle}</h1>
            <p className="vms-tripbooked__lead">{t.pendingBody}</p>
            {poll < MAX_POLLS && (
              <script dangerouslySetInnerHTML={{ __html: `setTimeout(function(){location.replace(${JSON.stringify(nextPoll)})},3000)` }} />
            )}
          </>
        )}

        {s.ok && (s.status === "expired" || s.status === "cancelled") && (
          <>
            <h1 className="vms-tripbooked__title">{t.expiredTitle}</h1>
            <p className="vms-tripbooked__lead">{t.expiredBody}</p>
            <a className="vms-tripbooked__cta" href={tripHref}>{t.openTrip}</a>
          </>
        )}

        {s.ok && s.status === "refunded_sold_out" && (
          <>
            <h1 className="vms-tripbooked__title">{t.soldTitle}</h1>
            <p className="vms-tripbooked__lead">{t.soldBody}</p>
            <a className="vms-tripbooked__cta" href={tripHref}>{t.openTrip}</a>
          </>
        )}
      </div>
    </main>
  );
}
