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

<script lang="ts">
  import { parseInline, type Inline } from '#lib/markdown.ts';
  import { interpolate, splitLinks } from './translate.ts';
  import type { MessageParams } from './types.ts';

  /**
   * A message's `code`, **strong**, _em_ and links, as elements.
   *
   * The message is parsed before its values go in: a value from a server that
   * happens to look like markup is shown as it was sent.
   */
  let {
    template,
    values = {},
    links = {}
  }: { template: string; values?: MessageParams; links?: Record<string, string> } = $props();

  const parts = $derived(
    splitLinks(template).map(({ text, link }) => ({
      href: link === undefined ? undefined : links[link],
      tokens: parseInline(text)
    }))
  );
</script>

<!-- **strong** can hold `code`, so it is parsed again. No whitespace between the elements: Svelte would show it before punctuation. -->
{#snippet text(tokens: Inline[])}{#each tokens as token, i (i)}{@const value = interpolate(
      token.value,
      values
    )}{#if token.kind === 'code'}<code class="font-mono wrap-anywhere">
        {value}
      </code>{:else if token.kind === 'strong'}<strong>
        {@render text(parseInline(token.value))}
      </strong>{:else if token.kind === 'em'}<em>{value}</em>{:else}{value}{/if}{/each}{/snippet}

{#each parts as part, i (i)}{#if part.href}<a href={part.href} class="underline">
      {@render text(part.tokens)}
    </a>{:else}{@render text(part.tokens)}{/if}{/each}
