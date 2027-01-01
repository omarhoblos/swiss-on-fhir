<!--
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
-->

<script lang="ts" generics="K extends PlainMessageKey | ParamMessageKey">
  import { parseInline, type Inline } from '#lib/markdown.ts';
  import { template } from './i18n.svelte.ts';
  import { interpolate, splitLinks } from './translate.ts';
  import type { MessageArgs, MessageParams, ParamMessageKey, PlainMessageKey } from './types.ts';

  /**
   * A message whose sentence holds `code`, **strong**, _em_ or a link, kept
   * whole so a translation can order it freely. A link is written
   * `[its text](name)`, and `links` says where each name goes.
   *
   * The message is parsed before its values go in: a value from a server that
   * happens to look like markup is shown as it was sent.
   */
  let {
    key,
    params,
    links = {}
  }: {
    key: K;
    links?: Record<string, string>;
  } & (MessageArgs<K> extends [infer P] ? { params: P } : { params?: undefined }) = $props();

  const values = $derived((params ?? {}) as MessageParams);

  const parts = $derived(
    splitLinks(template(key, values)).map(({ text, link }) => ({
      href: link === undefined ? undefined : links[link],
      tokens: parseInline(text)
    }))
  );
</script>

<!-- No whitespace between the elements: Svelte would show it before punctuation. -->
{#snippet text(tokens: Inline[])}{#each tokens as token, i (i)}{@const value = interpolate(
      token.value,
      values
    )}{#if token.kind === 'code'}<code class="font-mono wrap-anywhere">
        {value}
      </code>{:else if token.kind === 'strong'}<strong>
        {value}
      </strong>{:else if token.kind === 'em'}<em>{value}</em>{:else}{value}{/if}{/each}{/snippet}

{#each parts as part, i (i)}{#if part.href}<a href={part.href} class="underline">
      {@render text(part.tokens)}
    </a>{:else}{@render text(part.tokens)}{/if}{/each}
