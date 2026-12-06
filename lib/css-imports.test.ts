import { describe, it, expect } from "vitest";
import { scopeCss } from "./css-scope";
import { findDisallowedCssImport, splitImports, joinCssWithImportsFirst } from "./css-imports";

const GF = "https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;700&display=swap";
const W = "cellpy-block-a";

describe("scopeCss with @import (v70)", () => {
  it("keeps the rule after an @import scoped (was leaking onto the page)", () => {
    const out = scopeCss(`@import url('${GF}');\n.x { color: red; }\nh2 { margin: 0 }`, W);
    expect(out).toContain(`.${W} .x {`);
    expect(out).toContain(`.${W} h2 {`);
    expect(out).not.toMatch(/(^|\})\s*\.x \{/m);
  });

  it("moves @import to the very top, intact (';' inside the URL)", () => {
    const out = scopeCss(`.a { color: red }\n@import url('${GF}');\n.b { color: blue }`, W);
    expect(out.startsWith(`@import url('${GF}');`)).toBe(true);
    expect(out).toContain(`.${W} .a {`);
    expect(out).toContain(`.${W} .b {`);
  });

  it("handles string-form and bare url() imports", () => {
    expect(scopeCss(`@import "${GF}";.a{b:c}`, W)).toBe(`@import "${GF}";\n.${W} .a {b:c}`);
    expect(scopeCss(`@import url(https://fonts.googleapis.com/css?family=Roboto);.a{b:c}`, W))
      .toBe(`@import url(https://fonts.googleapis.com/css?family=Roboto);\n.${W} .a {b:c}`);
  });

  it("other statement at-rules no longer swallow the next selector", () => {
    const out = scopeCss(`@layer base, theme;\n.x { color: red }`, W);
    expect(out).toContain("@layer base, theme;");
    expect(out).toContain(`.${W} .x {`);
  });

  it("CSS without @import is unchanged", () => {
    const css = `.a { color: red }\n@media (min-width: 600px) { .b { c: d } }\n@keyframes k { from { opacity: 0 } to { opacity: 1 } }`;
    expect(scopeCss(css, W)).toBe(
      `.${W} .a {color: red}@media (min-width: 600px) {.${W} .b {c: d}}@keyframes k {from {opacity: 0}to {opacity: 1}}`,
    );
  });
});

describe("header/body CSS imports", () => {
  it("allows only Google Fonts", () => {
    expect(findDisallowedCssImport(`@import url('${GF}');`)).toBeNull();
    expect(findDisallowedCssImport(`@import url('https://evil.example/x.css');`)).not.toBeNull();
    expect(findDisallowedCssImport(`@\\69mport url('https://evil.example/x.css');`)).not.toBeNull();
  });

  it("splitImports keeps ';' inside quoted URLs", () => {
    const { imports, rest } = splitImports(`@import url('${GF}');\nbody { margin: 0 }`);
    expect(imports).toEqual([`@import url('${GF}');`]);
    expect(rest.trim()).toBe("body { margin: 0 }");
  });

  it("joinCssWithImportsFirst puts imports before :root and dedupes", () => {
    const out = joinCssWithImportsFirst([
      ":root { --color-primary: #000; }",
      `@import url('${GF}');\n.nav-top { font-family: 'DM Sans' }`,
      `@import url('${GF}');\nbody { background: #fff }`,
    ]);
    const lines = out.split("\n");
    expect(lines[0]).toBe(`@import url('${GF}');`);
    expect(out.match(/@import/g)?.length).toBe(1);
    expect(out.indexOf(":root")).toBeGreaterThan(out.indexOf("@import"));
    expect(out).toContain(".nav-top");
    expect(out).toContain("body { background: #fff }");
  });

  it("without imports, output equals the old join", () => {
    const chunks = [":root { --a: 1; }", ".nav-top { x: y }", "", "body { z: w }"];
    expect(joinCssWithImportsFirst(chunks)).toBe(chunks.filter(Boolean).join("\n"));
  });
});
