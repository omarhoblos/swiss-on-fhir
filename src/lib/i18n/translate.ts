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

import { PSEUDO_LOCALE, SOURCE_LOCALE, type Locale } from './locales';
import { en } from './messages/en';
import type { Catalog, Message, MessageKey, MessageParams } from './types';

const PLACEHOLDER = /\{(\w+)\}/g;

/** An unknown name is left as written, so the mistake is visible. */
export function interpolate(text: string, params: MessageParams): string {
  return text.replace(PLACEHOLDER, (written, name: string) =>
    Object.hasOwn(params, name) ? String(params[name]) : written
  );
}

const rules = new Map<string, Intl.PluralRules>();

function pluralRules(language: string): Intl.PluralRules {
  let found = rules.get(language);
  if (!found) rules.set(language, (found = new Intl.PluralRules(language)));
  return found;
}

function selectForm(message: Message, language: string, params: MessageParams): string {
  if (typeof message === 'string') return message;
  return message[pluralRules(language).select(Number(params.count))] || message.other;
}

const ACCENTS: Record<string, string> = Object.fromEntries(
  [...'aceinosuyzACEINOSUYZ'].map((letter, i) => [letter, [...'áçéíñóšúýžÁÇÉÍÑÓŠÚÝŽ'][i]!])
);

/** Accents the words and doubles the vowels, leaving placeholders, code and link names alone. */
export function pseudo(text: string): string {
  const words = text
    .split(/(\{\w+\}|`[^`]*`|\]\(\w+\))/)
    .map((part, i) =>
      i % 2 === 1
        ? part
        : part.replace(/[a-z]/gi, (letter) => {
            const accented = ACCENTS[letter] ?? letter;
            return /[aeiou]/.test(letter) ? accented + accented : accented;
          })
    )
    .join('');
  return `[${words}]`;
}

/** Cuts a message at its links, written `[text](name)`. Other brackets are just text. */
export function splitLinks(text: string): { text: string; link?: string }[] {
  // Splitting on two groups yields text, link text, link name, text, …
  const pieces = text.split(/\[([^[\]]+)\]\((\w+)\)/);
  const parts: { text: string; link?: string }[] = [];
  for (let i = 0; i < pieces.length; i += 3) {
    if (pieces[i]) parts.push({ text: pieces[i]! });
    if (pieces[i + 1]) parts.push({ text: pieces[i + 1]!, link: pieces[i + 2] });
  }
  return parts;
}

/**
 * The message in `locale`, or in English where that language has none, with
 * its placeholders still in it. English is the served wording where en.json
 * gives one, else the built-in text. `params` only chooses the plural form.
 */
export function messageTemplate(
  locale: Locale,
  key: MessageKey,
  params: MessageParams = {},
  catalogs: Partial<Record<Locale, Catalog>> = {}
): string {
  const own = catalogs[locale]?.[key];
  const english = catalogs[SOURCE_LOCALE]?.[key] ?? en[key];
  // Plural categories differ per language, so they follow the text shown.
  const text = selectForm(own ?? english, own ? locale : SOURCE_LOCALE, params);
  return locale === PSEUDO_LOCALE ? pseudo(text) : text;
}

export function translate(
  locale: Locale,
  key: MessageKey,
  params: MessageParams = {},
  catalogs: Partial<Record<Locale, Catalog>> = {}
): string {
  return interpolate(messageTemplate(locale, key, params, catalogs), params);
}
