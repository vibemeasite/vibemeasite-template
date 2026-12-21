import { unstable_cache as nextUnstableCache } from "next/cache";
import { currentTenant, isMultiTenant, runWithTenant, tenantTag } from "./tenant";

// Drop-in replacement for next/cache's unstable_cache (same signature).
// Per-site deployments get Next's own function back unchanged. In
// multi-tenant mode every call resolves the tenant first, then caches under
// a tenant-prefixed key and tenant-prefixed tags, with the tenant pinned so
// the database client inside the callback queries that tenant's database.
type Cb = (...args: any[]) => Promise<any>;
type Opts = Parameters<typeof nextUnstableCache>[2];

export function unstable_cache<T extends Cb>(cb: T, keyParts?: string[], options?: Opts): T {
  if (!isMultiTenant()) return nextUnstableCache(cb, keyParts, options);
  return (async (...args: Parameters<T>) => {
    const tenant = await currentTenant();
    const scoped = nextUnstableCache(cb, [`t:${tenant.id}`, ...(keyParts ?? [])], {
      ...options,
      tags: options?.tags?.map((tag) => tenantTag(tenant.id, tag)),
    });
    return runWithTenant(tenant, () => scoped(...args));
  }) as T;
}
