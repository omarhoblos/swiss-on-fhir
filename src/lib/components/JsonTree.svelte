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
  import { t } from '#lib/i18n/i18n.svelte.ts';
  import JsonTree from './JsonTree.svelte';
  import { copyToClipboard } from '#lib/clipboard.ts';
  import { childPath as joinPath, ROOT_PATH, type JsonSearch } from '#lib/fhir/search.ts';

  /**
   * Collapsible JSON tree, replacing ngx-json-viewer.
   *
   * The important difference: children are rendered only when the node is
   * expanded. ngx-json-viewer built the entire tree and hid it with CSS,
   * which is what made a Patient/$everything bundle crawl. Self-imports by
   * filename because Svelte 5 removed <svelte:self>.
   *
   * With `search`, only the branches leading to a match are shown, opened
   * down to it. A node that matches itself shows all of its children, which
   * are searched no further, so a matching key can be opened to see what it
   * holds.
   */
  let {
    value,
    name,
    depth = 2,
    path = ROOT_PATH,
    level = 0,
    search
  }: {
    value: unknown;
    name?: string;
    /** Levels expanded by default. Matches the old viewer's depth={2}. */
    depth?: number;
    path?: string;
    level?: number;
    search?: JsonSearch;
  } = $props();

  const kind = $derived(
    value === null
      ? 'null'
      : Array.isArray(value)
        ? 'array'
        : typeof value === 'object'
          ? 'object'
          : typeof value
  );

  const isBranch = $derived(kind === 'array' || kind === 'object');

  const entries = $derived(
    kind === 'array'
      ? (value as unknown[]).map((v, i) => ({ key: String(i), value: v }))
      : kind === 'object'
        ? Object.entries(value as Record<string, unknown>).map(([key, v]) => ({ key, value: v }))
        : []
  );

  const childPath = (key: string) => joinPath(path, key, kind === 'array');

  const isHit = $derived(search?.hits.has(path) ?? false);
  const leadsToHit = $derived(
    search ? entries.some((entry) => search.paths.has(childPath(entry.key))) : false
  );
  const shown = $derived(
    !search || isHit ? entries : entries.filter((entry) => search.paths.has(childPath(entry.key)))
  );

  let expandedOverride = $state<boolean | null>(null);
  const expanded = $derived(expandedOverride ?? (search ? leadsToHit : level < depth));

  const preview = $derived(
    kind === 'array' ? `[${entries.length}]` : kind === 'object' ? `{${entries.length}}` : ''
  );

  let copied = $state(false);
  async function copySubtree(event: MouseEvent) {
    event.stopPropagation();
    event.preventDefault();
    copied = await copyToClipboard(JSON.stringify(value, null, 2));
    setTimeout(() => (copied = false), 1200);
  }

  function scalarClass(k: string): string {
    if (k === 'string') return 'text-json-string';
    if (k === 'number' || k === 'bigint') return 'text-json-number';
    return 'text-fg-muted';
  }

  function renderScalar(v: unknown, k: string): string {
    if (k === 'string') return `"${String(v)}"`;
    return String(v);
  }
</script>

{#if isBranch}
  <div class="font-mono text-xs">
    <button
      type="button"
      class="hover:bg-surface-2/50 group flex w-full items-center gap-1 rounded px-1 text-left"
      onclick={() => (expandedOverride = !expanded)}
      aria-expanded={expanded}
    >
      <span class="text-fg-muted w-3 shrink-0 select-none">{expanded ? '−' : '+'}</span>
      {#if name !== undefined}
        <span class="text-json-key">{name}</span><span class="text-fg-muted">:</span>
      {/if}
      <span class="text-fg-muted">{preview}</span>
      <span
        role="button"
        tabindex="-1"
        class="text-fg-muted hover:text-fg ml-auto hidden px-1 group-hover:inline"
        title={t('tree.copySubtree')}
        onclick={copySubtree}
        onkeydown={(e) => e.key === 'Enter' && copySubtree(e as unknown as MouseEvent)}
      >
        {t(copied ? 'tree.copied' : 'tree.copy')}
      </span>
    </button>

    {#if expanded}
      <div class="border-border/40 ml-3 border-l pl-2">
        {#each shown as entry (entry.key)}
          <JsonTree
            value={entry.value}
            name={entry.key}
            {depth}
            path={childPath(entry.key)}
            level={level + 1}
            search={search?.paths.has(childPath(entry.key)) ? search : undefined}
          />
        {/each}
        {#if entries.length === 0}
          <span class="text-fg-muted italic">{t('tree.empty')}</span>
        {/if}
      </div>
    {/if}
  </div>
{:else}
  <div class="flex gap-1 px-1 font-mono text-xs">
    <span class="w-3 shrink-0"></span>
    {#if name !== undefined}
      <span class="text-json-key">{name}</span><span class="text-fg-muted">:</span>
    {/if}
    <span class={scalarClass(kind)}>{renderScalar(value, kind)}</span>
  </div>
{/if}
