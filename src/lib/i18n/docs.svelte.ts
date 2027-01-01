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

import builtIn from 'virtual:en-docs';
import { loadCatalogs, type LoadedCatalogs } from './catalog';
import { i18n } from './i18n.svelte';
import { PSEUDO_LOCALE, READY_SHARE, SOURCE_LOCALE } from './locales';
import { interpolate, pseudo } from './translate';
import type { MessageParams } from './types';

/**
 * The documentation page's text, one served file per language beside the
 * interface's: /locales/<language>-docs.json. Apart from it because there is
 * a lot of it, and only that page needs it: its `+page.ts` loads it.
 *
 * All of the English is in static/locales/en-docs.json. The build also keeps
 * a copy, which decides what passages there are and is shown wherever the
 * served file has none, so a deployment that mounts its own folder without
 * this file still has its documentation.
 */
export type DocsKey = keyof typeof builtIn;
type DocsCatalogs = LoadedCatalogs<Partial<Record<DocsKey, string>>>;

export function loadDocs(fetchImpl: typeof fetch = fetch): Promise<DocsCatalogs> {
  return loadCatalogs(fetchImpl, { suffix: '-docs', source: builtIn });
}

class DocsStore {
  #loaded = $state.raw<DocsCatalogs>({});

  hydrate(loaded: DocsCatalogs) {
    this.#loaded = loaded;
  }

  /** A passage in the current language, its placeholders still in it. */
  text(key: DocsKey): string {
    const own = this.#loaded[i18n.locale]?.catalog[key];
    const text = own ?? this.#loaded[SOURCE_LOCALE]?.catalog[key] ?? builtIn[key];
    return i18n.locale === PSEUDO_LOCALE ? pseudo(text) : text;
  }

  /** Passages and files that could not be used, in English. */
  get problems(): string[] {
    return Object.values(this.#loaded).flatMap((file) => file.problems);
  }

  /** The language the page is really in, which can lag behind the interface's. */
  get language(): string {
    const written = Object.keys(this.#loaded[i18n.locale]?.catalog ?? {}).length;
    return written / Object.keys(builtIn).length >= READY_SHARE ? i18n.locale : SOURCE_LOCALE;
  }
}

export const docs = new DocsStore();

/** A plain passage, in the current language. Call it where it is shown, as `t()`. */
export function d(key: DocsKey, params: MessageParams = {}): string {
  return interpolate(docs.text(key), params);
}
