import { NextRequest, NextResponse } from "next/server";

// Same-origin relay to vibemeasite-mcp's staging "Get help" API (see
// components/StagingBanner.tsx) — same reasoning as the booking/carousel
// relays. Adds this site's own host (which selects the staging site on the
// platform side) and the visitor's IP (for rate limiting). Ownership is
// proven by the code emailed to the owner, never by anything sent here.
const STAGING_HELP_BASE = "https://mcp.vibemeasite.com/api/staging-help/";
const ACTIONS = new Set(["status", "request-code", "verify-code", "plan-link"]);

function siteHost(req: NextRequest): string {
  return (req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "").split(",")[0].trim();
}

export async function GET(req: NextRequest, ctx: { params: Promise<{ action: string }> }) {
  const { action } = await ctx.params;
  if (action !== "status") return NextResponse.json({ ok: false, message: "Not found." }, { status: 404 });
  try {
    const res = await fetch(`${STAGING_HELP_BASE}status?host=${encodeURIComponent(siteHost(req))}`, { cache: "no-store" });
    const json = await res.json().catch(() => ({}));
    return NextResponse.json(json, { status: res.status });
  } catch {
    return NextResponse.json({ ok: false, message: "Something went wrong. Please try again." }, { status: 502 });
  }
}

export async function POST(req: NextRequest, ctx: { params: Promise<{ action: string }> }) {
  const { action } = await ctx.params;
  if (!ACTIONS.has(action) || action === "status") return NextResponse.json({ ok: false, message: "Not found." }, { status: 404 });
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, message: "Invalid request." }, { status: 400 });
  }
  const clientIp = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim();
  try {
    const res = await fetch(`${STAGING_HELP_BASE}${action}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: body.email, message: body.message, code: body.code, host: siteHost(req), clientIp }),
    });
    const json = await res.json().catch(() => ({}));
    return NextResponse.json(json, { status: res.status });
  } catch {
    return NextResponse.json({ ok: false, message: "Something went wrong. Please try again." }, { status: 502 });
  }
}
