import { describe, expect, it } from "vitest";
import { badgeHref, badgeLabel } from "./vibeclient-badge";

describe("VibeClient badge", () => {
  it("translates by locale, falling back to the base language and then English", () => {
    expect(badgeLabel("fr")).toBe("Créé avec VibeClient");
    expect(badgeLabel("pt-BR")).toBe("Feito com VibeClient");
    expect(badgeLabel("xx")).toBe("Made with VibeClient");
  });
  it("links to /start with the badge attribution", () => {
    const u = new URL(badgeHref("test-nails"));
    expect(u.origin + u.pathname).toBe("https://vibeclient.com/start");
    expect(Object.fromEntries(u.searchParams)).toEqual({
      utm_source: "vibeclient_badge",
      utm_medium: "page",
      utm_campaign: "free_badge",
      ref: "test-nails",
    });
  });
});
