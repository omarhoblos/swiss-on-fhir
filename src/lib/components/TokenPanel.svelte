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
  import CopyButton from './ui/CopyButton.svelte';
  import { fromEpochSeconds, formatAbsolute } from '#lib/time.ts';
  import { claimText, type ClaimKind } from '#lib/oidc/claims.ts';
  import type { JwtClaims, JwtHeader } from '#lib/oidc/jwt.ts';

  let {
    title,
    token,
    header,
    claims,
    sensitive = false,
    note,
    onclaim
  }: {
    title: string;
    token?: string;
    header?: JwtHeader;
    claims?: JwtClaims;
    /** Masks the value until revealed. */
    sensitive?: boolean;
    note?: string;
    /**
     * Opens the glossary on a claim or header parameter. Every name
     * carries its definition as hover text either way; with this set, it is
     * also a button, which is the only way to read it on a touch screen.
     */
    onclaim?: (name: string, kind: ClaimKind) => void;
  } = $props();

  // null means "follow the prop"; a boolean is the user's explicit choice.
  // Initialising $state from a prop directly would freeze it at the first value.
  let revealedOverride = $state<boolean | null>(null);
  const revealed = $derived(revealedOverride ?? !sensitive);

  const claimEntries = $derived(claims ? Object.entries(claims) : []);

  /** Renders epoch-second claims as dates, which is what you want to read. */
  function renderClaim(key: string, value: unknown): string {
    if (['exp', 'iat', 'nbf', 'auth_time'].includes(key) && typeof value === 'number') {
      return `${value}  (${formatAbsolute(fromEpochSeconds(value))})`;
    }
    if (typeof value === 'object' && value !== null) return JSON.stringify(value);
    return String(value);
  }
</script>

{#snippet name(key: string, kind: ClaimKind)}
  {#if onclaim}
    <button
      type="button"
      class="hover:text-primary cursor-help text-left break-all underline decoration-dotted underline-offset-2"
      title={claimText(key, kind)}
      onclick={() => onclaim(key, kind)}
    >
      {key}
    </button>
  {:else}
    <span class="cursor-help" title={claimText(key, kind)}>{key}</span>
  {/if}
{/snippet}

<details class="border-border/60 border-b last:border-b-0">
  <summary class="hover:bg-surface-2/40 flex items-center gap-2 px-4 py-2.5">
    <span class="text-sm font-medium">{title}</span>
    {#if !token && !claims}
      <span class="text-fg-muted text-xs">{t('tokens.notPresent')}</span>
    {/if}
    {#if token}
      <!-- Copies without revealing: the mask is about what is on screen. -->
      <span class="ml-auto"><CopyButton value={token} /></span>
    {/if}
  </summary>

  <div class="space-y-3 px-4 pb-4">
    {#if note}
      <p class="text-fg-muted text-xs">{note}</p>
    {/if}

    {#if token}
      <div>
        {#if sensitive}
          <div class="flex flex-wrap items-center gap-2">
            {#if !revealed}
              <button
                type="button"
                class="border-border-control text-fg-muted hover:text-fg rounded border px-2 py-1 text-xs"
                onclick={() => (revealedOverride = true)}
              >
                {t('common.reveal')}
              </button>
              <span class="text-fg-muted font-mono text-xs">
                {token.slice(0, 6)}&hellip;{token.slice(-4)}
              </span>
            {:else}
              <button
                type="button"
                class="border-border-control text-fg-muted hover:text-fg rounded border px-2 py-1 text-xs"
                onclick={() => (revealedOverride = false)}
              >
                {t('common.hide')}
              </button>
            {/if}
          </div>
        {/if}
        {#if revealed}
          <pre
            class="bg-bg border-border {sensitive
              ? 'mt-2'
              : ''} max-h-40 overflow-auto rounded border p-2 font-mono text-[11px] break-all whitespace-pre-wrap">{token}</pre>
        {/if}
      </div>
    {/if}

    {#if header}
      <div>
        <p class="text-fg-muted text-xs font-medium">{t('tokens.header')}</p>
        <dl class="mt-1 space-y-0.5">
          {#each Object.entries(header) as [key, value] (key)}
            <div class="flex gap-2 font-mono text-[11px]">
              <dt class="text-json-key w-32 shrink-0 break-all">
                {@render name(key, 'header')}
              </dt>
              <dd class="break-all">{String(value)}</dd>
            </div>
          {/each}
        </dl>
      </div>
    {/if}

    {#if claimEntries.length > 0}
      <div>
        <p class="text-fg-muted text-xs font-medium">{t('tokens.claims')}</p>
        <dl class="mt-1 space-y-0.5">
          {#each claimEntries as [key, value] (key)}
            <div class="flex gap-2 font-mono text-[11px]">
              <dt class="text-json-key w-32 shrink-0 break-all">
                {@render name(key, 'claim')}
              </dt>
              <dd class="break-all">{renderClaim(key, value)}</dd>
            </div>
          {/each}
        </dl>
      </div>
    {/if}
  </div>
</details>
