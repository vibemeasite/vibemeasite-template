import type { Metadata } from "next";
import { notFound, redirect, permanentRedirect } from "next/navigation";
import { cookies } from "next/headers";
import { SitePage, ScrollPage } from "../../components/SitePage";
import { getSiteSettings, getScrollPages, getPageBySlug } from "../../lib/queries";
import { pageMetadata, blogArchiveMetadata } from "../../lib/seo";
import { splitLocalePath, isLocaleShaped, getCurrentLocale, resolveTranslation } from "../../lib/locale";
import { BlogIndexPosts } from "../../components/BlogIndexPosts";
import { BlogArchive } from "../../components/BlogArchive";
import { BlogPostChrome } from "../../components/BlogPostChrome";
import { TripPage } from "../../components/TripPage";
import { SearchPage } from "../../components/SiteSearch";
import { getSearchConfig } from "../../lib/search-query";
import { searchStrings } from "../../lib/search-i18n";
import type { PostMeta } from "../../lib/blog-render";

// Path-prefix i18n (template v15) — one optional-catch-all route now serves
// every page in every language: "/" and "/{slug}" (default locale) plus
// "/{locale}" and "/{locale}/{slug}". It replaces the old app/page.tsx +
// app/[slug]/page.tsx pair (a "/[locale]" segment can't sit beside
// "/[slug]" — Next forbids two differently-named dynamic segments at one
// level — so the locale has to be parsed out of a catch-all instead).
//
// force-dynamic, carried over from the old app/page.tsx: without it "/"
// prerenders as a fully static route whose Full Route Cache was observed
// on a live deploy to NOT pick up revalidateTag() for container-tagged
// content (settings-tagged content did propagate). A dynamic segment
// rendered per request has only unstable_cache in play and doesn't hit
// that bug.
export const dynamic = "force-dynamic";

interface RouteCtx {
  params: Promise<{ path?: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

async function resolve(pathSegs: string[]) {
  const settings = await getSiteSettings();
  const availableLocales = (settings.availableLocales as string[] | null) ?? [];
  const { locale, isPrefixed, restSegments } = splitLocalePath(
    pathSegs,
    availableLocales,
    settings.defaultLocale
  );
  const slugSegs = isPrefixed ? restSegments : pathSegs;
  const slug = slugSegs.length ? slugSegs.join("/") : "home";
  // The path WITHOUT any locale prefix — what lib/seo.ts / app/sitemap.ts
  // hang the "/{locale}" prefixes off when they build canonical + hreflang.
  const urlPath = slugSegs.length ? `/${slugSegs.join("/")}` : "/";
  return { settings, availableLocales, locale, isPrefixed, slug, slugSegs, urlPath };
}

// BSA Phase 22 — /blog/tag/{t} and /blog/category/{c} are virtual archive
// URLs, not `pages` rows (Decision 7/8 in dev-steps-phase22-blog.txt): they
// have to live inside this SAME locale-stripping catch-all (a second,
// differently-named dynamic segment can't sit beside this one — the exact
// constraint that forced path-prefix i18n onto one catch-all to begin
// with), so "/uk/blog/tag/x" resolves identically to "/blog/tag/x". A bare
// "/blog/tag" or "/blog/category" (no third segment) falls through to the
// normal getPageBySlug("blog/tag") lookup below and 404s — nobody links there.
function matchBlogArchive(slugSegs: string[]): { kind: "tag" | "category"; value: string } | null {
  if (slugSegs[0] !== "blog") return null;
  if ((slugSegs[1] === "tag" || slugSegs[1] === "category") && slugSegs[2]) {
    return { kind: slugSegs[1], value: slugSegs[2] };
  }
  return null;
}

// Site search (v67) — "/search" (and "/{locale}/search") is a virtual page,
// like the blog archives above, served only while search is enabled; with
// search off the path falls through to the normal page lookup (a real page
// slugged "search", or 404).
function isSearchPath(slugSegs: string[]): boolean {
  return slugSegs.length === 1 && slugSegs[0] === "search";
}

export async function generateMetadata({ params }: RouteCtx): Promise<Metadata> {
  const { path } = await params;
  const { slug, slugSegs, urlPath } = await resolve(path ?? []);
  const archive = matchBlogArchive(slugSegs);
  if (archive) return blogArchiveMetadata(archive.kind, archive.value, urlPath);
  if (isSearchPath(slugSegs)) {
    const cfg = await getSearchConfig();
    if (cfg?.enabled) {
      const { settings, availableLocales } = await resolve(path ?? []);
      const locale = await getCurrentLocale(settings.defaultLocale, availableLocales);
      return { title: searchStrings(locale, cfg.labels).pageTitle, robots: { index: false, follow: true } };
    }
  }
  return pageMetadata(slug, urlPath);
}

export default async function SiteRoute({ params, searchParams }: RouteCtx) {
  const { path } = await params;
  const sp = await searchParams;
  const pathSegs = path ?? [];
  const { settings, availableLocales, locale, isPrefixed, slug, slugSegs } = await resolve(pathSegs);
  const defaultLocale = settings.defaultLocale;
  const localePrefix = locale === defaultLocale ? "" : `/${locale}`;

  // "/en/pricing" — the default locale explicitly prefixed. Its canonical
  // form is the bare path; permanent-redirect there. (middleware leaves
  // this to the route because it doesn't know the site's default locale.)
  if (isPrefixed && locale === defaultLocale) {
    permanentRedirect(pathSegs.length > 1 ? `/${pathSegs.slice(1).join("/")}` : "/");
  }

  // Sticky language for bare in-content links. A visitor whose cellpy_lang
  // cookie is a real non-default locale, landing on an UN-prefixed URL
  // (they clicked a "/pricing" link authored inside a block), is sent to
  // the prefixed version so they stay in their language. Googlebot carries
  // no cookie, so a crawler always sees the un-prefixed URL rendered as the
  // default language — exactly what its canonical + hreflang declare.
  if (!isPrefixed) {
    const cookieLang = (await cookies()).get("cellpy_lang")?.value;
    if (cookieLang && cookieLang !== defaultLocale && availableLocales.includes(cookieLang)) {
      redirect(`/${cookieLang}${pathSegs.length ? `/${pathSegs.join("/")}` : ""}`);
    }
  }

  // BSA Phase 22 — checked AFTER the two locale-normalization redirects
  // above (not before, where an earlier draft of this had it): a virtual
  // archive URL still needs "/en/blog/tag/x" -> "/blog/tag/x" canonicalization
  // and the sticky-language-cookie redirect, same as any other page, before
  // it short-circuits past the getPageBySlug lookup below.
  const archive = matchBlogArchive(slugSegs);
  if (archive) {
    return <BlogArchive kind={archive.kind} value={archive.value} searchParams={sp} />;
  }

  if (isSearchPath(slugSegs) && (await getSearchConfig())?.enabled) {
    const searchLocale = await getCurrentLocale(defaultLocale, availableLocales);
    return <SearchPage searchParams={sp} locale={searchLocale} defaultLocale={defaultLocale} />;
  }

  const result = await getPageBySlug(slug);
  if (!result) {
    // A locale-shaped leading segment that isn't one of the site's
    // languages (a stale bookmark, "?lang=xx" junk funnelled here by
    // middleware, a language the site might add later) — send it to the
    // bare path rather than 404. Kept temporary: the segment isn't a
    // known-dead URL, and it could become a real locale.
    if (!isPrefixed && pathSegs.length > 0 && isLocaleShaped(pathSegs[0])) {
      redirect(pathSegs.length > 1 ? `/${pathSegs.slice(1).join("/")}` : "/");
    }
    notFound();
  }

  // BSA Phase 22 — checked BEFORE the one-page-mode in-scroll redirect
  // below (an earlier version of this route had it after, which broke the
  // blog index/posts on any one-page-mode site — "blog"/"blog/{post_slug}"
  // pages have no in-page anchor to redirect to, so they'd bounce to a dead
  // "/#blog" fragment on the home page instead of rendering). A blog page
  // structurally can never be an in-scroll section, regardless of whatever
  // its own `inScroll` column happens to hold (e.g. a "blog" page that
  // pre-dated enable_blog, created via the general add_page, defaults to
  // inScroll: true — enable_blog only adopts such a page's title, per
  // Decision 11, so this check is the actual authority, not that column).
  //
  // "blog" is the reserved blog-index page slug (US-VMAS-BLOG-01); its own
  // sections (an optional owner-authored intro) render through the normal
  // SitePage pipeline, with the paginated published-post grid appended
  // after. A "blog/{post_slug}" page carries `seo_meta.post` and renders
  // wrapped in byline/tag/category chrome (US-VMAS-BLOG-06 AC1) — still via
  // the same SitePage output for its sections, unchanged.
  if (slug === "blog") {
    return (
      <>
        <SitePage slug={slug} searchParams={sp} />
        <BlogIndexPosts searchParams={sp} />
      </>
    );
  }
  const postMeta = (result.page.seoMeta as { post?: PostMeta } | null)?.post;
  if (postMeta) {
    const postLocale = await getCurrentLocale(defaultLocale, availableLocales);
    // update_blog_post's `lang` param writes into the same title_translations
    // column as a regular page title (see set_header_translations) — resolve
    // it the same way pageMetadata() already does for the <title> tag,
    // otherwise the visible <h1> stays stuck in the default language.
    const postTitle = resolveTranslation(result.page.title, result.page.titleTranslations, postLocale);
    return (
      <BlogPostChrome title={postTitle} post={postMeta} locale={postLocale}>
        <SitePage slug={slug} searchParams={sp} />
      </BlogPostChrome>
    );
  }

  // BSA Phase 27 — a "trips/{slug}" page (seo_meta.trip, set by
  // vibemeasite-mcp's create_trip) renders inside the Travel Kit chrome:
  // header, schematic route map, stops, then its own sections. Like a blog
  // post, it can never be an in-scroll section, so this sits before the
  // one-page-mode handling below.
  if ((result.page.seoMeta as { trip?: { slug?: string } } | null)?.trip) {
    const tripLocale = await getCurrentLocale(defaultLocale, availableLocales);
    return (
      <TripPage pageSlug={slug} locale={tripLocale} defaultLocale={defaultLocale}>
        <SitePage slug={slug} searchParams={sp} />
      </TripPage>
    );
  }

  if (settings.layoutMode === "one-page") {
    // "/" (and "/{locale}") render every in-scroll page's sections
    // concatenated with anchor targets, same as the old app/page.tsx.
    if (slug === "home") {
      return <ScrollPage sections={await getScrollPages()} searchParams={sp} />;
    }
    // A direct hit on an in-scroll page's own URL redirects to its anchor
    // on the (locale-appropriate) home page instead of rendering twice.
    if (result.page.inScroll) {
      redirect(`${localePrefix}/#${slug}`);
    }
  }

  return <SitePage slug={slug} searchParams={sp} />;
}
