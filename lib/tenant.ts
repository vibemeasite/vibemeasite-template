import { AsyncLocalStorage } from "node:async_hooks";
import { headers } from "next/headers";
import { parseVisibility, type Visibility } from "./visibility";

// Multi-tenant mode (template v75, VibeClient shared gift-page host). One
// Vercel project ("vibeclient-pages") serves many sites by Host. Each tenant
// still has its OWN Postgres database (one per tenant inside a shared Neon
// project), so every query, cache entry and revalidation is scoped to the
// tenant resolved from the request's Host header.
//
// With MULTI_TENANT unset this module is inert: isMultiTenant() is false and
// nothing else here is called, so a per-site deployment behaves exactly as
// before.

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
}

export class TenantNotFoundError extends Error {
  constructor(host: string) {
    super(`No site is set up for ${host}`);
    this.name = "TenantNotFoundError";
  }
}

export function isMultiTenant(): boolean {
  return process.env.MULTI_TENANT === "1";
}

const store = new AsyncLocalStorage<Tenant>();

/** Runs fn with the tenant pinned, so code that can't call headers() (inside
 * unstable_cache) still knows which tenant it serves. */
export function runWithTenant<T>(tenant: Tenant, fn: () => T): T {
  return store.run(tenant, fn);
}

/** Cache tag for one tenant. Prefixing every tag keeps one tenant's
 * revalidation from flushing another tenant's pages. */
export function tenantTag(tenantId: string, tag: string): string {
  return `t:${tenantId}:${tag}`;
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
        redirectTo: typeof j.redirectTo === "string" && /^https:\/\//.test(j.redirectTo) ? j.redirectTo : null };
    }
  } else if (res.status !== 404) {
    // Lookup outage: don't cache, so the next request retries.
    throw new Error(`tenant lookup failed (${res.status})`);
  }
  memo.set(host, { at: Date.now(), tenant });
  return tenant;
}

/** The current request's tenant, or null when the Host isn't set up. */
export async function tenantOrNull(): Promise<Tenant | null> {
  const pinned = store.getStore();
  if (pinned) return pinned;
  const h = await headers();
  return lookupTenant(normalizeHost(h.get("x-forwarded-host") ?? h.get("host")));
}

/** The current tenant's free-plan visibility; null off the shared host. */
export async function visibility(): Promise<Visibility | null> {
  if (!isMultiTenant()) return null;
  return (await tenantOrNull())?.visible ?? null;
}

export async function currentTenant(): Promise<Tenant> {
  const t = await tenantOrNull();
  if (t) return t;
  const h = await headers();
  throw new TenantNotFoundError(normalizeHost(h.get("x-forwarded-host") ?? h.get("host")));
}

/** Cellpy account whose CDN holds this site's blocks. */
export async function cellpyAccountSlug(): Promise<string> {
  if (!isMultiTenant()) return process.env.CELLPY_ACCOUNT_SLUG!;
  return (await currentTenant()).cellpyAccountSlug;
}
