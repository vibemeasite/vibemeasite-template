import { AsyncLocalStorage } from "node:async_hooks";
import { headers } from "next/headers";
import { lookupTenant, normalizeHost, type Tenant } from "./tenant-lookup";
import type { Visibility } from "./visibility";

export { lookupTenant, normalizeHost, type Tenant };

// Multi-tenant mode (template v75, VibeClient shared gift-page host). One
// Vercel project ("vibeclient-pages") serves many sites by Host. Each tenant
// still has its OWN Postgres database (one per tenant inside a shared Neon
// project), so every query, cache entry and revalidation is scoped to the
// tenant resolved from the request's Host header.
//
// With MULTI_TENANT unset this module is inert: isMultiTenant() is false and
// nothing else here is called, so a per-site deployment behaves exactly as
// before.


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
