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
  import { config } from '#lib/config/config.svelte.ts';
  import { readImportFile } from '#lib/config/import-file.ts';
  import { downloadText, timestampedFilename } from '#lib/download.ts';
  import { parseImportText, type ParsedFile } from '#lib/environments/format.ts';
  import {
    exportEnvironments,
    importEnvironments,
    type ImportOutcome
  } from '#lib/environments/manage.ts';
  import Alert from './ui/Alert.svelte';
  import Card from './ui/Card.svelte';

  /**
   * Export and import, on the Configuration page.
   *
   * An export is always every environment, as an array, even when there is
   * only Default. An import is previewed first: each environment with its
   * problems, whether its name is taken, and whether it carries a Backend
   * Services key. Each one is imported whole or not at all. A file holding a
   * single configuration, as Swiss 3.1 exported, or a `.env`, applies to the
   * environment in use. A .json or .env file can be chosen or dropped onto
   * the box; any other file is refused before it is read.
   */
  let includeSecrets = $state(false);
  let importText = $state('');
  let parsed = $state<ParsedFile | null>(null);
  let chosen = $state<Record<number, boolean>>({});
  let mode = $state<'copy' | 'replace'>('copy');
  let outcome = $state<ImportOutcome | null>(null);
  let singleApplied = $state<{ applied: number; changed: number } | null>(null);
  let busy = $state(false);
  /** Why a chosen or dropped file was refused. */
  let fileError = $state<string | null>(null);
  let dragging = $state(false);

  const anySecret = $derived(
    config.environments.some((env) => Boolean(config.effectiveFor(env.id)?.clientSecret))
  );

  const taken = (name: string) =>
    config.environments.some((env) => env.name.toLowerCase() === name.toLowerCase());

  const importable = $derived(
    parsed?.kind === 'environments'
      ? parsed.environments.filter((env) => env.errors.length === 0 && chosen[env.position])
      : []
  );
  const anyClash = $derived(
    parsed?.kind === 'environments' && parsed.environments.some((env) => taken(env.name))
  );

  async function download() {
    downloadText(
      timestampedFilename('swiss-environments', 'json'),
      await exportEnvironments({ includeSecret: includeSecrets }),
      'application/json'
    );
  }

  function downloadEnv() {
    downloadText(
      timestampedFilename('swiss-config', 'env'),
      config.toDotEnv({ includeSecret: includeSecrets }),
      'text/plain'
    );
  }

  /** A chosen or dropped file: read into the box and previewed, if it is .json or .env. */
  async function loadFiles(files: readonly File[]) {
    const result = await readImportFile(files);
    if (!result.ok) {
      fileError = result.error;
      return;
    }
    fileError = null;
    importText = result.text;
    preview();
  }

  async function readFile(event: Event & { currentTarget: HTMLInputElement }) {
    const files = [...(event.currentTarget.files ?? [])];
    event.currentTarget.value = '';
    if (files.length > 0) await loadFiles(files);
  }

  /** Only a dragged file is ours to handle; dragged text drops into the box as usual. */
  function carriesFiles(event: DragEvent): boolean {
    return event.dataTransfer?.types.includes('Files') ?? false;
  }

  function onDragOver(event: DragEvent) {
    if (!carriesFiles(event)) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
    dragging = true;
  }

  async function onDrop(event: DragEvent) {
    if (!carriesFiles(event)) return;
    event.preventDefault();
    dragging = false;
    await loadFiles([...(event.dataTransfer?.files ?? [])]);
  }

  /**
   * A file dropped anywhere else on the page would make the browser open it
   * in place of Swiss, losing whatever is unsaved here.
   */
  function guardPage(event: DragEvent) {
    if (carriesFiles(event)) event.preventDefault();
  }

  /**
   * Grows the box to show all of its text, wrapped lines included, so a
   * pasted or dropped file shows whole. It measures again when the text or
   * the box's width changes; past its max height the box scrolls.
   */
  function fitContent(box: HTMLTextAreaElement) {
    const fit = () => {
      box.style.height = 'auto';
      box.style.height = `${box.scrollHeight + box.offsetHeight - box.clientHeight}px`;
    };
    $effect(() => {
      void importText;
      fit();
    });
    let width = box.clientWidth;
    const observer = new ResizeObserver(() => {
      if (box.clientWidth === width) return;
      width = box.clientWidth;
      fit();
    });
    observer.observe(box);
    return () => observer.disconnect();
  }

  function preview() {
    outcome = null;
    singleApplied = null;
    parsed = parseImportText(importText);
    chosen =
      parsed.kind === 'environments'
        ? Object.fromEntries(
            parsed.environments.map((env) => [env.position, env.errors.length === 0])
          )
        : {};
  }

  async function runImport() {
    if (parsed?.kind !== 'environments') return;
    busy = true;
    try {
      outcome = await importEnvironments(importable, { mode });
      parsed = null;
      importText = '';
    } finally {
      busy = false;
    }
  }

  function applySingle() {
    if (parsed?.kind !== 'single' || parsed.errors.length > 0) return;
    singleApplied = config.applyToActive(parsed.layer);
    parsed = null;
    importText = '';
  }
</script>

<svelte:window ondragover={guardPage} ondrop={guardPage} />

<Card title={t('files.title')}>
  {#snippet actions()}
    <button
      type="button"
      class="border-border-control text-fg-muted hover:text-fg rounded-md border px-2 py-1 text-xs"
      onclick={() => config.resetAll()}
      disabled={config.overriddenKeys.length === 0}
    >
      {t('files.resetEdits', { number: config.overriddenKeys.length })}
    </button>
  {/snippet}

  <div class="space-y-5">
    <div>
      <p class="text-sm font-medium">{t('files.export')}</p>
      <p class="text-fg-muted mt-0.5 mb-2 text-xs">
        {t('files.exportNote')}
      </p>
      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          class="bg-primary text-on-primary rounded-md px-2.5 py-1 text-xs font-medium"
          onclick={download}
        >
          {t('files.downloadJson')}
        </button>
        <button
          type="button"
          class="border-border-control text-fg-muted hover:text-fg rounded-md border px-2.5 py-1 text-xs"
          onclick={downloadEnv}
          title={t('files.downloadEnvTitle')}
        >
          {t('files.downloadEnv', { name: config.activeEnvironment.name })}
        </button>
        <label class="text-fg-muted flex cursor-pointer items-center gap-1.5 text-xs">
          <input type="checkbox" bind:checked={includeSecrets} class="accent-primary h-3.5 w-3.5" />
          {t('files.includeSecrets')}
        </label>
      </div>
      {#if includeSecrets && anySecret}
        <p class="text-warning mt-1.5 text-xs">
          {t('files.secretsWarning')}
        </p>
      {/if}
    </div>

    <div>
      <label for="environments-import" class="text-sm font-medium">{t('files.import')}</label>
      <p class="text-fg-muted mt-0.5 mb-1.5 text-xs">
        <Message key="files.importNote" params={{ name: config.activeEnvironment.name }} />
      </p>
      <input
        type="file"
        accept=".json,.env,application/json"
        aria-label={t('files.choose')}
        onchange={readFile}
        class="text-fg-muted file:border-border-control file:bg-bg file:text-fg hover:file:bg-surface-2 mb-2 block cursor-pointer text-xs file:mr-2 file:cursor-pointer file:rounded-md file:border file:px-2.5 file:py-1 file:font-medium"
      />
      <textarea
        id="environments-import"
        bind:value={importText}
        rows="6"
        spellcheck="false"
        placeholder={'{\n  "swissEnvironmentsVersion": 1,\n  "environments": [ … ]\n}\n\nor\n\nISSUER_URI=https://idp.example'}
        class="bg-bg max-h-160 w-full rounded-md border px-2 py-1.5 font-mono text-xs {dragging
          ? 'border-primary outline-primary outline-2'
          : 'border-border-control'}"
        {@attach fitContent}
        ondragover={onDragOver}
        ondragleave={() => (dragging = false)}
        ondrop={onDrop}
        oninput={() => (fileError = null)}></textarea>
      {#if fileError}
        <div class="mt-2">
          <Alert severity="error" title={t('files.notLoaded')}>{fileError}</Alert>
        </div>
      {/if}
      <button
        type="button"
        class="border-border-control text-fg-muted hover:text-fg mt-2 rounded-md border px-2.5 py-1 text-xs disabled:opacity-40"
        onclick={preview}
        disabled={importText.trim() === ''}
      >
        {t('files.preview')}
      </button>

      {#if parsed?.kind === 'invalid'}
        <div class="mt-2">
          <Alert severity="error" title={t('files.cannotImport')}>{parsed.error}</Alert>
        </div>
      {:else if parsed?.kind === 'single'}
        <div class="border-border mt-3 space-y-2 rounded-md border p-3 text-xs">
          <p>
            {t('files.single', {
              count: Object.keys(parsed.layer).length,
              name: config.activeEnvironment.name
            })}
          </p>
          {#each parsed.errors as e, i (i)}<p class="text-error">{e}</p>{/each}
          {#each parsed.notes as n, i (i)}<p class="text-fg-muted">{n}</p>{/each}
          <button
            type="button"
            class="bg-primary text-on-primary rounded-md px-2.5 py-1 font-medium disabled:opacity-40"
            disabled={parsed.errors.length > 0}
            onclick={applySingle}
          >
            {t('files.apply', { name: config.activeEnvironment.name })}
          </button>
          {#if parsed.errors.length > 0}
            <p class="text-fg-muted">{t('files.allOrNothing')}</p>
          {/if}
        </div>
      {:else if parsed?.kind === 'environments'}
        <div
          class="border-border mt-3 space-y-3 rounded-md border p-3 text-xs"
          data-testid="import-preview"
        >
          {#each parsed.notes as n, i (i)}<p class="text-fg-muted">{n}</p>{/each}
          <ul class="space-y-2">
            {#each parsed.environments as env (env.position)}
              <li class="space-y-0.5">
                <label class="flex items-center gap-2">
                  <input
                    type="checkbox"
                    bind:checked={chosen[env.position]}
                    disabled={env.errors.length > 0}
                    class="accent-primary h-3.5 w-3.5"
                  />
                  <span class="font-medium">{env.name}</span>
                  {#if taken(env.name)}
                    <span class="text-fg-muted">
                      {mode === 'replace'
                        ? t('files.replaces')
                        : t('files.willBeNamed', { name: config.uniqueName(env.name) })}
                    </span>
                  {/if}
                  {#if env.key}
                    <span
                      class="border-border-control text-fg-muted rounded border px-1 text-[10px]"
                    >
                      {t('files.carriesKey')}
                    </span>
                  {/if}
                </label>
                {#each env.errors as e, i (i)}<p class="text-error ml-5">{e}</p>{/each}
                {#each env.notes as n, i (i)}<p class="text-fg-muted ml-5">{n}</p>{/each}
              </li>
            {/each}
          </ul>
          {#if anyClash}
            <fieldset class="flex flex-wrap gap-3">
              <legend class="text-fg-muted mb-1">{t('files.nameUsed')}</legend>
              <label class="flex items-center gap-1.5">
                <input type="radio" bind:group={mode} value="copy" class="accent-primary" />
                {t('files.asCopy')}
              </label>
              <label class="flex items-center gap-1.5">
                <input type="radio" bind:group={mode} value="replace" class="accent-primary" />
                {t('files.replace')}
              </label>
            </fieldset>
          {/if}
          <button
            type="button"
            class="bg-primary text-on-primary rounded-md px-2.5 py-1 font-medium disabled:opacity-40"
            disabled={importable.length === 0 || busy}
            onclick={runImport}
          >
            {t('files.importCount', { count: importable.length })}
          </button>
        </div>
      {/if}

      {#if singleApplied !== null}
        {@const unchanged = singleApplied.applied - singleApplied.changed}
        <!-- Green when something changed; yellow when nothing did, so it does not read as a success. -->
        <div class="mt-2">
          {#if singleApplied.changed > 0}
            <Alert severity="success">
              {t('files.applied', {
                count: singleApplied.changed,
                name: config.activeEnvironment.name
              })}
              {#if unchanged > 0}{t('files.alreadySet', { count: unchanged })}{/if}
            </Alert>
          {:else}
            <Alert severity="warning" title={t('files.unchanged')}>
              {singleApplied.applied > 0 ? t('files.allMatch') : t('files.nothingToApply')}
            </Alert>
          {/if}
        </div>
      {/if}
      {#if outcome}
        <div class="mt-2 space-y-2" role="status">
          {#if outcome.imported.length > 0}
            <Alert severity="success">
              {t('files.imported', {
                names: outcome.imported
                  .map((i) => {
                    const named = i.key ? 'files.importedWithKey' : 'files.importedName';
                    const replaced = i.key ? 'files.replacedWithKey' : 'files.replacedName';
                    return t(i.replaced ? replaced : named, { name: i.name });
                  })
                  .join(', ')
              })}
            </Alert>
          {/if}
          {#each outcome.keyProblems as problem, i (i)}
            <Alert severity="warning" title={t('files.withoutKey', { name: problem.name })}>
              {problem.error}
            </Alert>
          {/each}
          {#each outcome.refused as refused, i (i)}
            <Alert severity="error" title={t('files.refused', { name: refused.name })}>
              {refused.errors.join(' ')}
            </Alert>
          {/each}
        </div>
      {/if}
    </div>
  </div>
</Card>
