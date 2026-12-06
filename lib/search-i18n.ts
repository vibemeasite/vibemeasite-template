// Site search (v67) — fixed UI strings of the search box and the /search page.
// Unknown locales fall back to English; a site can override any string per
// language through vibemeasite-mcp's enable_site_search `labels` (stored in
// site_search_config.labels), e.g. for a language not listed here.

export interface SearchStrings {
  search: string; // button / icon label
  placeholder: string;
  pageTitle: string;
  resultsFor: string; // "{n} results for “{q}”"
  oneResultFor: string;
  noResults: string; // "No results for “{q}”"
  noResultsHint: string;
  error: string;
  loading: string;
  loadMore: string;
  prev: string;
  next: string;
  pinned: string;
}

const STRINGS: Record<string, SearchStrings> = {
  en: {
    search: "Search", placeholder: "Search this site…", pageTitle: "Search",
    resultsFor: "{n} results for “{q}”", oneResultFor: "1 result for “{q}”",
    noResults: "No results for “{q}”", noResultsHint: "Try different or fewer words.",
    error: "Search isn't available right now. Please try again.", loading: "Searching…",
    loadMore: "Show more results", prev: "Previous", next: "Next", pinned: "Recommended",
  },
  ru: {
    search: "Поиск", placeholder: "Поиск по сайту…", pageTitle: "Поиск",
    resultsFor: "Результатов по запросу «{q}»: {n}", oneResultFor: "1 результат по запросу «{q}»",
    noResults: "По запросу «{q}» ничего не найдено", noResultsHint: "Попробуйте другие или более короткие слова.",
    error: "Поиск сейчас недоступен. Попробуйте ещё раз.", loading: "Ищем…",
    loadMore: "Показать ещё", prev: "Назад", next: "Далее", pinned: "Рекомендуем",
  },
  uk: {
    search: "Пошук", placeholder: "Пошук по сайту…", pageTitle: "Пошук",
    resultsFor: "Результатів за запитом «{q}»: {n}", oneResultFor: "1 результат за запитом «{q}»",
    noResults: "За запитом «{q}» нічого не знайдено", noResultsHint: "Спробуйте інші або коротші слова.",
    error: "Пошук зараз недоступний. Спробуйте ще раз.", loading: "Шукаємо…",
    loadMore: "Показати ще", prev: "Назад", next: "Далі", pinned: "Рекомендуємо",
  },
  fr: {
    search: "Rechercher", placeholder: "Rechercher sur le site…", pageTitle: "Recherche",
    resultsFor: "{n} résultats pour « {q} »", oneResultFor: "1 résultat pour « {q} »",
    noResults: "Aucun résultat pour « {q} »", noResultsHint: "Essayez d’autres mots ou moins de mots.",
    error: "La recherche est indisponible pour le moment. Veuillez réessayer.", loading: "Recherche…",
    loadMore: "Plus de résultats", prev: "Précédent", next: "Suivant", pinned: "Recommandé",
  },
  es: {
    search: "Buscar", placeholder: "Buscar en el sitio…", pageTitle: "Búsqueda",
    resultsFor: "{n} resultados para «{q}»", oneResultFor: "1 resultado para «{q}»",
    noResults: "No hay resultados para «{q}»", noResultsHint: "Prueba con otras palabras o con menos palabras.",
    error: "La búsqueda no está disponible ahora. Inténtalo de nuevo.", loading: "Buscando…",
    loadMore: "Ver más resultados", prev: "Anterior", next: "Siguiente", pinned: "Recomendado",
  },
  de: {
    search: "Suchen", placeholder: "Website durchsuchen…", pageTitle: "Suche",
    resultsFor: "{n} Ergebnisse für „{q}“", oneResultFor: "1 Ergebnis für „{q}“",
    noResults: "Keine Ergebnisse für „{q}“", noResultsHint: "Versuchen Sie andere oder weniger Wörter.",
    error: "Die Suche ist gerade nicht verfügbar. Bitte versuchen Sie es erneut.", loading: "Suche läuft…",
    loadMore: "Weitere Ergebnisse", prev: "Zurück", next: "Weiter", pinned: "Empfohlen",
  },
  it: {
    search: "Cerca", placeholder: "Cerca nel sito…", pageTitle: "Ricerca",
    resultsFor: "{n} risultati per «{q}»", oneResultFor: "1 risultato per «{q}»",
    noResults: "Nessun risultato per «{q}»", noResultsHint: "Prova con parole diverse o con meno parole.",
    error: "La ricerca non è disponibile al momento. Riprova.", loading: "Ricerca in corso…",
    loadMore: "Altri risultati", prev: "Precedente", next: "Successivo", pinned: "Consigliato",
  },
  pt: {
    search: "Pesquisar", placeholder: "Pesquisar no site…", pageTitle: "Pesquisa",
    resultsFor: "{n} resultados para «{q}»", oneResultFor: "1 resultado para «{q}»",
    noResults: "Nenhum resultado para «{q}»", noResultsHint: "Tente outras palavras ou menos palavras.",
    error: "A pesquisa não está disponível agora. Tente novamente.", loading: "A pesquisar…",
    loadMore: "Mais resultados", prev: "Anterior", next: "Seguinte", pinned: "Recomendado",
  },
  pl: {
    search: "Szukaj", placeholder: "Szukaj w witrynie…", pageTitle: "Wyszukiwanie",
    resultsFor: "Wyniki dla „{q}”: {n}", oneResultFor: "1 wynik dla „{q}”",
    noResults: "Brak wyników dla „{q}”", noResultsHint: "Spróbuj innych lub mniej słów.",
    error: "Wyszukiwanie jest teraz niedostępne. Spróbuj ponownie.", loading: "Szukam…",
    loadMore: "Więcej wyników", prev: "Poprzednia", next: "Następna", pinned: "Polecane",
  },
  nl: {
    search: "Zoeken", placeholder: "Zoeken op de site…", pageTitle: "Zoeken",
    resultsFor: "{n} resultaten voor ‘{q}’", oneResultFor: "1 resultaat voor ‘{q}’",
    noResults: "Geen resultaten voor ‘{q}’", noResultsHint: "Probeer andere of minder woorden.",
    error: "Zoeken is nu niet beschikbaar. Probeer het opnieuw.", loading: "Zoeken…",
    loadMore: "Meer resultaten", prev: "Vorige", next: "Volgende", pinned: "Aanbevolen",
  },
};

export function searchStrings(locale: string, overrides?: Record<string, Record<string, string>> | null): SearchStrings {
  const base = String(locale).toLowerCase().split(/[-_]/)[0];
  const s = { ...(STRINGS[base] ?? STRINGS.en) };
  const o = overrides?.[locale] ?? overrides?.[base];
  if (o) for (const k of Object.keys(s) as Array<keyof SearchStrings>) if (typeof o[k] === "string" && o[k]) s[k] = o[k];
  return s;
}

export function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

export const SEARCH_UI_LANGUAGES = Object.keys(STRINGS);
