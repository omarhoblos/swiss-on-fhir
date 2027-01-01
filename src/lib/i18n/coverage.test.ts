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
import { join } from 'node:path';
import { parse } from 'svelte/compiler';
import { describe, expect, it } from 'vitest';
import enDocs from '../../../static/locales/en-docs.json';
import { en } from './messages/en';

const SRC = 'src';
const files = readdirSync(SRC, { recursive: true, encoding: 'utf8' }).map((f) => join(SRC, f));

/** Pages and components, the documentation's included. */
const components = files.filter((file) => file.endsWith('.svelte'));

/** Text that is the same in every language: names, and words a protocol defines. */
const SAME_EVERYWHERE = new Set([
  'Swiss on FHIR',
  '· Swiss on FHIR',
  'GitHub',
  'LinkedIn',
  'launch',
  'redirect_uri',
  'aud',
  'scope',
  'need_patient_banner:',
  'RS384 (RSA 2048)',
  'ES384 (EC P-384)',
  'Patient?_id=patient-a',
  '-----BEGIN PRIVATE KEY----- … -----END PRIVATE KEY-----',
  'ms',
  'RS384',
  'ES384'
]);

/**
 * Names the documentation's diagrams point at: stores, storage, states and
 * layers, called what the code calls them.
 */
const DIAGRAM_NAMES = new Set([
  'config',
  'environments',
  'session',
  'diagnostics',
  'endpoints',
  'tabs',
  'DEFAULTS',
  'launch',
  'overrides',
  'base',
  'pending',
  'exchanging',
  'consumed',
  'failed',
  'smart-configuration',
  'openid-configuration',
  'capability-statement',
  'GET openid-configuration',
  'GET jwks_uri',
  'git tag v3.x.y',
  'Web Locks',
  'Docker Hub',
  'CI'
]);

/** Paths, calls and identifiers: every word has a code character or a capital inside it. */
const isCode = (text: string) => text.split(' ').every((word) => /[./()?=*]|[a-z][A-Z]/.test(word));

/** Attributes, and component props, whose value someone reads. */
const READ_ATTRIBUTES = new Set([
  'title',
  'subtitle',
  'label',
  'listLabel',
  'placeholder',
  'note',
  'alt',
  'aria-label'
]);

type Node = { type: string; [key: string]: unknown };
const isNode = (value: unknown): value is Node =>
  typeof value === 'object' && value !== null && typeof (value as Node).type === 'string';

/** Words written straight into the markup of a component. */
function writtenText(source: string): string[] {
  const found: string[] = [];
  let inDiagram = false;
  const keep = (data: unknown) => {
    const text = String(data).replace(/\s+/g, ' ').trim();
    if (!/\p{L}{2}/u.test(text) || SAME_EVERYWHERE.has(text)) return;
    if (isCode(text) || (inDiagram && DIAGRAM_NAMES.has(text))) return;
    found.push(text);
  };
  const visit = (value: unknown) => {
    if (Array.isArray(value)) return value.forEach(visit);
    if (!isNode(value)) return;
    if (value.type === 'Text') return keep(value.data);
    if (value.type === 'Attribute') {
      const parts = Array.isArray(value.value) ? value.value : [value.value];
      const read = READ_ATTRIBUTES.has(String(value.name));
      for (const part of parts) {
        if (isNode(part) && part.type === 'Text') {
          if (read) keep(part.data);
        } else visit(part);
      }
      return;
    }
    // Commands to copy are the same in every language.
    if (value.name === 'pre') return;
    const outside = inDiagram;
    if (value.name === 'svg') inDiagram = true;
    Object.values(value).forEach(visit);
    inDiagram = outside;
  };
  visit(parse(source, { modern: true }).fragment);
  return found;
}

describe('the message catalog', () => {
  it('finds text written into markup', () => {
    expect(
      writtenText('<p class="big" title="A hint">Hello {name}<code>launch</code></p>')
    ).toEqual(['A hint', 'Hello']);
  });

  it.each(components)('holds all the text in %s', (file) => {
    expect(writtenText(readFileSync(file, 'utf8'))).toEqual([]);
  });

  it('has no message or documentation passage nothing uses', () => {
    const code = files
      .filter((file) => /\.(svelte|ts)$/.test(file) && !/i18n\/messages|\.test\.ts$/.test(file))
      .map((file) => readFileSync(file, 'utf8'))
      .join('\n');
    const unused = Object.keys({ ...en, ...enDocs }).filter(
      (key) => !code.includes(`'${key}'`) && !code.includes(`"${key}"`)
    );
    expect(unused).toEqual([]);
  });
});
