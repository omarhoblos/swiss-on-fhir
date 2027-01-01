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
  import { i18n, t } from '#lib/i18n/i18n.svelte.ts';
  import Message from '#lib/i18n/Message.svelte';
  import { config } from '#lib/config/config.svelte.ts';
  import { fieldSpec, type FieldSpec } from '#lib/config/fields.ts';
  import type { AppConfig } from '#lib/config/types.ts';
  import type { ParamMessageKey } from '#lib/i18n/types.ts';
  import { keyPairInfo, type KeyPairInfo } from '#lib/oidc/keys.ts';
  import { formatAbsolute } from '#lib/time.ts';
  import ConfigField from '#lib/components/ConfigField.svelte';
  import EnvironmentsCard from '#lib/components/EnvironmentsCard.svelte';
  import ImportExportCard from '#lib/components/ImportExportCard.svelte';
  import Alert from '#lib/components/ui/Alert.svelte';
  import Card from '#lib/components/ui/Card.svelte';
  import CopyButton from '#lib/components/ui/CopyButton.svelte';

  const specs = (keys: (keyof AppConfig)[]) => keys.map(fieldSpec);
  const serverFields = specs(['fhirBaseUrl', 'authIssuer', 'defaultLaunchType']);
  const signInFields = specs(['clientId', 'clientSecret', 'scopes']);
  const backendFields = specs(['backendClientId', 'backendScopes']);
  const testingFields = specs([
    'clientAuthMethod',
    'audMode',
    'scopeSyntax',
    'tokenStorage',
    'redactSecrets'
  ]);

  /** A file for another version of Swiss could be wrong in every line. */
  const MAX_TRANSLATION_PROBLEMS = 20;

  const KEY_SOURCES = {
    generated: 'config.keyGenerated',
    imported: 'config.keyImported',
    deployment: 'config.keyFromDeployment'
  } as const satisfies Record<KeyPairInfo['source'], ParamMessageKey>;

  /** The active environment's Backend Services key, re-read when the environment changes. */
  let backendKey = $state<KeyPairInfo | null>(null);
  $effect(() => {
    const envId = config.activeEnvironmentId;
    void keyPairInfo(envId).then((info) => {
      if (config.activeEnvironmentId === envId) backendKey = info;
    });
  });
</script>

<!-- Resets only the settings in one card; "Reset this environment's edits" under Export and import resets every one. -->
{#snippet resetAll(fields: readonly FieldSpec[], label: string, title: string)}
  {@const edited = fields.filter((f) => config.isOverridden(f.key))}
  <button
    type="button"
    class="border-border-control text-fg-muted hover:text-fg rounded-md border px-2 py-1 text-xs disabled:cursor-not-allowed disabled:opacity-40"
    aria-label={label}
    {title}
    onclick={() => edited.forEach((f) => config.resetField(f.key))}
    disabled={edited.length === 0}
  >
    {t('config.resetCard')}
  </button>
{/snippet}

<div class="space-y-6">
  <header>
    <h1 class="text-2xl font-semibold">{t('config.title')}</h1>
    <p class="text-fg-muted mt-1 text-sm">
      <Message key="config.intro" />
    </p>
  </header>

  {#if config.environmentNotice}
    <Alert severity="warning">{config.environmentNotice}</Alert>
  {/if}

  {#if config.deploymentIssues.length > 0}
    <Alert severity="warning" title={t('config.fileProblems')}>
      <ul class="list-inside list-disc space-y-0.5">
        {#each config.deploymentIssues as issue, i (i)}
          <li>{issue}</li>
        {/each}
      </ul>
    </Alert>
  {/if}

  {#if i18n.problems.length > 0}
    <Alert severity="warning" title={t('config.translationProblems')}>
      <p>{t('config.translationProblemsNote')}</p>
      <ul class="mt-2 list-inside list-disc space-y-0.5">
        {#each i18n.problems.slice(0, MAX_TRANSLATION_PROBLEMS) as problem, i (i)}
          <li class="wrap-anywhere">{problem}</li>
        {/each}
      </ul>
      {#if i18n.problems.length > MAX_TRANSLATION_PROBLEMS}
        <p class="mt-2">
          {t('config.translationProblemsMore', {
            count: i18n.problems.length - MAX_TRANSLATION_PROBLEMS
          })}
        </p>
      {/if}
    </Alert>
  {/if}

  {#if config.deploymentServesSecrets || config.deploymentServesKeys}
    <Alert severity="warning" title={t('config.filePlaintext')}>
      <p>
        <Message
          key={!config.deploymentServesKeys
            ? 'config.fileCarriesSecrets'
            : config.deploymentServesSecrets
              ? 'config.fileCarriesBoth'
              : 'config.fileCarriesKeys'}
        />
      </p>
    </Alert>
  {/if}

  {#if config.loadError}
    <Alert severity="error" title={t('config.runtimeNotLoaded')}>
      <p>{config.loadError}</p>
      <p class="mt-2">
        <Message key="config.runtimeNotLoadedNote" />
      </p>
    </Alert>
  {/if}

  {#if config.launchInfo}
    <Alert severity="info" title={t('config.launchOverride')}>
      <p>
        {#if config.launchInfo.overriddenFhirBaseUrl}
          <Message
            key="config.launchOverrideInstead"
            params={{
              used: config.launchInfo.fhirBaseUrl,
              configured: config.launchInfo.overriddenFhirBaseUrl
            }}
          />
        {:else}
          <Message
            key="config.launchOverrideNote"
            params={{ used: config.launchInfo.fhirBaseUrl }}
          />
        {/if}
      </p>
    </Alert>
  {/if}

  {#each config.errors as issue, i (i)}
    <Alert severity="error">{issue.message}</Alert>
  {/each}

  <EnvironmentsCard />

  <Card
    title={t('config.editing', { name: config.activeEnvironment.name })}
    subtitle={t('config.serversNote')}
  >
    {#snippet actions()}
      {@render resetAll(serverFields, t('config.resetServers'), t('config.resetServersTitle'))}
    {/snippet}
    {#each serverFields as spec (spec.key)}
      <ConfigField {spec} />
    {/each}
  </Card>

  {#if config.current.defaultLaunchType !== 'backend-services'}
    <Card title={t('config.signIn')} subtitle={t('config.signInNote')}>
      {#snippet actions()}
        {@render resetAll(signInFields, t('config.resetSignIn'), t('config.resetSignInTitle'))}
      {/snippet}
      {#each signInFields as spec (spec.key)}
        <ConfigField {spec} />
      {/each}
    </Card>
  {:else}
    <Card title={t('config.backend')} subtitle={t('config.backendNote')}>
      {#snippet actions()}
        {@render resetAll(backendFields, t('config.resetBackend'), t('config.resetBackendTitle'))}
      {/snippet}
      {#each backendFields as spec (spec.key)}
        <ConfigField {spec} />
      {/each}
      <p class="text-fg-muted mt-2 text-xs" data-testid="backend-key-status">
        {#if backendKey}
          {t(KEY_SOURCES[backendKey.source], {
            alg: backendKey.alg,
            date: formatAbsolute(new Date(backendKey.createdAt))
          })}
        {:else}
          {t('config.noKey')}
        {/if}
        <Message key="config.manageKey" links={{ launch: '/launch' }} />
      </p>
    </Card>
  {/if}

  <Card title={t('common.redirectUri')} subtitle={t('config.redirectNote')}>
    {#snippet actions()}
      <CopyButton value={config.redirectUri} />
    {/snippet}
    <code class="bg-bg border-border inline-block rounded border px-2 py-1 font-mono text-sm">
      {config.redirectUri}
    </code>
    <p class="text-fg-muted mt-2 text-xs">
      <Message key="config.redirectHelp" />
    </p>
  </Card>

  <Card title={t('config.frames')} subtitle={t('config.framesNote')}>
    {#if config.frameAncestors === undefined}
      <p class="text-fg-muted text-sm">
        <Message key="config.framesUnknown" />
      </p>
    {:else if config.frameAncestors === null}
      <p class="text-sm">
        <Message key="config.framesNone" />
      </p>
      <p class="text-fg-muted mt-2 text-xs">
        {t('config.framesDev')}
      </p>
    {:else}
      <div class="flex flex-wrap gap-1.5" data-testid="frame-ancestors">
        {#each config.frameAncestors as source (source)}
          <code class="bg-bg border-border rounded border px-2 py-1 font-mono text-sm">
            {source}
          </code>
        {/each}
      </div>
      <p class="text-fg-muted mt-2 text-xs">
        {#if config.frameAncestors.includes("'none'")}
          {t('config.framesNobody')}
        {:else if config.frameAncestors.every((s) => s === "'self'")}
          {t('config.framesSelf')}
        {:else}
          {t(
            config.frameAncestors.includes("'self'")
              ? 'config.framesSelfAndListed'
              : 'config.framesListed'
          )}
        {/if}
      </p>
    {/if}
    <p class="text-fg-muted mt-2 text-xs">
      <Message key="config.framesHelp" links={{ docs: '/how-it-works#container' }} />
    </p>
  </Card>

  <Card title={t('config.testing')} subtitle={t('config.testingNote')}>
    {#snippet actions()}
      {@render resetAll(testingFields, t('config.resetTesting'), t('config.resetTestingTitle'))}
    {/snippet}
    {#each testingFields as spec (spec.key)}
      <ConfigField {spec} />
    {/each}
  </Card>

  {#if config.warnings.length > 0}
    <Card title={t('config.warnings')} subtitle={t('config.warningsNote')}>
      <ul class="space-y-2">
        {#each config.warnings as issue, i (i)}
          <li class="text-warning text-xs">{issue.message}</li>
        {/each}
      </ul>
    </Card>
  {/if}

  {#if config.ignoredKeys.length > 0}
    <Card title={t('config.ignored')} subtitle={t('config.ignoredNote')}>
      <ul class="space-y-2">
        {#each config.ignoredKeys as issue, i (i)}
          <li class="text-fg-muted text-xs">
            <code class="font-mono">{issue.ignoredKey}</code> &mdash; {issue.message}
          </li>
        {/each}
      </ul>
    </Card>
  {/if}

  <ImportExportCard />

  <Card title={t('config.fingerprint')} subtitle={t('config.fingerprintNote')}>
    <code class="text-fg-muted font-mono text-[11px] break-all">{config.fingerprint}</code>
    <p class="text-fg-muted mt-2 text-xs">
      {t('config.fingerprintHelp')}
    </p>
  </Card>
</div>
