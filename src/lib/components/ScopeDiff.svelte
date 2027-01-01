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
  import Message from '#lib/i18n/Message.svelte';
  import type { GrantedScopes, ScopeDiff } from '#lib/smart/scopes.ts';
  import { hasRealReduction } from '#lib/smart/scopes.ts';

  let { diff, source }: { diff: ScopeDiff; source: GrantedScopes['source'] } = $props();

  const reduced = $derived(hasRealReduction(diff));
</script>

<div class="space-y-3">
  <p class="text-sm">
    {#if reduced}
      <span class="text-warning font-medium"> {t('scopes.reduced')} </span>
    {:else if diff.normalized.length > 0}
      <span class="text-success font-medium">
        {t('scopes.grantedRewritten')}
      </span>
    {:else}
      <span class="text-success font-medium">{t('scopes.granted')}</span>
    {/if}
  </p>

  {#if source === 'access-token'}
    <p class="text-fg-muted text-xs">
      <Message key="scopes.fromAccessToken" />
    </p>
  {:else if source === 'implied'}
    <p class="text-fg-muted text-xs">
      {t('scopes.implied')}
    </p>
  {/if}

  {#if diff.dropped.length > 0}
    <div>
      <p class="text-error text-xs font-medium">
        {t('scopes.dropped', { number: diff.dropped.length })}
      </p>
      <ul class="mt-1 space-y-0.5">
        {#each diff.dropped as scope (scope.raw)}
          <li class="font-mono text-xs">{scope.raw}</li>
        {/each}
      </ul>
      <p class="text-fg-muted mt-1 text-xs">
        {t('scopes.droppedNote')}
      </p>
    </div>
  {/if}

  {#if diff.narrowed.length > 0}
    <div>
      <p class="text-warning text-xs font-medium">
        {t('scopes.narrowed', { number: diff.narrowed.length })}
      </p>
      <ul class="mt-1 space-y-0.5">
        {#each diff.narrowed as change (change.from.raw)}
          <li class="font-mono text-xs">
            {change.from.raw} <span class="text-fg-muted">&rarr;</span>
            {change.to.raw}
          </li>
        {/each}
      </ul>
      <p class="text-fg-muted mt-1 text-xs">{t('scopes.narrowedNote')}</p>
    </div>
  {/if}

  {#if diff.covered.length > 0}
    <div>
      <p class="text-success text-xs font-medium">
        {t('scopes.covered', { number: diff.covered.length })}
      </p>
      <ul class="mt-1 space-y-0.5">
        {#each diff.covered as change (change.from.raw)}
          <li class="font-mono text-xs">
            {change.from.raw} <span class="text-fg-muted">&larr;</span>
            {change.by.raw}
          </li>
        {/each}
      </ul>
      <p class="text-fg-muted mt-1 text-xs">
        {t('scopes.coveredNote')}
      </p>
    </div>
  {/if}

  {#if diff.normalized.length > 0}
    <div>
      <p class="text-info text-xs font-medium">
        {t('scopes.rewritten', { number: diff.normalized.length })}
      </p>
      <ul class="mt-1 space-y-0.5">
        {#each diff.normalized as change (change.from.raw)}
          <li class="font-mono text-xs">
            {change.from.raw} <span class="text-fg-muted">&rarr;</span>
            {change.to.raw}
          </li>
        {/each}
      </ul>
      <p class="text-fg-muted mt-1 text-xs">
        {t('scopes.rewrittenNote')}
      </p>
    </div>
  {/if}

  {#if diff.added.length > 0}
    <div>
      <p class="text-fg-muted text-xs font-medium">
        {t('scopes.added', { number: diff.added.length })}
      </p>
      <ul class="mt-1 space-y-0.5">
        {#each diff.added as scope (scope.raw)}
          <li class="font-mono text-xs">{scope.raw}</li>
        {/each}
      </ul>
    </div>
  {/if}

  {#if diff.unchanged.length > 0}
    <details open>
      <summary class="text-fg-muted cursor-pointer text-xs">
        {t('scopes.unchanged', { number: diff.unchanged.length })}
      </summary>
      <ul class="mt-1 space-y-0.5 pl-3">
        {#each diff.unchanged as scope (scope.raw)}
          <li class="text-success font-mono text-xs">{scope.raw}</li>
        {/each}
      </ul>
    </details>
  {/if}
</div>
