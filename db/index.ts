import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";
import { currentTenant, isMultiTenant } from "../lib/tenant";

// Set directly by vibemeasite-mcp on the Vercel project at provisioning
// time (US-VMAS-DEPLOY-04) — this is this site's own dedicated database,
// not shared with any other VibeMeASite site.
//
// Multi-tenant mode (v75): there is no POSTGRES_URL; each query picks the
// current tenant's own database when it runs. drizzle's neon-http session
// only calls client.query(sql, params, config) (and client.transaction for
// db.batch, which this template doesn't use), so a small router object with
// the same two methods is enough.
function routedClient() {
  const clients = new Map<string, NeonQueryFunction<false, false>>();
  const pick = async () => {
    const { databaseUrl } = await currentTenant();
    let c = clients.get(databaseUrl);
    if (!c) {
      c = neon(databaseUrl);
      clients.set(databaseUrl, c);
    }
    return c;
  };
  return {
    query: async (query: string, params?: unknown[], config?: any) => (await pick()).query(query, params as any[], config),
    transaction: async (queries: any, config?: any) => (await pick()).transaction(queries, config),
  };
}

export const db = isMultiTenant()
  ? drizzle(routedClient() as unknown as NeonQueryFunction<false, false>, { schema })
  : drizzle(neon(process.env.POSTGRES_URL!), { schema });
