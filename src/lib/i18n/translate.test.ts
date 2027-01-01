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

import { describe, expect, it } from 'vitest';
import { formattingTag, pickLocale } from './locales';
import { pseudo, splitLinks, translate } from './translate';

describe('translate', () => {
  it('fills in the parameters', () => {
    expect(translate('en', 'log.showing', { shown: 2, total: 10 })).toBe('Showing 2 of 10');
  });

  it('inserts a value as it is, even one that looks like a placeholder or a pattern', () => {
    expect(translate('en', 'environment.button', { name: '{name} $& $1' })).toBe(
      'Environment: {name} $& $1'
    );
  });

  it('leaves a placeholder nobody filled in visible', () => {
    expect(translate('en', 'environment.button')).toBe('Environment: {name}');
  });

  it('falls back to English one message at a time', () => {
    const catalogs = { fr: { 'log.clear': 'Effacer' } };
    expect(translate('fr', 'log.clear', {}, catalogs)).toBe('Effacer');
    expect(translate('fr', 'log.title', {}, catalogs)).toBe('Exchange log');
  });

  it('takes served English wording over the built-in text, in every language that falls back', () => {
    const catalogs = { en: { 'log.clear': 'Empty' }, fr: {} };
    expect(translate('en', 'log.clear', {}, catalogs)).toBe('Empty');
    expect(translate('fr', 'log.clear', {}, catalogs)).toBe('Empty');
    expect(translate('en-XA', 'log.clear', {}, catalogs)).toBe(pseudo('Empty'));
    expect(translate('en', 'log.title', {}, catalogs)).toBe('Exchange log');
  });

  it("uses the shown language's own plural rules", () => {
    const catalogs = { fr: { 'log.failed': { one: '{count} échec', other: '{count} échecs' } } };
    // Zero is singular in French and plural in English.
    expect(translate('fr', 'log.failed', { count: 0 }, catalogs)).toBe('0 échec');
    expect(translate('fr', 'log.failed', { count: 2 }, catalogs)).toBe('2 échecs');
    // A category the translation leaves out: French has `many` for millions.
    expect(translate('fr', 'log.failed', { count: 1_000_000 }, catalogs)).toBe('1000000 échecs');
  });

  it('makes pseudo text that keeps placeholders, values and code intact', () => {
    expect(pseudo('Expires in `{time}` of {name}')).toMatch(/^\[.*`\{time\}`.*\{name\}\]$/);
    const shown = translate('en-XA', 'environment.button', { name: 'Default' });
    expect(shown).toContain('Default');
    expect(shown).not.toContain('Environment');
  });
});

describe('splitLinks', () => {
  it('cuts at links only, leaving other brackets in the text', () => {
    expect(splitLinks('[a] See [the page](page), then [b](other).]')).toEqual([
      { text: '[a] See ' },
      { text: 'the page', link: 'page' },
      { text: ', then ' },
      { text: 'b', link: 'other' },
      { text: '.]' }
    ]);
  });
});

describe('choosing a language', () => {
  const onlyEnglish = (locale: string) => locale === 'en';

  it('prefers the saved choice, ready or not', () => {
    expect(pickLocale('fr', ['en-US'], onlyEnglish)).toBe('fr');
  });

  it('ignores a saved value that is not a language', () => {
    expect(pickLocale('xx', [], onlyEnglish)).toBe('en');
    expect(pickLocale('toString', [], onlyEnglish)).toBe('en');
  });

  it('matches the browser on language alone, passing over what is unknown', () => {
    expect(pickLocale(null, ['de-DE', 'en-CA'], onlyEnglish)).toBe('en');
  });

  it('follows the browser to a language only once it is ready', () => {
    expect(pickLocale(null, ['fr-CA', 'en-CA'], onlyEnglish)).toBe('en');
    expect(pickLocale(null, ['fr-CA', 'en-CA'], () => true)).toBe('fr');
  });

  it('formats dates for the region the browser names', () => {
    expect(formattingTag('en', ['fr-CA', 'en-CA'])).toBe('en-CA');
    expect(formattingTag('fr', ['en-CA', 'fr-CA'])).toBe('fr-CA');
    expect(formattingTag('fr', ['en-US'])).toBe('fr');
    expect(formattingTag('en-XA', ['en-GB'])).toBe('en-GB');
  });
});
