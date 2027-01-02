import type { Language } from './words.ts';

const key = 'language';

function isLanguage(value: unknown): value is Language {
  return value === 'it' || value === 'en';
}

/** The first of the browser's languages that the page speaks, or English. */
function ofBrowser(): Language {
  return navigator.languages.map((tag) => tag.split('-')[0]).find(isLanguage) ?? 'en';
}

/** The one chosen in this browser, or else the browser's own. */
export function openingLanguage(): Language {
  try {
    const kept = localStorage.getItem(key);
    if (isLanguage(kept)) return kept;
  } catch {
    // The browser refuses the storage: the page works without it.
  }
  return ofBrowser();
}

export function keepLanguage(language: Language): void {
  try {
    localStorage.setItem(key, language);
  } catch {
    // The choice lasts as long as the page stays open.
  }
}
