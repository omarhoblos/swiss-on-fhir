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
  import { onMount } from 'svelte';
  import { config } from '#lib/config/config.svelte.ts';
  import { snapshotConfig } from '#lib/config/merge.ts';
  import { diagnostics } from '#lib/diagnostics/diagnostics.svelte.ts';
  import { session } from '#lib/auth/session.svelte.ts';
  import { exchangeLog } from '#lib/http/log.svelte.ts';
  import {
    requestBackendToken,
    suggestSystemScopes,
    type BuiltAssertion
  } from '#lib/oidc/assertion.ts';
  import {
    canGenerateKeys,
    deleteKeyPair,
    exportPublicJwks,
    generateKeyPair,
    keyPairInfo,
    type KeyPairInfo,
    type SigningAlg
  } from '#lib/oidc/keys.ts';
  import { resolveLaunchContext } from '#lib/smart/context.ts';
  import { importPrivateKey, readKeyText } from '#lib/oidc/key-import.ts';
  import { storeKeyPair } from '#lib/oidc/keys.ts';
  import { formatAbsolute } from '#lib/time.ts';
  import Alert from './ui/Alert.svelte';
  import Card from './ui/Card.svelte';
  import CopyButton from './ui/CopyButton.svelte';

  let keyInfo = $state<KeyPairInfo | null>(null);
  /**
   * An EHR launch link's `iss` is applied: the endpoints are that server's,
   * named by a link, not by configuration. A signed assertion goes there only
   * once the user says so, as the launch page asks before a client secret
   * travels to such a server.
   */
  const linkNamedServer = $derived(
    config.launchInfo?.overriddenFhirBaseUrl ? config.launchInfo.fhirBaseUrl : null
  );
  let allowLinkServer = $state(false);
  let jwks = $state<string | null>(null);
  let alg = $state<SigningAlg>('RS384');
  let scope = $state('');
  let busy = $state(false);
  let message = $state<string | null>(null);
  let error = $state<string | null>(null);
  let assertion = $state<BuiltAssertion | null>(null);

  const tokenEndpoint = $derived(diagnostics.endpoints.token_endpoint?.value ?? null);
  /** This environment's Backend Services client, else its sign-in client. */
  const clientId = $derived(config.current.backendClientId || config.current.clientId);

  onMount(() => {
    void refreshKey();
    scope = config.current.backendScopes || suggestSystemScopes(config.current.scopes);
  });

  async function refreshKey() {
    const envId = config.activeEnvironmentId;
    keyInfo = await keyPairInfo(envId);
    const exported = await exportPublicJwks(envId);
    jwks = exported ? JSON.stringify(exported, null, 2) : null;
  }

  async function generate() {
    busy = true;
    error = null;
    message = null;
    try {
      keyInfo = await generateKeyPair(config.activeEnvironmentId, alg);
      await refreshKey();
      message = t('backend.generated', { alg });
    } catch (cause) {
      error = cause instanceof Error ? cause.message : String(cause);
    } finally {
      busy = false;
    }
  }

  /** Bringing in a key made elsewhere, for a client already registered with it. */
  let importing = $state(false);
  let keyText = $state('');
  let replaceConfirmed = $state(false);

  async function readKeyFile(event: Event & { currentTarget: HTMLInputElement }) {
    const file = event.currentTarget.files?.[0];
    if (file) keyText = await file.text();
  }

  async function importKey() {
    error = null;
    message = null;
    const input = readKeyText(keyText);
    if ('error' in input) {
      error = input.error;
      return;
    }
    if (keyInfo && !replaceConfirmed) {
      error = t('backend.hasKey');
      return;
    }
    busy = true;
    try {
      const envId = config.activeEnvironmentId;
      const result = await importPrivateKey(input);
      if (!result.ok) {
        error = result.error;
        return;
      }
      keyInfo = await storeKeyPair(envId, result, 'imported');
      await refreshKey();
      message = t('backend.imported', { alg: result.alg, kid: result.kid });
      importing = false;
      replaceConfirmed = false;
    } finally {
      // The key text is not kept, whatever happened.
      keyText = '';
      busy = false;
    }
  }

  async function remove() {
    await deleteKeyPair(config.activeEnvironmentId);
    keyInfo = null;
    jwks = null;
    assertion = null;
    message = t('backend.deleted');
  }

  async function requestToken() {
    if (linkNamedServer && !allowLinkServer) return;
    // Captured before the first await: the token belongs to the environment
    // and settings it was requested under, even if the tab switches meanwhile.
    const envId = config.activeEnvironmentId;
    const requestClientId = clientId;
    const configSnapshot = snapshotConfig(config.current);
    // Also when what is held was discovered for another server: the signed
    // assertion goes to the server in effect now, never a stale one.
    if (!tokenEndpoint || diagnostics.discoveryStale) {
      await diagnostics.discover();
      if (config.activeEnvironmentId !== envId) {
        error = t('backend.environmentChanged');
        return;
      }
    }
    const endpoint = diagnostics.endpoints.token_endpoint?.value;
    if (!endpoint) {
      error = t('backend.noEndpoint');
      return;
    }

    busy = true;
    error = null;
    message = null;
    try {
      const result = await requestBackendToken({
        environmentId: envId,
        tokenEndpoint: endpoint,
        clientId: requestClientId,
        scope
      });

      if (result.assertion) assertion = result.assertion;
      if (result.exchange) exchangeLog.record(result.exchange, envId);

      if (result.buildError) {
        error = result.buildError;
        return;
      }
      if (result.error) {
        error = `${result.error.error}${result.error.error_description ? `: ${result.error.error_description}` : ''}`;
        return;
      }
      if (!result.tokens) {
        error = t('backend.incomplete');
        return;
      }

      const obtainedAt = Date.now();
      session.establish(envId, 'backend-services', {
        tokens: result.tokens,
        // Context-free by definition: there is no user and no launch.
        context: resolveLaunchContext(result.tokens),
        obtainedAt,
        expiresAt:
          typeof result.tokens.expires_in === 'number'
            ? obtainedAt + result.tokens.expires_in * 1000
            : null,
        requestedScopes: scope,
        intent: { flavor: 'backend-services' },
        configSnapshot,
        tokenEndpoint: endpoint,
        revocationEndpoint: diagnostics.endpoints.revocation_endpoint?.value,
        endSessionEndpoint: undefined
      });
      message = [t('backend.obtained'), ...(result.findings ?? [])].join(' ');
    } finally {
      busy = false;
    }
  }
</script>

<div class="space-y-6">
  {#if !canGenerateKeys()}
    <Alert severity="error" title={t('backend.noKeys')}>
      <p>
        <Message key="backend.noKeysNote" />
      </p>
    </Alert>
  {/if}

  {#if message}
    <Alert severity="info">{message}</Alert>
  {/if}
  {#if error}
    <Alert severity="error" title={t('backend.failed')}>
      <p>{error}</p>
    </Alert>
  {/if}

  <Card title={t('backend.key')} subtitle={t('backend.keyNote')}>
    {#if keyInfo}
      <dl class="space-y-1.5 text-xs">
        <div class="flex flex-wrap gap-2">
          <dt class="text-fg-muted w-28 shrink-0">{t('backend.algorithm')}</dt>
          <dd class="font-mono">{keyInfo.alg}</dd>
        </div>
        <div class="flex flex-wrap gap-2">
          <dt class="text-fg-muted w-28 shrink-0">{t('backend.keyId')}</dt>
          <dd class="font-mono break-all">{keyInfo.kid}</dd>
        </div>
        <div class="flex flex-wrap gap-2">
          <dt class="text-fg-muted w-28 shrink-0">{t('backend.created')}</dt>
          <dd>{formatAbsolute(new Date(keyInfo.createdAt))}</dd>
        </div>
        <div class="flex flex-wrap gap-2">
          <dt class="text-fg-muted w-28 shrink-0">{t('backend.source')}</dt>
          <dd>
            {keyInfo.source === 'generated'
              ? t('backend.sourceGenerated')
              : keyInfo.source === 'imported'
                ? t('backend.sourceImported')
                : t('backend.sourceDeployment')}
          </dd>
        </div>
        <div class="flex flex-wrap gap-2">
          <dt class="text-fg-muted w-28 shrink-0">{t('backend.privateKey')}</dt>
          <dd class={keyInfo.extractable ? 'text-warning' : 'text-success'}>
            {keyInfo.extractable ? t('backend.extractable') : t('backend.nonExtractable')}
          </dd>
        </div>
      </dl>

      <Alert severity="info" title={t('backend.noBackup')}>
        <ul class="list-disc space-y-0.5 pl-5">
          <li>
            {t('backend.noBackup1')}
          </li>
          <li>
            {t('backend.noBackup2')}
          </li>
          <li>
            {t('backend.noBackup3')}
          </li>
        </ul>
      </Alert>

      <button
        type="button"
        class="border-error text-error mt-3 rounded-md border px-2 py-1 text-xs"
        onclick={remove}
      >
        {t('backend.deleteKey')}
      </button>
    {:else}
      <p class="text-fg-muted text-sm">{t('backend.noKey')}</p>
      <div class="mt-3 flex flex-wrap items-center gap-2">
        <select
          bind:value={alg}
          class="border-border-control bg-bg rounded-md border py-1.5 pr-7 pl-2 font-mono text-sm"
          aria-label={t('backend.signingAlgorithm')}
        >
          <option value="RS384">RS384 (RSA 2048)</option>
          <option value="ES384">ES384 (EC P-384)</option>
        </select>
        <button
          type="button"
          class="bg-primary text-on-primary rounded-md px-3 py-1.5 text-sm font-medium disabled:opacity-40"
          disabled={busy || !canGenerateKeys()}
          onclick={generate}
        >
          {busy ? t('backend.generating') : t('backend.generate')}
        </button>
      </div>
      <p class="text-fg-muted mt-2 text-xs">
        {t('backend.algorithms')}
      </p>
    {/if}

    <div class="border-border mt-4 border-t pt-3">
      <button
        type="button"
        class="text-primary text-xs hover:underline"
        aria-expanded={importing}
        onclick={() => (importing = !importing)}
      >
        {t('backend.import')}
      </button>
      {#if importing}
        <div class="mt-2 space-y-2">
          <ul class="text-fg-muted list-disc space-y-0.5 pl-5 text-xs">
            <li>
              <Message key="backend.importFormats" />
            </li>
            <li>{t('backend.importAlgorithms')}</li>
            <li>{t('backend.importStored')}</li>
          </ul>
          <input
            type="file"
            aria-label={t('backend.chooseKeyFile')}
            onchange={readKeyFile}
            class="text-fg-muted file:border-border-control file:bg-bg file:text-fg hover:file:bg-surface-2 block cursor-pointer text-xs file:mr-2 file:cursor-pointer file:rounded-md file:border file:px-2.5 file:py-1 file:font-medium"
          />
          <textarea
            bind:value={keyText}
            rows="4"
            spellcheck="false"
            autocomplete="off"
            aria-label={t('backend.privateKey')}
            placeholder="-----BEGIN PRIVATE KEY----- … -----END PRIVATE KEY-----"
            class="border-border-control bg-bg w-full rounded-md border px-2 py-1.5 font-mono text-xs"
          ></textarea>
          {#if keyInfo}
            <label class="text-warning flex cursor-pointer items-start gap-2 text-xs">
              <input
                type="checkbox"
                bind:checked={replaceConfirmed}
                class="accent-primary mt-0.5 h-3.5 w-3.5"
              />
              {t('backend.replace', { kid: keyInfo.kid })}
            </label>
          {/if}
          <button
            type="button"
            class="bg-primary text-on-primary rounded-md px-3 py-1.5 text-sm font-medium disabled:opacity-40"
            disabled={busy || keyText.trim() === '' || (keyInfo !== null && !replaceConfirmed)}
            onclick={importKey}
          >
            {t('backend.importKey')}
          </button>
        </div>
      {/if}
    </div>
  </Card>

  {#if jwks}
    <Card title={t('backend.jwks')} subtitle={t('backend.jwksNote')}>
      {#snippet actions()}
        <CopyButton value={jwks ?? ''} />
      {/snippet}
      <pre
        class="bg-bg border-border max-h-64 overflow-auto rounded border p-2 font-mono text-[11px]">{jwks}</pre>
      <p class="text-fg-muted mt-2 text-xs">
        <Message key="backend.jwksHelp" params={{ origin: config.origin ?? '' }} />
      </p>
    </Card>
  {/if}

  <Card title={t('backend.request')} subtitle={t('backend.requestNote')}>
    <div class="space-y-3">
      <div>
        <label for="backend-scope" class="text-sm font-medium">{t('backend.scopes')}</label>
        <input
          id="backend-scope"
          type="text"
          bind:value={scope}
          spellcheck="false"
          class="border-border-control bg-bg mt-1 w-full rounded-md border px-2 py-1.5 font-mono text-xs"
        />
        <p class="text-fg-muted mt-1 text-xs">
          <Message key="backend.scopesHelp" />
        </p>
      </div>

      <dl class="space-y-1 text-xs">
        <div class="flex flex-wrap gap-2">
          <dt class="text-fg-muted w-28 shrink-0">{t('backend.tokenEndpoint')}</dt>
          <dd class="font-mono break-all">{tokenEndpoint ?? t('backend.notDiscovered')}</dd>
        </div>
        <div class="flex flex-wrap gap-2">
          <dt class="text-fg-muted w-28 shrink-0">{t('session.summaryClientId')}</dt>
          <dd class="font-mono">
            {clientId || t('backend.notSet')}
            {#if config.current.backendClientId}
              <span class="text-fg-muted font-sans">{t('backend.ownClient')}</span>
            {/if}
          </dd>
        </div>
      </dl>

      {#if linkNamedServer}
        <label class="text-warning flex cursor-pointer items-start gap-2 text-xs">
          <input
            type="checkbox"
            bind:checked={allowLinkServer}
            class="accent-primary mt-0.5 h-3.5 w-3.5"
          />
          <span>
            <Message key="backend.linkServer" params={{ server: linkNamedServer }} />
          </span>
        </label>
      {/if}
      <button
        type="button"
        class="bg-primary text-on-primary rounded-md px-3 py-1.5 text-sm font-medium disabled:opacity-40"
        disabled={busy || !keyInfo || !clientId || Boolean(linkNamedServer && !allowLinkServer)}
        onclick={requestToken}
      >
        {busy ? t('backend.requesting') : t('backend.requestToken')}
      </button>
    </div>

    {#if assertion}
      <details class="border-border mt-4 rounded-md border" open>
        <summary class="flex items-center gap-2 px-3 py-1.5 text-xs font-medium">
          {t('backend.assertion')}
          <span class="ml-auto">
            <CopyButton value={assertion.jwt} label={t('backend.copyJwt')} />
          </span>
        </summary>
        <div class="space-y-2 px-3 pb-3">
          <div>
            <p class="text-fg-muted text-xs">{t('tokens.header')}</p>
            <pre
              class="bg-bg border-border mt-1 overflow-auto rounded border p-2 font-mono text-[11px]">{JSON.stringify(
                assertion.header,
                null,
                2
              )}</pre>
          </div>
          <div>
            <p class="text-fg-muted text-xs">{t('tokens.claims')}</p>
            <pre
              class="bg-bg border-border mt-1 overflow-auto rounded border p-2 font-mono text-[11px]">{JSON.stringify(
                assertion.claims,
                null,
                2
              )}</pre>
            <p class="text-fg-muted mt-1 text-xs">
              <Message key="backend.audNote" />
            </p>
          </div>
        </div>
      </details>
    {/if}
  </Card>
</div>
