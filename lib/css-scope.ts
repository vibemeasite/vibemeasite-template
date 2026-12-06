import { splitImports } from "./css-imports";

const NL = String.fromCharCode(10);

// Direct TypeScript port of wp-cellpy's Cellpy_Css_Scope
// (wp-cellpy/plugin/cellpy-blocks/includes/class-cellpy-css-scope.php) —
// same regex/brace-depth rewrite, not a full CSS parser, matching the
// complexity the platform's own block validator already accepts.
// Approximates the isolation Shadow DOM gives the client-side JS runtime,
// without requiring JS — see ADR-wordpress-plugin-backend-rendering.md for
// why this repo renders server-side instead of using runtime.js.

export function scopeCss(rawCss: string, wrapper: string): string {
  // v70 — @import statements (Google Fonts only, enforced at publish) are
  // pulled out first and put back at the top: left in place, a top-level
  // statement ending in ";" was glued onto the next rule's selector, which
  // then went out UNSCOPED (leaking onto the whole page), and a browser
  // ignores an @import that isn't first anyway.
  const { imports, rest: css } = splitImports(rawCss);
  let depth = 0;
  let buffer = "";
  let output = "";
  let atRuleDepth: number | null = null;
  // @keyframes bodies hold keyframe selectors (0%, 50%, 100%), not element
  // selectors — prefixing them (".wrapper 0%") makes the browser drop every
  // keyframe, silently killing the animation. Pass those through untouched.
  let atRuleIsKeyframes = false;

  for (let i = 0; i < css.length; i++) {
    const ch = css[i];

    if (ch === "{") {
      const trimmed = buffer.trim();

      if (depth === 0) {
        if (trimmed.startsWith("@")) {
          // @media / @supports prelude — never scoped; its inner selectors
          // are scoped individually as they close, below.
          output += trimmed + " {";
          atRuleDepth = depth;
          atRuleIsKeyframes = /^@(-[a-z]+-)?keyframes\b/i.test(trimmed);
        } else {
          output += scopeSelectorList(trimmed, wrapper) + " {";
        }
      } else if (atRuleDepth !== null && depth === atRuleDepth + 1 && atRuleIsKeyframes) {
        output += trimmed + " {";
      } else if (atRuleDepth !== null && depth === atRuleDepth + 1) {
        // A rule nested directly inside an @-rule's body — its selector
        // list must be scoped too.
        output += scopeSelectorList(trimmed, wrapper) + " {";
      } else {
        // Plain declaration block (depth 2+, or depth 1 with no enclosing
        // @-rule) — nothing to scope, pass through.
        output += trimmed + "{";
      }

      buffer = "";
      depth++;
      continue;
    }

    if (ch === "}") {
      depth--;
      output += buffer.trim() + "}";
      buffer = "";

      if (atRuleDepth !== null && depth === atRuleDepth) {
        atRuleDepth = null;
        atRuleIsKeyframes = false;
      }
      continue;
    }

    // Any other top-level statement at-rule (@charset, @layer a, b;,
    // @namespace …) ends at ";" — emit it as-is so it never becomes part of
    // the next rule's selector.
    if (ch === ";" && depth === 0 && buffer.trim().startsWith("@")) {
      output += buffer.trim() + ";";
      buffer = "";
      continue;
    }

    buffer += ch;
  }

  return imports.length ? imports.join(NL) + NL + output : output;
}

function scopeSelectorList(selectors: string, wrapper: string): string {
  if (selectors === "") return selectors;

  const parts = selectors.split(",").map((s) => s.trim());

  const scoped = parts.map((sel) => {
    if (sel === "") return sel;

    // :host targets the wrapper element itself, not a descendant of it.
    if (/^:host\b/.test(sel)) {
      return sel.replace(/^:host\b/, `.${wrapper}`);
    }

    // Idempotency: never double-prefix already-scoped content.
    if (sel.startsWith(`.${wrapper}`)) {
      return sel;
    }

    return `.${wrapper} ${sel}`;
  });

  return scoped.join(", ");
}
