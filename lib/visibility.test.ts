import { describe, expect, it } from "vitest";
import { filterContainers, filterLocales, filterMenu, filterPages, pageVisible, parseVisibility } from "./visibility";

const v = { hiddenPages: ["about"], hiddenContainers: ["home-c"], hiddenLanguages: ["es", "de"] };

describe("visibility", () => {
  it("is the identity when nothing is hidden", () => {
    expect(pageVisible(null, "x")).toBe(true);
    expect(filterContainers(null, [{ cellpyContainerSlug: "z" }])).toHaveLength(1);
    expect(filterLocales(null, ["en", "de"], "en")).toEqual(["en", "de"]);
    expect(parseVisibility({ hiddenPages: [], hiddenContainers: [], hiddenLanguages: [] })).toBeNull();
  });
  it("parses only complete lists", () => {
    expect(parseVisibility(v)).toEqual(v);
    expect(parseVisibility({ hiddenPages: ["a"] })).toBeNull();
    expect(parseVisibility(null)).toBeNull();
  });
  it("hides listed pages, containers, locales and menu items; keeps the rest and the default locale", () => {
    expect(pageVisible(v, "about")).toBe(false);
    expect(pageVisible(v, "unknown-page")).toBe(true);
    expect(filterPages(v, [{ slug: "home" }, { slug: "about" }])).toEqual([{ slug: "home" }]);
    expect(filterContainers(v, [{ cellpyContainerSlug: "home-a" }, { cellpyContainerSlug: "home-c" }, { cellpyContainerSlug: "untracked" }]))
      .toEqual([{ cellpyContainerSlug: "home-a" }, { cellpyContainerSlug: "untracked" }]);
    expect(filterLocales(v, ["de", "en", "fr", "es"], "de")).toEqual(["de", "en", "fr"]);
    const menu = [
      { pageSlug: "home", children: [] },
      { pageSlug: null, children: [{ pageSlug: "about", children: [] }] },
      { pageSlug: null, children: [{ pageSlug: "home", children: [] }] },
    ];
    expect(filterMenu(v, menu)).toEqual([menu[0], menu[2]]);
  });
});
