import { NextResponse } from "next/server";

// Target of the multi-tenant rewrites in next.config.ts: features a shared
// gift page doesn't offer answer 404. Unreachable on per-site builds except
// by its own URL, where it is just a harmless 404.
function notAvailable() {
  return NextResponse.json({ error: "Not available on this site" }, { status: 404 });
}

export const GET = notAvailable;
export const POST = notAvailable;
export const PUT = notAvailable;
export const PATCH = notAvailable;
export const DELETE = notAvailable;
