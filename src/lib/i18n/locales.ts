/*
 Copyright 2021 Omar Hoblos

 Licensed under the Apache License, Version 2.0 (the "License");
 you may not use this file except in compliance with the License.
 You may obtain a copy of the License at

     http://www.apache.org/licenses/LICENSE-2.0

 Unless required by applicable law or agreed to in writing, software
 distributed under the License is distributed on an "AS IS" BASIS,
 WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 See the License for the specific language governing permissions and
 limitations under the License.
*/

/**
 * The languages Swiss can show. Adding one: an entry here, and its file in
 * static/locales/.
 */
export const LOCALES = {
  en: { name: 'English' },
  fr: { name: 'Français' },
  /**
   * Accented English, for developers: text still readable but visibly
   * changed, so a string that skipped the catalog stands out, and about a
   * third longer, so a layout that only fits English shows it. Listed in
   * development, or wherever it is already the saved language.
   */
  'en-XA': { name: 'Pseudo' }
} as const satisfies Record<string, { name: string }>;

export type Locale = keyof typeof LOCALES;

export const SOURCE_LOCALE: Locale = 'en';
export const PSEUDO_LOCALE: Locale = 'en-XA';

/**
 * How much of a language must be written before it is used unasked. Below
 * it, the language is something you pick on purpose: it is not chosen from
 * the browser's preferences, the menu says how far along it is, and the page
 * is not announced to screen readers as being in it while most of its text is
 * English. Short of everything, so a new message does not switch it off.
 */
export const READY_SHARE = 0.9;

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && Object.hasOwn(LOCALES, value);
}

function baseLanguage(tag: string): string {
  return tag.toLowerCase().split('-')[0] ?? tag;
}

/**
 * The saved choice, else the first of the browser's languages that is ready,
 * else English.
 */
export function pickLocale(
  saved: unknown,
  preferred: readonly string[],
  isReady: (locale: Locale) => boolean
): Locale {
  if (isLocale(saved)) return saved;
  for (const tag of preferred) {
    const base = baseLanguage(tag);
    if (isLocale(base) && isReady(base)) return base;
  }
  return SOURCE_LOCALE;
}

/**
 * The tag dates are formatted with: the reader's own regional variant of the
 * language when the browser names one, so English in Canada keeps Canadian
 * dates rather than getting the American ones plain `en` means.
 */
export function formattingTag(locale: Locale, preferred: readonly string[]): string {
  const base = baseLanguage(locale);
  return preferred.find((tag) => baseLanguage(tag) === base) ?? base;
}
