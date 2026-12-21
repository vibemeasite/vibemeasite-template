import { unstable_cache } from "./tcache";
import { neon } from "@neondatabase/serverless";
import { isMultiTenant } from "./tenant";
import { buildSearchSql, localizeUrl, snippetToHtml, SEARCH_PER_PAGE, type SearchRow } from "./search-sql";

// Site search (v67, Pro plan). The search tables are created ON DEMAND by
// vibemeasite-mcp's enable_site_search — most sites never have them — so
// every read here treats "relation does not exist" as "search is off"
// instead of failing the page. Never selected through the drizzle schema
// (db/schema.ts doesn't declare them), for the same reason.
//
// Visitor searches read only this site's own Postgres (pre-built documents);
// nothing here fetches block JSON from the CDN.

// Multi-tenant mode (v75): search is not offered on shared gift pages, so
// there is no client and both reads below report "search is off".
const client = isMultiTenant() ? null : neon(process.env.POSTGRES_URL!);

export interface SearchConfig {
  enabled: boolean;
  headerIcon: boolean;
  labels: Record<string, Record<string, string>>;
}

// Revalidated by vibemeasite-mcp under the "search" tag (enable/disable,
// header icon, labels); the 5-minute fallback covers a missed revalidate.
export const getSearchConfig = unstable_cache(
  async (): Promise<SearchConfig | null> => {
    if (!client) return null;
    try {
      const rows = (await client.query(`select enabled, header_icon, labels from site_search_config where id = 1`)) as Array<{
        enabled: boolean;
        header_icon: boolean;
        labels: Record<string, Record<string, string>> | null;
      }>;
      const r = rows[0];
      return r ? { enabled: r.enabled === true, headerIcon: r.header_icon !== false, labels: r.labels ?? {} } : null;
    } catch {
      return null; // table missing → search never enabled on this site
    }
  },
  ["site-search-config"],
  { revalidate: 300, tags: ["search"] }
);

export interface SearchResult {
  title: string;
  url: string;
  snippet: string; // plain text
  snippetHtml: string; // HTML-escaped, matches wrapped in <mark>
  score: number;
  promoted: boolean;
}

export interface SearchResponse {
  query: string;
  lang: string;
  page: number;
  perPage: number;
  total: number;
  pageCount: number;
  results: SearchResult[];
}

// q must already be normalizeQuery()'d and non-empty; lang one of the
// site's languages. One round trip.
export async function runSearch(q: string, lang: string, page: number, defaultLocale: string): Promise<SearchResponse> {
  if (!client) return emptyResponse(q, lang);
  const { text, values } = buildSearchSql({ q, lang, page });
  const rows = (await client.query(text, values)) as SearchRow[];
  const total = rows[0]?.total ?? 0;
  return {
    query: q,
    lang,
    page,
    perPage: SEARCH_PER_PAGE,
    total,
    pageCount: Math.ceil(total / SEARCH_PER_PAGE),
    results: rows.map((r) => ({
      title: r.title,
      url: localizeUrl(r.url, lang, defaultLocale),
      snippet: (r.snippet ?? "").replace(/[\u0002\u0003]/g, ""),
      snippetHtml: snippetToHtml(r.snippet),
      score: Math.round(Number(r.score) * 10000) / 10000,
      promoted: r.promoted === true,
    })),
  };
}

export function emptyResponse(q: string, lang: string): SearchResponse {
  return { query: q, lang, page: 1, perPage: SEARCH_PER_PAGE, total: 0, pageCount: 0, results: [] };
}
