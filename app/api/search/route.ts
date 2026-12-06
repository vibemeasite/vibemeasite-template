import { NextRequest, NextResponse } from "next/server";
import { getSiteSettings } from "../../../lib/queries";
import { getSearchConfig, runSearch, emptyResponse } from "../../../lib/search-query";
import { normalizeQuery, SEARCH_MAX_PAGE } from "../../../lib/search-sql";

// Site search (v67, Pro plan) — GET /api/search?q=&lang=&page=
// This site only (its own database), one language per request (default: the
// site's default language), 10 results per page, at most 50 pages. Results
// carry no internal ids. 404 when search isn't enabled on this site.
// Used by public/site-search.js (the /search page's no-reload results +
// "Show more"); the page itself renders server-side without it.
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const cfg = await getSearchConfig();
  if (!cfg?.enabled) return NextResponse.json({ error: "Search is not enabled on this site." }, { status: 404 });

  const settings = await getSiteSettings();
  const defaultLocale = settings.defaultLocale;
  const available = ((settings.availableLocales as string[] | null) ?? []).concat(defaultLocale);
  const sp = req.nextUrl.searchParams;

  const rawLang = sp.get("lang");
  const lang = rawLang && available.includes(rawLang) ? rawLang : defaultLocale;
  const rawQ = sp.get("q") ?? "";
  if (rawQ.length > 1000) return NextResponse.json({ error: "Query too long." }, { status: 400 });
  const q = normalizeQuery(rawQ);
  const pageNum = Number.parseInt(sp.get("page") ?? "1", 10);
  const page = Number.isFinite(pageNum) ? Math.min(Math.max(pageNum, 1), SEARCH_MAX_PAGE) : 1;

  if (!q) return NextResponse.json(emptyResponse("", lang), { headers: { "Cache-Control": "no-store" } });
  try {
    const result = await runSearch(q, lang, page, defaultLocale);
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("search failed:", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "Search failed." }, { status: 500 });
  }
}
