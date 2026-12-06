// Site search (v67) — the ONE visitor search query, as plain parameterized SQL
// ({ text, values } with $n placeholders). Dependency-free on purpose: the app
// runs it through the Neon driver (lib/search-query.ts), and vibemeasite-mcp's
// real-Postgres test runs this same file against the tables its
// ensureSearchTables() creates — so the two repos can't drift silently.
//
// Every visitor-supplied value is a bound parameter; nothing is interpolated.
// Tables (site_search_documents / _page_rules / _promotions) live in this
// site's own database — the database is the tenant boundary.
//
// Ranking:
//   1. Promoted (pinned) pages for this exact normalized query, lowest
//      priority number first — shown even if their text doesn't match.
//   2. Everything else by ts_rank_cd over the weighted vector (title A,
//      headings B, translated text C, default-language fallback D) plus the
//      page's extra keywords at weight A, times the page's boost (0.1–5).
//   Pages whose excluded keywords appear in the query are dropped (unless
//   pinned). Extra keywords make a page match even when its text doesn't.

export const SEARCH_QUERY_MAX = 100;
export const SEARCH_PER_PAGE = 10;
export const SEARCH_MAX_PAGE = 50;

// Snippet highlight markers — control characters that can't occur in indexed
// text (normalized whitespace), swapped for <mark> after HTML-escaping.
export const HL_START = "\u0002";
export const HL_STOP = "\u0003";

export function normalizeQuery(raw: unknown): string {
  return String(raw ?? "")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, SEARCH_QUERY_MAX);
}

export interface SearchSqlInput {
  q: string; // already normalizeQuery()'d, non-empty
  lang: string;
  page: number; // 1-based
  perPage?: number;
}

export function buildSearchSql(input: SearchSqlInput): { text: string; values: unknown[] } {
  const perPage = Math.min(Math.max(1, input.perPage ?? SEARCH_PER_PAGE), SEARCH_PER_PAGE * 2);
  const page = Math.min(Math.max(1, Math.floor(input.page) || 1), SEARCH_MAX_PAGE);
  const promoQuery = input.q.toLowerCase();
  const text = `
with params as (
  select cfg, websearch_to_tsquery(cfg, $1) as tsq, to_tsvector(cfg, $1) as qvec
  from (select coalesce((select ts_config from site_search_documents where lang = $2 limit 1), 'simple'::regconfig) as cfg) c
),
rules as (
  select distinct on (r.page_id) r.page_id, r.keywords, r.excluded_keywords, r.boost
  from site_search_page_rules r
  where r.lang = $2 or r.lang = '*'
  order by r.page_id, (r.lang = '*')
),
promoted as (
  select s.page_id, min(s.priority) as priority
  from site_search_promotions s
  where s.query = $3 and (s.lang = $2 or s.lang = '*')
  group by s.page_id
),
-- Two branches instead of one OR, so the first stays a GIN index scan: text
-- matches, plus (only) the few pages that carry extra keywords.
hit_ids as (
  -- The tsquery is written inline (not read from params): params is a
  -- materialized CTE, and the planner only uses the GIN index when the
  -- right-hand side is this expression (verified with EXPLAIN on 20k docs).
  select d.id
  from site_search_documents d
  where d.lang = $2
    and (select numnode(tsq) from params) > 0
    and d.search_vector @@ websearch_to_tsquery(
          coalesce((select ts_config from site_search_documents where lang = $2 limit 1), 'simple'::regconfig), $1)
  union
  select d.id
  from rules r
  join site_search_documents d on d.page_id = r.page_id and d.kind = 'page' and d.lang = $2
  cross join params p
  where cardinality(r.keywords) > 0 and numnode(p.tsq) > 0
    and (d.search_vector || to_tsvector(p.cfg, array_to_string(r.keywords, ' '))) @@ p.tsq
),
matched as (
  select d.id, d.kind, d.page_id, d.url, d.title, d.content, d.fallback_content,
         d.search_vector || setweight(to_tsvector(p.cfg, array_to_string(coalesce(r.keywords, '{}'), ' ')), 'A') as vec,
         coalesce(r.boost, 1) as boost, coalesce(r.excluded_keywords, '{}') as excluded
  from hit_ids h
  join site_search_documents d on d.id = h.id
  cross join params p
  left join rules r on r.page_id = d.page_id and d.kind = 'page'
),
ranked as (
  select m.id, m.kind, m.page_id, m.url, m.title, m.content, m.fallback_content,
         ts_rank_cd(m.vec, p.tsq, 32) * m.boost as score
  from matched m cross join params p
  where not exists (
    select 1 from unnest(m.excluded) k
    where numnode(phraseto_tsquery(p.cfg, k)) > 0 and p.qvec @@ phraseto_tsquery(p.cfg, k)
  )
),
combined as (
  select r.id, r.url, r.title, r.content, r.fallback_content, r.score, pr.priority as promoted_priority
  from ranked r left join promoted pr on pr.page_id = r.page_id and r.kind = 'page'
  union all
  select d.id, d.url, d.title, d.content, d.fallback_content, 0::real, pr.priority
  from promoted pr
  join site_search_documents d on d.page_id = pr.page_id and d.kind = 'page' and d.lang = $2
  where not exists (select 1 from ranked r where r.id = d.id)
),
page_rows as (
  select c.*, count(*) over () as total
  from combined c
  order by (c.promoted_priority is null), c.promoted_priority, c.score desc, c.title, c.id
  limit $4 offset $5
)
select pr.url, pr.title, pr.score, (pr.promoted_priority is not null) as promoted, pr.total::int as total,
       ts_headline(p.cfg, left(concat_ws(' ', nullif(pr.content, ''), nullif(pr.fallback_content, '')), 20000), p.tsq,
         'MaxWords=30, MinWords=12, MaxFragments=2, FragmentDelimiter=" … ", StartSel=${HL_START}, StopSel=${HL_STOP}') as snippet
from page_rows pr cross join params p
order by (pr.promoted_priority is null), pr.promoted_priority, pr.score desc, pr.title, pr.id`;
  return { text, values: [input.q, input.lang, promoQuery, perPage, (page - 1) * perPage] };
}

export interface SearchRow {
  url: string;
  title: string;
  score: number;
  promoted: boolean;
  total: number;
  snippet: string | null;
}

const ESC: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" };

// HTML-escape everything, then turn the highlight markers into <mark>.
export function snippetToHtml(snippet: string | null): string {
  if (!snippet) return "";
  const esc = snippet.replace(/[&<>"']/g, (c) => ESC[c]);
  return esc.split(HL_START).join("<mark>").split(HL_STOP).join("</mark>");
}

// Indexed URLs carry no locale prefix; non-default languages live under
// "/{locale}" (path-prefix i18n, v15). "/#slug" → "/ru/#slug" matches the
// one-page in-scroll redirect target.
export function localizeUrl(url: string, locale: string, defaultLocale: string): string {
  if (locale === defaultLocale || !url.startsWith("/")) return url;
  return url === "/" ? `/${locale}` : `/${locale}${url}`;
}
