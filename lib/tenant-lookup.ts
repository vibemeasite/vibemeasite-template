// Host → tenant lookup (template v77: split out of lib/tenant.ts so the
// middleware can use it; no Node-only imports here).
import { parseVisibility, type Visibility } from "./visibility";

export interface Tenant {
  /** draft site id — also the cache-tag namespace. */
  id: string;
  databaseUrl: string;
  cellpyAccountSlug: string;
  indexable: boolean;
  /** Free plan: show the "Made with VibeClient" link (FREE-12). */
  showBadge: boolean;
  /** Tenant's subdomain slug, the badge link's ref. */
  badgeRef: string;
  /** v76: what the free plan may serve; null = everything (lib/visibility.ts). */
  visible: Visibility | null;
  /** v76: a closed page sends every visitor here (the hosted balance page). */
  redirectTo: string | null;
  /** v77: the tenant's active custom domain, when the request came in on
   * another host ({slug}.vibeclient.com); middleware 301s there. */
  canonicalHost: string | null;
}

export function normalizeHost(raw: string | null | undefined): string {
  return (raw ?? "").split(",")[0].trim().toLowerCase().replace(/:\d+$/, "").replace(/\.$/, "");
}

const TTL_MS = 60_000;
const memo = new Map<string, { at: number; tenant: Tenant | null }>();

/** Host → tenant via vibemeasite-mcp's internal lookup, cached 60 s per
 * server instance (a new tenant or domain is live within a minute). */
export async function lookupTenant(host: string): Promise<Tenant | null> {
  if (!host) return null;
  const hit = memo.get(host);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.tenant;

  const base = process.env.SHARED_HOST_LOOKUP_URL;
  const secret = process.env.SHARED_HOST_LOOKUP_SECRET;
  if (!base || !secret) throw new Error("SHARED_HOST_LOOKUP_URL / SHARED_HOST_LOOKUP_SECRET are not set");

  const res = await fetch(`${base}?host=${encodeURIComponent(host)}`, {
    headers: { Authorization: `Bearer ${secret}` },
    cache: "no-store",
  });
  let tenant: Tenant | null = null;
  if (res.ok) {
    const j = (await res.json()) as Partial<Tenant> & { visible?: unknown };
    if (j.id && j.databaseUrl && j.cellpyAccountSlug) {
      tenant = { id: j.id, databaseUrl: j.databaseUrl, cellpyAccountSlug: j.cellpyAccountSlug, indexable: j.indexable === true, showBadge: j.showBadge === true, badgeRef: typeof j.badgeRef === "string" ? j.badgeRef : "",
        visible: parseVisibility(j.visible),
        redirectTo: typeof j.redirectTo === "string" && /^https:\/\//.test(j.redirectTo) ? j.redirectTo : null,
        canonicalHost: typeof j.canonicalHost === "string" && /^[a-z0-9.-]+$/.test(j.canonicalHost) ? j.canonicalHost : null };
    }
  } else if (res.status !== 404) {
    // Lookup outage: don't cache, so the next request retries.
    throw new Error(`tenant lookup failed (${res.status})`);
  }
  memo.set(host, { at: Date.now(), tenant });
  return tenant;
}
