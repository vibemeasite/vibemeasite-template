import { NextRequest, NextResponse } from "next/server";
import { getSiteSettings } from "../../../../../lib/queries";

// BSA Phase 27 Area 7 (US-VMAS-TRAVEL-17, template v71) — same-origin relay
// for paid trip booking to vibemeasite-mcp's /api/public-trips/{action}. Adds
// the site's own shopAuthPublicId (the browser never chooses the site) and,
// for "book", this site's origin for the checkout's return URLs.
//   POST config        { trip }                         → price + seats left
//   POST book          { trip, lang, lead, others }     → { bookingId, checkoutUrl }
//   POST status        { booking, lang }                → booking status (/trip-booked)
//   POST demo-confirm  { token }                        → demo provider only

export const dynamic = "force-dynamic";

const BASE = "https://mcp.vibemeasite.com/api/public-trips/";
const ACTIONS: Record<string, string> = {
  config: "book-config",
  book: "book",
  status: "booking-status",
  "demo-confirm": "book-demo-confirm",
};

function siteOrigin(req: NextRequest): string {
  const host = (req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? req.nextUrl.host).split(",")[0].trim();
  return `https://${host}`;
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ action: string }> }) {
  const { action } = await params;
  const upstreamAction = ACTIONS[action];
  if (!upstreamAction) return NextResponse.json({ ok: false, message: "Not found." }, { status: 404 });

  let json: Record<string, unknown>;
  try {
    json = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, message: "Invalid request." }, { status: 400 });
  }

  if (action !== "demo-confirm") {
    const settings = await getSiteSettings();
    const pid = (settings as { visitorAuthPublicId?: string | null }).visitorAuthPublicId;
    if (!pid) return NextResponse.json({ ok: false, message: "Not found." }, { status: 404 });
    json.pid = pid;
  }
  if (action === "book") json.siteBaseUrl = siteOrigin(req);

  try {
    const upstream = await fetch(`${BASE}${upstreamAction}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(json),
      signal: AbortSignal.timeout(30000),
    });
    const out = await upstream.json().catch(() => ({ ok: false, message: "Something went wrong. Please try again." }));
    return NextResponse.json(out, { status: upstream.status, headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ ok: false, message: "Something went wrong. Please try again." }, { status: 502 });
  }
}
