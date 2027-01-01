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
  import { tick } from 'svelte';
  import { config } from '#lib/config/config.svelte.ts';
  import { diagnostics } from '#lib/diagnostics/diagnostics.svelte.ts';
  import type { CheckGroup, CheckResult } from '#lib/diagnostics/types.ts';
  import {
    countByStatus,
    filterLabel,
    matchesFilter,
    type StatusFilter
  } from '#lib/diagnostics/filter.ts';
  import CheckRow from '#lib/components/CheckRow.svelte';
  import Markdown from '#lib/components/Markdown.svelte';
  import UrlLink from '#lib/components/UrlLink.svelte';
  import CheckStatusFilter from '#lib/components/CheckStatusFilter.svelte';
  import Alert from '#lib/components/ui/Alert.svelte';
  import Card from '#lib/components/ui/Card.svelte';
  import Spinner from '#lib/components/ui/Spinner.svelte';
  import { downloadText, timestampedFilename } from '#lib/download.ts';
  import { GROUP_LABELS } from '#lib/diagnostics/groups.ts';

  /**
   * One filter per group, so narrowing Discovery to failures does not also
   * hide everything that passed under Environment.
   *
   * Not reset between runs: if you have filtered down to failures and hit
   * "Run again", you are almost certainly still looking for failures.
   */
  let filters = $state<Record<CheckGroup, StatusFilter>>({
    environment: 'all',
    discovery: 'all',
    capabilities: 'all',
    cors: 'all',
    flow: 'all',
    permissions: 'all'
  });

  const groups = $derived(
    (Object.keys(GROUP_LABELS) as CheckGroup[])
      .map((group) => {
        const checks = diagnostics.results.filter((r) => r.group === group);
        return {
          group,
          checks,
          counts: countByStatus(checks),
          // The card itself is keyed off `checks`, not this: a group whose
          // every row is filtered out still has to render, or the dropdown
          // that hid them disappears with them and the filter cannot be
          // undone.
          visible: checks.filter((check) => matchesFilter(check.status, filters[group]))
        };
      })
      .filter((g) => g.checks.length > 0)
  );

  /**
   * The rows that need a look, listed under the Summary counts in the same
   * order. Passed and manual are left out: a pass needs nothing, and every
   * manual row carries the same caveat the card already explains.
   */
  const ATTENTION = [
    { status: 'warn', label: 'checks.warnings', class: 'text-warning' },
    { status: 'fail', label: 'checks.failed', class: 'text-error' },
    { status: 'skip', label: 'checks.skipped', class: 'text-fg-muted' }
  ] as const;

  const attention = $derived(
    ATTENTION.map((entry) => ({
      ...entry,
      checks: diagnostics.results.filter((r) => r.status === entry.status)
    })).filter((entry) => entry.checks.length > 0)
  );

  /** Opens a check's row and scrolls to it, clearing a filter that hides it. */
  async function jumpTo(check: CheckResult) {
    if (!matchesFilter(check.status, filters[check.group])) {
      filters[check.group] = 'all';
      await tick();
    }
    const row = document.getElementById(`check-${check.id}`);
    if (!(row instanceof HTMLDetailsElement)) return;
    row.open = true;
    row.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function downloadReport() {
    downloadText(
      timestampedFilename('swiss-diagnostics', 'md'),
      diagnostics.exportMarkdown(),
      'text/markdown'
    );
  }
</script>

<div class="space-y-6">
  <header class="flex flex-wrap items-start justify-between gap-4">
    <div>
      <div class="flex items-center gap-3">
        <h1 class="text-2xl font-semibold">{t('checks.title')}</h1>
        <!-- Covers discovery as well as the checks, until the last result is in. -->
        {#if diagnostics.running}<Spinner label={t('checks.running')} />{/if}
      </div>
      <p class="text-fg-muted mt-1 text-sm">
        {t('checks.intro')}
      </p>
    </div>
    <div class="flex shrink-0 gap-2">
      {#if diagnostics.running}
        <button
          type="button"
          class="border-border-control text-fg-muted hover:text-fg rounded-md border px-3 py-1.5 text-sm"
          onclick={() => diagnostics.abort()}
        >
          {t('checks.stop')}
        </button>
      {:else}
        <button
          type="button"
          class="bg-primary text-on-primary rounded-md px-3 py-1.5 text-sm font-medium"
          onclick={() => diagnostics.run()}
        >
          {diagnostics.hasRun ? t('checks.again') : t('checks.run')}
        </button>
      {/if}
      {#if diagnostics.results.length > 0}
        <button
          type="button"
          class="border-border-control text-fg-muted hover:text-fg rounded-md border px-3 py-1.5 text-sm"
          onclick={downloadReport}
        >
          {t('checks.report')}
        </button>
      {/if}
    </div>
  </header>

  {#if config.loadError}
    <Alert severity="warning" title={t('checks.onDefaults')}>
      <p>
        {t('checks.onDefaultsNote')}
      </p>
    </Alert>
  {/if}

  {#each config.errors as issue, i (i)}
    <Alert severity="error">{issue.message}</Alert>
  {/each}

  {#if diagnostics.stale}
    <Alert severity="info" title={t('checks.stale')}>
      <p>{t('checks.staleNote')}</p>
    </Alert>
  {/if}

  {#if diagnostics.stopped && !diagnostics.running}
    <Alert severity="info" title={t('checks.stopped')}>
      <p>
        {#if diagnostics.results.length === 0}
          {t('checks.stoppedEarly')}
        {:else}
          {t('checks.stoppedAfter', { count: diagnostics.results.length })}
        {/if}
        {t('checks.cancelled')}
      </p>
    </Alert>
  {/if}

  {#if diagnostics.results.length === 0 && !diagnostics.running && !diagnostics.stopped}
    <Card>
      <p class="text-fg-muted text-sm">
        <Message
          key="checks.nothingRun"
          params={{
            base: config.current.fhirBaseUrl || t('checks.noBase'),
            issuer: config.current.authIssuer || t('checks.noIssuer')
          }}
        />
      </p>
      <p class="text-fg-muted mt-2 text-xs">
        <Message key="checks.readOnly" />
      </p>
    </Card>
  {/if}

  {#if diagnostics.results.length > 0}
    {@const s = diagnostics.summary}
    <Card title={t('checks.summary')}>
      <div class="flex flex-wrap gap-4 text-sm">
        <span class="text-success">{t('checks.passedCount', { count: s.pass })}</span>
        <span class="text-warning">{t('checks.warningsCount', { count: s.warn })}</span>
        <span class="text-error">{t('checks.failedCount', { count: s.fail })}</span>
        <span class="text-fg-muted">{t('checks.skippedCount', { count: s.skip })}</span>
        <span class="text-info">{t('checks.manualCount', { count: s.manual })}</span>
      </div>
      {#if s.manual > 0}
        <p class="text-fg-muted mt-2 text-xs">
          {t('checks.manualNote')}
        </p>
      {/if}
      {#each attention as entry (entry.status)}
        <div class="mt-3">
          <h3 class="text-xs font-medium {entry.class}">{t(entry.label)}</h3>
          <ul class="mt-1 space-y-1">
            {#each entry.checks as check (check.id)}
              <li class="text-xs">
                <button
                  type="button"
                  class="hover:text-primary text-left underline decoration-dotted underline-offset-2"
                  onclick={() => jumpTo(check)}
                >
                  {check.title}
                </button>
                <span class="text-fg-muted">
                  &middot; {t(GROUP_LABELS[check.group].title)} &middot;
                  <Markdown text={check.summary} inline />
                </span>
              </li>
            {/each}
          </ul>
        </div>
      {/each}
    </Card>
  {/if}

  {#each groups as { group, checks, counts, visible } (group)}
    <Card title={t(GROUP_LABELS[group].title)} subtitle={t(GROUP_LABELS[group].blurb)}>
      {#snippet actions()}
        <CheckStatusFilter
          label={t(GROUP_LABELS[group].title)}
          value={filters[group]}
          {counts}
          onChange={(next) => (filters[group] = next)}
        />
      {/snippet}
      {#if visible.length === 0}
        <p class="text-fg-muted py-1 text-sm">
          <Message
            key="checks.noneShown"
            params={{ count: checks.length, status: t(filterLabel(filters[group])) }}
          />
          <button
            type="button"
            class="text-primary underline underline-offset-2"
            onclick={() => (filters[group] = 'all')}
          >
            {t('log.showAll')}
          </button>
        </p>
      {:else}
        <div class="-mx-4 -my-3">
          {#each visible as check (check.id)}
            <CheckRow {check} />
          {/each}
        </div>
      {/if}
    </Card>
  {/each}

  {#if diagnostics.running}
    <p class="text-fg-muted text-sm">{t('checks.runningNow')}</p>
  {/if}

  {#if Object.keys(diagnostics.endpoints).length > 0}
    <Card title={t('checks.endpoints')} subtitle={t('checks.endpointsNote')}>
      <dl class="space-y-1.5">
        {#each Object.entries(diagnostics.endpoints) as [key, sourced] (key)}
          <div class="flex flex-wrap items-baseline gap-2 text-xs">
            <dt class="text-fg-muted w-56 shrink-0 font-mono">{key}</dt>
            <dd class="font-mono break-all"><UrlLink value={sourced.value} /></dd>
            <span class="text-fg-muted italic">{sourced.source}</span>
          </div>
        {/each}
      </dl>

      {#if diagnostics.conflicts.length > 0}
        <div class="border-border mt-4 border-t pt-3">
          <p class="text-warning text-sm font-medium">
            {t('checks.conflicts', { count: diagnostics.conflicts.length })}
          </p>
          <p class="text-fg-muted mt-1 mb-2 text-xs">
            {t('checks.conflictsNote')}
          </p>
          <ul class="space-y-2">
            {#each diagnostics.conflicts as conflict (conflict.key)}
              <li class="text-xs">
                <code class="font-mono">{conflict.key}</code>
                <span class={conflict.severity === 'warn' ? 'text-warning' : 'text-fg-muted'}>
                  ({t(conflict.severity === 'warn' ? 'checks.substantive' : 'checks.cosmetic')})
                </span>
                <div class="text-fg-muted mt-0.5 pl-3">
                  <div>
                    {t('checks.using', { source: conflict.chosen.source })}
                    <span class="font-mono"><UrlLink value={conflict.chosen.value} /></span>
                  </div>
                  {#each conflict.others as other (other.source)}
                    <div>
                      {t('checks.ignoring', { source: other.source })}
                      <span class="font-mono"><UrlLink value={other.value} /></span>
                    </div>
                  {/each}
                </div>
              </li>
            {/each}
          </ul>
        </div>
      {/if}
    </Card>
  {/if}
</div>
