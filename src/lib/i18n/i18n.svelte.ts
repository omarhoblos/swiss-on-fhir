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

import { translatedShare, type LoadedCatalogs } from './catalog';
import {
  formattingTag,
  LOCALES,
  pickLocale,
  PSEUDO_LOCALE,
  READY_SHARE,
  SOURCE_LOCALE,
  type Locale
} from './locales';
import { messageTemplate, translate } from './translate';
import type { Catalog, MessageArgs, MessageKey, MessageParams } from './types';

/**
 * The interface language. A preference of this browser, like the theme, and
 * not a setting of an environment: it changes nothing Swiss sends.
 *
 * Switching re-renders in place. It must never reload the page, which would
 * lose a session kept in memory only and whatever is typed but not sent.
 *
 * `+layout.ts` hands over the served translations before anything renders;
 * until then, and if none could be read, everything is in built-in English.
 */
const STORAGE_KEY = 'swiss.language.v1';

function savedLocale(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    // Storage is blocked: follow the browser's languages.
    return null;
  }
}

/** The browser's own default first: it is what dates used before there was a choice. */
function browserTags(): string[] {
  const own = new Intl.DateTimeFormat().resolvedOptions().locale;
  return typeof document === 'undefined' ? [own] : [own, ...navigator.languages];
}

class I18nStore {
  #locale = $state<Locale>(SOURCE_LOCALE);
  #catalogs = $state.raw<Partial<Record<Locale, Catalog>>>({});
  #problems = $state.raw<readonly string[]>([]);

  /** For Intl formatters. */
  readonly formattingTag = $derived(formattingTag(this.#locale, browserTags()));

  /** What the language menu lists. */
  readonly available = $derived(
    (Object.keys(LOCALES) as Locale[]).filter(
      (locale) => locale !== PSEUDO_LOCALE || import.meta.env.DEV || this.#locale === PSEUDO_LOCALE
    )
  );

  /** Takes the served translations and settles which language to start in. */
  hydrate(loaded: LoadedCatalogs) {
    const entries = Object.entries(loaded) as [Locale, LoadedCatalogs[Locale]][];
    this.#catalogs = Object.fromEntries(entries.map(([locale, file]) => [locale, file?.catalog]));
    this.#problems = entries.flatMap(([, file]) => file?.problems ?? []);
    this.#locale = pickLocale(savedLocale(), navigator.languages, (l) => this.isReady(l));
    this.#declare();
  }

  get catalogs(): Partial<Record<Locale, Catalog>> {
    return this.#catalogs;
  }

  /** Files and messages that could not be used, for the Config page. */
  get problems(): readonly string[] {
    return this.#problems;
  }

  /** How much of the interface is written in a language, from 0 to 1. */
  share(locale: Locale): number {
    return locale === SOURCE_LOCALE ? 1 : translatedShare(this.#catalogs[locale]);
  }

  isReady(locale: Locale): boolean {
    return this.share(locale) >= READY_SHARE;
  }

  get locale(): Locale {
    return this.#locale;
  }

  set(locale: Locale) {
    this.#locale = locale;
    this.#declare();
    try {
      localStorage.setItem(STORAGE_KEY, locale);
    } catch {
      // Private mode or a partitioned iframe: the choice holds for this page
      // view, it just will not persist.
    }
  }

  #declare() {
    // The language the text is really in, for screen readers.
    document.documentElement.lang = this.isReady(this.#locale) ? this.#locale : SOURCE_LOCALE;
  }
}

export const i18n = new I18nStore();

/**
 * The text of a message in the current language.
 *
 * Reads the language each time, so call it where the result is used: in the
 * markup, a `$derived` or a function either one calls. Called once while a
 * component or module sets up, it keeps the language of that moment; keep the
 * key there instead and translate it in the markup.
 */
export function t<K extends MessageKey>(key: K, ...args: MessageArgs<K>): string {
  return translate(i18n.locale, key, args[0], i18n.catalogs);
}

/** For Message.svelte, which fills in the values itself. */
export function template(key: MessageKey, params: MessageParams): string {
  return messageTemplate(i18n.locale, key, params, i18n.catalogs);
}
