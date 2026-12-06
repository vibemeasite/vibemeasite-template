import { getSearchConfig, runSearch, emptyResponse, type SearchResponse } from "../lib/search-query";
import { normalizeQuery, SEARCH_MAX_PAGE } from "../lib/search-sql";
import { searchStrings, fill, type SearchStrings } from "../lib/search-i18n";
import type { SearchParamsRecord } from "../lib/entries-query";

// Site search (v67, Pro plan) — visitor UI. Everything renders server-side
// and works without JavaScript (GET form, Previous/Next links);
// public/site-search.js progressively enhances the /search page with
// no-reload results, a loading state and "Show more". All styling is under
// .vms-search* classes in globals.css (no global selectors, no new deps).

const SearchIcon = () => (
  <svg className="vms-search-icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
    <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" />
    <path d="M20 20l-3.6-3.6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

function SearchForm({ action, q, s, autoFocus }: { action: string; q: string; s: SearchStrings; autoFocus?: boolean }) {
  return (
    <form className="vms-search-form" role="search" method="get" action={action}>
      <input
        className="vms-search-input"
        type="search"
        name="q"
        defaultValue={q}
        placeholder={s.placeholder}
        aria-label={s.search}
        maxLength={100}
        autoComplete="off"
        autoFocus={autoFocus}
      />
      <button className="vms-search-submit" type="submit">
        <SearchIcon />
        <span>{s.search}</span>
      </button>
    </form>
  );
}

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

// The /search page (virtual route in app/[[...path]]/page.tsx — like the blog
// archives — so "/ru/search" works the same as "/search").
export async function SearchPage({ searchParams, locale, defaultLocale }: { searchParams: SearchParamsRecord; locale: string; defaultLocale: string }) {
  const cfg = await getSearchConfig();
  const s = searchStrings(locale, cfg?.labels);
  const prefix = locale === defaultLocale ? "" : `/${locale}`;
  const action = `${prefix}/search`;
  const q = normalizeQuery(first(searchParams.q));
  const pageNum = Number.parseInt(first(searchParams.page) ?? "1", 10);
  const page = Number.isFinite(pageNum) ? Math.min(Math.max(pageNum, 1), SEARCH_MAX_PAGE) : 1;

  let res: SearchResponse = emptyResponse(q, locale);
  let failed = false;
  if (q) {
    try {
      res = await runSearch(q, locale, page, defaultLocale);
    } catch (err) {
      console.error("search page failed:", err instanceof Error ? err.message : err);
      failed = true;
    }
  }

  const status = failed
    ? s.error
    : !q
      ? ""
      : res.total === 0
        ? fill(s.noResults, { q })
        : fill(res.total === 1 ? s.oneResultFor : s.resultsFor, { n: res.total, q });
  const pageHref = (p: number) => `${action}?q=${encodeURIComponent(q)}${p > 1 ? `&page=${p}` : ""}`;

  return (
    <section
      className="vms-search-page"
      data-vms-search=""
      data-lang={locale}
      data-page={res.page}
      data-page-count={res.pageCount}
      data-strings={JSON.stringify({ resultsFor: s.resultsFor, oneResultFor: s.oneResultFor, noResults: s.noResults, noResultsHint: s.noResultsHint, error: s.error, loading: s.loading, pinned: s.pinned })}
    >
      <h1 className="vms-search-title">{s.pageTitle}</h1>
      <SearchForm action={action} q={q} s={s} autoFocus={!q} />
      <p className={`vms-search-status${failed ? " vms-search-status--error" : ""}`} role="status" aria-live="polite">
        {status}
      </p>
      {q && !failed && res.total === 0 ? <p className="vms-search-hint">{s.noResultsHint}</p> : null}
      <ol className="vms-search-results">
        {res.results.map((r) => (
          <li className={`vms-search-result${r.promoted ? " vms-search-result--pinned" : ""}`} key={r.url}>
            {r.promoted ? <span className="vms-search-pinned">{s.pinned}</span> : null}
            <a className="vms-search-result-title" href={r.url}>{r.title || r.url}</a>
            <div className="vms-search-result-url">{r.url}</div>
            {r.snippetHtml ? <p className="vms-search-snippet" dangerouslySetInnerHTML={{ __html: r.snippetHtml }} /> : null}
          </li>
        ))}
      </ol>
      {res.pageCount > 1 ? (
        <nav className="vms-search-pager" aria-label={s.pageTitle}>
          {res.page > 1 ? <a className="vms-search-prev" href={pageHref(res.page - 1)}>{s.prev}</a> : <span />}
          {res.page < Math.min(res.pageCount, SEARCH_MAX_PAGE) ? <a className="vms-search-next" href={pageHref(res.page + 1)}>{s.next}</a> : null}
        </nav>
      ) : null}
      <button className="vms-search-more" type="button" hidden>{s.loadMore}</button>
      <script src="/site-search.js" defer />
    </section>
  );
}

// A search box placed inside a page section: the block's HTML carries
// <div data-site-search></div> (vibemeasite-mcp's add_search_box), swapped
// for this by components/CellpyBlock.tsx. Submits to /search. Renders
// nothing while search is off (e.g. after a downgrade).
export async function SiteSearchBox({ locale, defaultLocale, placeholder }: { locale: string; defaultLocale: string; placeholder?: string }) {
  const cfg = await getSearchConfig();
  if (!cfg?.enabled) return null;
  const s = searchStrings(locale, cfg.labels);
  const prefix = locale === defaultLocale ? "" : `/${locale}`;
  // The owner's custom placeholder is written in the default language; other
  // languages keep the built-in (translated) one.
  const ph = placeholder && locale === defaultLocale ? placeholder : null;
  return (
    <div className="vms-search-box">
      <SearchForm action={`${prefix}/search`} q="" s={ph ? { ...s, placeholder: ph } : s} />
    </div>
  );
}

// The same box as an HTML string, for CellpyBlock to splice in place of a
// marker. Used instead of splitting the block around the marker because a
// designer may nest the marker deep inside the block (e.g. under a heading
// in a <section><div>), and splitting there would cut the surrounding
// elements in half. The box is a plain GET form, so a static string loses
// nothing. Empty string while search is off.
const escHtml = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export async function searchBoxHtml(locale: string, defaultLocale: string, placeholder?: string): Promise<string> {
  const cfg = await getSearchConfig();
  if (!cfg?.enabled) return "";
  const s = searchStrings(locale, cfg.labels);
  const action = `${locale === defaultLocale ? "" : `/${locale}`}/search`;
  const ph = placeholder && locale === defaultLocale ? placeholder : s.placeholder;
  return (
    `<div class="vms-search-box"><form class="vms-search-form" role="search" method="get" action="${escHtml(action)}">` +
    `<input class="vms-search-input" type="search" name="q" placeholder="${escHtml(ph)}" aria-label="${escHtml(s.search)}" maxlength="100" autocomplete="off">` +
    `<button class="vms-search-submit" type="submit"><svg class="vms-search-icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">` +
    `<circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"></circle><path d="M20 20l-3.6-3.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"></path></svg>` +
    `<span>${escHtml(s.search)}</span></button></form></div>`
  );
}

// Header search icon (layout → MobileNav). Plain link to /search; the page
// focuses its input. No JS.
export function headerSearchLink(cfg: { enabled: boolean; headerIcon: boolean; labels: Record<string, Record<string, string>> } | null, locale: string, defaultLocale: string): { href: string; label: string } | null {
  if (!cfg?.enabled || !cfg.headerIcon) return null;
  return { href: `${locale === defaultLocale ? "" : `/${locale}`}/search`, label: searchStrings(locale, cfg.labels).search };
}
