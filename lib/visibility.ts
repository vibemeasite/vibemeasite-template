// Free-plan visibility (template v76, VibeClient STEP 15 / FREE-10).
//
// When a paid VibeClient page drops back to the free plan, content beyond the
// free limits is kept but not served (the same "downgrade keeps data" rule as
// site search). vibemeasite-mcp decides WHAT is hidden and sends the lists in
// the tenant lookup; this module only filters query results against them.
// Lists name what to HIDE, so anything the lookup doesn't know about stays
// visible. null = nothing hidden (every per-site deployment, every paid
// tenant), and every helper is then the identity.

export interface Visibility {
  hiddenPages: string[];
  hiddenContainers: string[];
  /** Never contains the default locale. */
  hiddenLanguages: string[];
}

export function parseVisibility(raw: unknown): Visibility | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const list = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : null);
  const hiddenPages = list(r.hiddenPages), hiddenContainers = list(r.hiddenContainers), hiddenLanguages = list(r.hiddenLanguages);
  if (!hiddenPages || !hiddenContainers || !hiddenLanguages) return null;
  if (!hiddenPages.length && !hiddenContainers.length && !hiddenLanguages.length) return null;
  return { hiddenPages, hiddenContainers, hiddenLanguages };
}

export function pageVisible(v: Visibility | null, slug: string): boolean {
  return !v || !v.hiddenPages.includes(slug);
}

export function filterContainers<T extends { cellpyContainerSlug: string }>(v: Visibility | null, list: T[]): T[] {
  return v ? list.filter((c) => !v.hiddenContainers.includes(c.cellpyContainerSlug)) : list;
}

export function filterPages<T extends { slug: string }>(v: Visibility | null, list: T[]): T[] {
  return v ? list.filter((p) => !v.hiddenPages.includes(p.slug)) : list;
}

export function filterLocales(v: Visibility | null, available: string[], defaultLocale: string): string[] {
  if (!v) return available;
  const hide = new Set(v.hiddenLanguages.map((l) => l.toLowerCase()));
  return available.filter((l) => l.toLowerCase() === defaultLocale.toLowerCase() || !hide.has(l.toLowerCase()));
}

interface MenuLike { pageSlug: string | null; children: MenuLike[] }

/** Drops menu items that link to a hidden page; a category header stays
 * while it still has a visible child. */
export function filterMenu<T extends MenuLike>(v: Visibility | null, nodes: T[]): T[] {
  if (!v) return nodes;
  const out: T[] = [];
  for (const n of nodes) {
    const children = filterMenu(v, n.children as T[]);
    if (n.pageSlug ? pageVisible(v, n.pageSlug) : children.length > 0) out.push({ ...n, children });
  }
  return out;
}
