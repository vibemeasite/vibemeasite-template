// "Made with VibeClient" link on free VibeClient gift card pages
// (dev-steps-vibeclient-freemium STEP 13, BSA US-VC-FREE-12). Shown only in
// multi-tenant mode when the tenant lookup says the plan includes the badge;
// paid plans and every single-site deploy never render it.

const LABELS: Record<string, string> = {
  en: "Made with VibeClient",
  fr: "Créé avec VibeClient",
  es: "Hecho con VibeClient",
  pt: "Feito com VibeClient",
  de: "Erstellt mit VibeClient",
  it: "Realizzato con VibeClient",
  nl: "Gemaakt met VibeClient",
  pl: "Stworzone w VibeClient",
  uk: "Створено з VibeClient",
  ru: "Сделано с VibeClient",
  cs: "Vytvořeno pomocí VibeClient",
  da: "Lavet med VibeClient",
  nb: "Laget med VibeClient",
  sv: "Skapad med VibeClient",
  tr: "VibeClient ile yapıldı",
  zh: "由 VibeClient 制作",
  ja: "VibeClient で作成",
  ko: "VibeClient로 제작",
  ar: "صُنع باستخدام VibeClient",
  he: "נוצר עם VibeClient",
  vi: "Được tạo bằng VibeClient",
};

export function badgeLabel(locale: string): string {
  return LABELS[locale] ?? LABELS[locale.toLowerCase().split(/[-_]/)[0]] ?? LABELS.en;
}

export function badgeHref(ref: string): string {
  const q = new URLSearchParams({
    utm_source: "vibeclient_badge",
    utm_medium: "page",
    utm_campaign: "free_badge",
    ref,
  });
  return `https://vibeclient.com/start?${q.toString()}`;
}
