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

import { PSEUDO_LOCALE, LOCALES, type Locale } from './locales';
import { en } from './messages/en';
import type { Catalog, Message } from './types';

/**
 * Translations, served as /locales/<language>.json and read when the app
 * starts, so changing one takes an edited file and a refresh, not a build.
 *
 * A file is one object from message key to text, or to plural forms. It can
 * hold any part of the messages in messages/en.ts; the rest stays English.
 * en.json is the same thing for English itself: wording that replaces the
 * built-in text.
 *
 * Whoever runs Swiss can put their own files there, so each message is
 * checked against the English one. A wrong message is left out and reported
 * on the Config page; it never takes the others with it. Text is only ever
 * shown as text, and where a link goes is decided in the code.
 *
 * The documentation page has files of its own, read the same way: see
 * docs.svelte.ts.
 */
export const LOCALES_PATH = '/locales';
const MAX_CATALOG_LENGTH = 1_000_000;

/** Which set of files: the interface's, or the documentation's `-docs` ones. */
export interface CatalogFiles {
  suffix: string;
  /** The English text every file is checked against. */
  source: Readonly<Record<string, Message>>;
}

const INTERFACE: CatalogFiles = { suffix: '', source: en };

export interface LoadedCatalog<C = Catalog> {
  catalog: C;
  /** What is wrong with the file or its messages, in English. */
  problems: string[];
}

/** Everything a translation must carry over: `{placeholders}` and link names. */
function fixedParts(text: string): Set<string> {
  return new Set(text.match(/\{\w+\}|(?<=\])\(\w+\)/g) ?? []);
}

const CATEGORIES: readonly string[] = ['zero', 'one', 'two', 'few', 'many', 'other'];

function formsOf(message: Message): string[] {
  return typeof message === 'string' ? [message] : Object.values(message);
}

/** Why a value cannot stand in for the English message, or null if it can. */
function messageProblem(source: Message, value: unknown): string | null {
  if (typeof source === 'string') {
    if (typeof value !== 'string') return 'must be text';
  } else {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      return 'must be plural forms, such as { "one": "…", "other": "…" }';
    }
    const forms = Object.entries(value);
    const unknown = forms.find(([category]) => !CATEGORIES.includes(category));
    if (unknown) return `has an unknown plural form "${unknown[0].slice(0, 40)}"`;
    if (forms.some(([, text]) => typeof text !== 'string')) return 'has a form that is not text';
    if (!(value as { other?: string }).other) return 'needs an "other" form';
  }

  const expected = new Set(formsOf(source).flatMap((text) => [...fixedParts(text)]));
  for (const text of formsOf(value as Message)) {
    if (text === '') continue;
    const found = fixedParts(text);
    for (const part of found) if (!expected.has(part)) return `has an unknown ${part}`;
    for (const part of expected) {
      // "Un échec" is a fair singular, so a plural form may drop its count.
      if (part === '{count}' && typeof source !== 'string') continue;
      if (!found.has(part)) return `is missing ${part}`;
    }
  }
  return null;
}

export function parseCatalog<C = Catalog>(
  text: string,
  path: string,
  source: CatalogFiles['source'] = en
): LoadedCatalog<C> {
  const refuse = (why: string) => ({ catalog: {} as C, problems: [`${path} ${why}`] });
  if (text.length > MAX_CATALOG_LENGTH) {
    return refuse(`is ${text.length} characters long; the limit is ${MAX_CATALOG_LENGTH}.`);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (cause) {
    return refuse(`is not valid JSON: ${cause instanceof Error ? cause.message : String(cause)}`);
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return refuse('must hold one JSON object, from message key to text.');
  }

  const problems: string[] = [];
  const kept = Object.entries(parsed).filter(([key, value]) => {
    // Translation tools export an empty string for a message not written yet.
    if (value === '') return false;
    const english = Object.hasOwn(source, key) ? source[key] : undefined;
    const problem =
      english === undefined ? 'is not a message Swiss has' : messageProblem(english, value);
    if (problem) problems.push(`${path}: "${key.slice(0, 80)}" ${problem}.`);
    return problem === null;
  });
  return { catalog: Object.fromEntries(kept) as C, problems };
}

/** Reads one language's file. None there, or the app's shell in its place, means no messages. */
export async function loadCatalog<C = Catalog>(
  locale: Locale,
  fetchImpl: typeof fetch = fetch,
  { suffix, source }: CatalogFiles = INTERFACE
): Promise<LoadedCatalog<C>> {
  const path = `${LOCALES_PATH}/${locale}${suffix}.json`;
  const none = (...problems: string[]) => ({ catalog: {} as C, problems });
  try {
    // no-store, as for swiss-env.json: an edited file must apply on reload.
    const response = await fetchImpl(path, { cache: 'no-store' });
    if (response.status === 404) return none();
    if (!response.ok) return none(`${path} returned HTTP ${response.status}.`);
    const text = await response.text();
    if (/^\s*</.test(text)) return none();
    return parseCatalog<C>(text, path, source);
  } catch (cause) {
    const why = cause instanceof Error ? cause.message : String(cause);
    return none(`${path} could not be read: ${why}`);
  }
}

export type LoadedCatalogs<C = Catalog> = Partial<Record<Locale, LoadedCatalog<C>>>;

export async function loadCatalogs<C = Catalog>(
  fetchImpl: typeof fetch = fetch,
  files: CatalogFiles = INTERFACE
): Promise<LoadedCatalogs<C>> {
  const locales = (Object.keys(LOCALES) as Locale[]).filter((locale) => locale !== PSEUDO_LOCALE);
  const loaded = locales.map(
    async (locale) => [locale, await loadCatalog<C>(locale, fetchImpl, files)] as const
  );
  return Object.fromEntries(await Promise.all(loaded)) as LoadedCatalogs<C>;
}

/** How much of the interface a catalog covers, from 0 to 1. */
export function translatedShare(catalog: Catalog | undefined): number {
  return Object.keys(catalog ?? {}).length / Object.keys(en).length;
}
