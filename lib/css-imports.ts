// CSS @import handling (v70). Site CSS may @import Google Fonts only — the
// same rule vibemeasite-mcp / apps/web (block-validator) enforce when CSS is
// saved; re-checked here for header/body CSS, which this template renders
// straight from the site DB.
//
// Browsers ignore an @import that isn't at the very top of its stylesheet,
// so every place that assembles CSS moves the @import statements first.

export const CSS_IMPORT_ALLOWED_HOST = "fonts.googleapis.com";

// One @import statement, including Google Fonts URLs that contain ";"
// inside quotes or url() (e.g. "wght@400;700").
const IMPORT_STATEMENT_RE = /@import\s+(?:url\(\s*(?:"[^"]*"|'[^']*'|[^)]*)\s*\)|"[^"]*"|'[^']*')[^;{}]*;?/gi;

// Same as packages/block-validator's findDisallowedCssImport: returns the
// offending import (or URL), null when every @import is Google Fonts.
export function findDisallowedCssImport(css: string): string | null {
  const stripped = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const tokenRe = /@(?:\\[0-9a-f]{1,6}\s?|\\.|[a-z-])*/gi;
  let m: RegExpExecArray | null;
  while ((m = tokenRe.exec(stripped)) !== null) {
    const word = m[0].toLowerCase();
    if (word === "@") continue;
    if (word.includes("\\")) return m[0];
    if (word !== "@import") continue;
    const rest = stripped.slice(m.index + m[0].length);
    const urlMatch = /^\s*(?:url\(\s*(["']?)([^"')\s]+)\1\s*\)|(["'])([^"']+)\3)/i.exec(rest);
    const raw = urlMatch ? (urlMatch[2] ?? urlMatch[4]) : null;
    if (!raw) return "@import" + rest.slice(0, 60).split(";")[0];
    let ok = false;
    try {
      const u = new URL(raw);
      ok = u.protocol === "https:" && u.hostname === CSS_IMPORT_ALLOWED_HOST && !u.username && !u.password && !u.port;
    } catch {
      ok = false;
    }
    if (!ok) return raw;
  }
  return null;
}

// Splits CSS into its @import statements (each ending in ";") and the rest.
export function splitImports(css: string): { imports: string[]; rest: string } {
  const imports: string[] = [];
  const rest = css.replace(IMPORT_STATEMENT_RE, (stmt) => {
    const s = stmt.trim();
    imports.push(s.endsWith(";") ? s : `${s};`);
    return "";
  });
  return { imports, rest };
}

// Joins CSS chunks into one stylesheet with every @import moved to the top.
export function joinCssWithImportsFirst(chunks: string[]): string {
  const imports: string[] = [];
  const bodies: string[] = [];
  for (const chunk of chunks) {
    if (!chunk) continue;
    const { imports: i, rest } = splitImports(chunk);
    imports.push(...i);
    if (rest.trim()) bodies.push(rest);
  }
  return [...new Set(imports), ...bodies].join("\n");
}
