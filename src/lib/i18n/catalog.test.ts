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

import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import enDocs from '../../../static/locales/en-docs.json';
import { loadCatalog, loadCatalogs, parseCatalog, translatedShare } from './catalog';
import { isLocale } from './locales';

const parse = (value: unknown) => parseCatalog(JSON.stringify(value), 'fr.json');

const answering =
  (body: string, status = 200): typeof fetch =>
  async () =>
    new Response(body, { status });

describe('parseCatalog', () => {
  it('keeps good messages and leaves out empty ones', () => {
    expect(
      parse({
        'log.clear': 'Effacer',
        'log.download': '',
        'log.failed': { one: 'Un échec', other: '{count} échecs' }
      })
    ).toEqual({
      catalog: {
        'log.clear': 'Effacer',
        'log.failed': { one: 'Un échec', other: '{count} échecs' }
      },
      problems: []
    });
  });

  it.each([
    ['a renamed placeholder', { 'environment.button': 'Environnement : {nom}' }, 'unknown {nom}'],
    ['a dropped placeholder', { 'environment.button': 'Environnement' }, 'missing {name}'],
    ['a renamed link', { 'session.onDefaults': 'Voir [ici](accueil).' }, 'unknown (accueil)'],
    ['a dropped link', { 'session.onDefaults': 'Valeurs par défaut.' }, 'missing (config)'],
    ['a key Swiss does not have', { 'no.such': 'x' }, 'not a message'],
    ['an inherited name', { constructor: 'x' }, 'not a message'],
    ['a number', { 'log.clear': 3 }, 'must be text'],
    ['text for a plural', { 'log.failed': '{count} échecs' }, 'plural forms'],
    ['a plural without other', { 'log.failed': { one: 'Un échec' } }, 'needs an "other"'],
    ['an unknown plural form', { 'log.failed': { un: 'x', other: '{count}' } }, 'form "un"']
  ])('leaves out %s, and only that', (_, wrong, why) => {
    const { catalog, problems } = parse({ ...wrong, 'log.title': 'Journal' });
    expect(catalog).toEqual({ 'log.title': 'Journal' });
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain(why);
  });

  it.each(['not json', '[]', 'null', '"text"'])('refuses a file holding %s', (text) => {
    const { catalog, problems } = parseCatalog(text, 'fr.json');
    expect(catalog).toEqual({});
    expect(problems).toHaveLength(1);
  });
});

describe('loadCatalog', () => {
  it('asks for the file afresh every time', async () => {
    const asked: unknown[] = [];
    await loadCatalog('fr', async (path, init) => {
      asked.push(path, init?.cache);
      return new Response('{}');
    });
    expect(asked).toEqual(['/locales/fr.json', 'no-store']);
  });

  it('takes a missing file, or the app shell in its place, as no messages', async () => {
    const none = { catalog: {}, problems: [] };
    expect(await loadCatalog('en', answering('gone', 404))).toEqual(none);
    expect(await loadCatalog('en', answering('<!doctype html><html></html>'))).toEqual(none);
  });

  it('reports a server error or a failed request without throwing', async () => {
    expect((await loadCatalog('fr', answering('', 500))).problems[0]).toContain('HTTP 500');
    const failed = await loadCatalog('fr', async () => {
      throw new TypeError('offline');
    });
    expect(failed.problems[0]).toContain('offline');
  });

  it('reads another set of files, checked against its own English', async () => {
    const files = { suffix: '-docs', source: { 'a.b': 'See `x`, {name}' } };
    const asked: unknown[] = [];
    const { catalog, problems } = await loadCatalog(
      'fr',
      async (path) => {
        asked.push(path);
        return new Response('{ "a.b": "Voir `x`, {name}", "log.clear": "Effacer" }');
      },
      files
    );
    expect(asked).toEqual(['/locales/fr-docs.json']);
    expect(catalog).toEqual({ 'a.b': 'Voir `x`, {name}' });
    expect(problems).toHaveLength(1);
  });

  it('loads every language but the pseudo one', async () => {
    expect(Object.keys(await loadCatalogs(answering('{}')))).toEqual(['en', 'fr']);
  });
});

describe('translatedShare', () => {
  it('runs from nothing to everything', () => {
    expect(translatedShare(undefined)).toBe(0);
    expect(translatedShare({ 'log.clear': 'Effacer' })).toBeGreaterThan(0);
    expect(translatedShare({ 'log.clear': 'Effacer' })).toBeLessThan(0.01);
  });
});

describe('the files in static/locales', () => {
  it.each(readdirSync('static/locales'))('%s belongs to a language and has no problems', (file) => {
    const [, locale, docs] = /^(.+?)(-docs)?\.json$/.exec(file) ?? [];
    expect(isLocale(locale)).toBe(true);
    const text = readFileSync(`static/locales/${file}`, 'utf8');
    expect(parseCatalog(text, file, docs ? enDocs : undefined).problems).toEqual([]);
  });
});
