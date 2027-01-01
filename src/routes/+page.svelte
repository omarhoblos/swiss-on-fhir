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
  import { untrack } from 'svelte';
  import { config } from '#lib/config/config.svelte.ts';
  import { session } from '#lib/auth/session.svelte.ts';
  import SessionSlots from '#lib/components/SessionSlots.svelte';
  import { parseFhirUser } from '#lib/smart/context.ts';
  import type { ContextValue } from '#lib/smart/types.ts';
  import type { PlainMessageKey } from '#lib/i18n/types.ts';
  import Alert from '#lib/components/ui/Alert.svelte';
  import Card from '#lib/components/ui/Card.svelte';
  import Spinner from '#lib/components/ui/Spinner.svelte';
  import Markdown from '#lib/components/Markdown.svelte';
  import SourceBadge from '#lib/components/ui/SourceBadge.svelte';
  import TokenPanel from '#lib/components/TokenPanel.svelte';
  import ClaimGlossary from '#lib/components/ClaimGlossary.svelte';
  import type { ClaimKind } from '#lib/oidc/claims.ts';
  import ExpiryCountdown from '#lib/components/ExpiryCountdown.svelte';
  import ScopeDiff from '#lib/components/ScopeDiff.svelte';

  let message = $state<string | null>(null);
  // A request the server did not accept is a warning, not news.
  let messageOk = $state(true);
  let refreshScope = $state('');
  let showRefreshScope = $state(false);

  let glossaryOpen = $state(false);
  let glossaryEntry = $state<{ name: string; kind: ClaimKind } | null>(null);

  function explainClaim(name: string | null, kind: ClaimKind = 'claim') {
    glossaryEntry = name === null ? null : { name, kind };
    glossaryOpen = true;
  }

  const summary = [
    { key: 'fhirBaseUrl', label: 'session.summaryFhirBase' },
    { key: 'authIssuer', label: 'session.summaryIssuer' },
    { key: 'clientId', label: 'session.summaryClientId' }
  ] as const;

  const fhirUser = $derived(
    session.context?.fhirUser.value
      ? parseFhirUser(session.context.fhirUser.value, config.current.fhirBaseUrl)
      : null
  );

  const logout = $derived(session.endSessionUrl());

  /**
   * Against a local server a refresh or revoke can finish in a few
   * milliseconds, which makes the spinner a flicker nobody can read. Hold it
   * for a minimum time instead. Only the spinner is held: the buttons follow
   * `session.busy` directly, so nothing is blocked for longer than the request.
   */
  const MIN_SPINNER_MS = 600;
  let spinnerVisible = $state(false);
  let spinnerShownAt = 0;

  $effect(() => {
    if (session.busy) {
      untrack(() => {
        if (!spinnerVisible) {
          spinnerVisible = true;
          spinnerShownAt = Date.now();
        }
      });
      return;
    }
    if (!untrack(() => spinnerVisible)) return;
    const remaining = MIN_SPINNER_MS - (Date.now() - spinnerShownAt);
    // Cleared if another request starts first, or the page is left.
    const timer = setTimeout(() => (spinnerVisible = false), Math.max(0, remaining));
    return () => clearTimeout(timer);
  });

  async function doRefresh(force = false) {
    const result = await session.refresh({
      ...(showRefreshScope && refreshScope.trim() ? { scope: refreshScope.trim() } : {}),
      force
    });
    message = result.message;
    messageOk = result.ok;
  }

  async function doRevoke() {
    const result = await session.revoke();
    message = result.message;
    messageOk = result.ok;
  }

  const idTokenNote = $derived.by(() => {
    if (!session.tokens?.id_token) return t('idToken.none');
    const check = session.current?.idTokenCheck;
    if (!check) return t('idToken.unchecked');
    const atRefresh = check.at === 'refresh';
    if (!check.verified) {
      return t(atRefresh ? 'idToken.failedAtRefresh' : 'idToken.failedAtSignIn', {
        findings: check.findings.join(' ')
      });
    }
    const held = t(atRefresh ? 'idToken.verifiedAtRefresh' : 'idToken.verifiedAtSignIn');
    if (!check.skippedKeySets?.length) return held;
    const keys = t('idToken.otherKeySet', {
      keySet: check.keySet ?? '',
      skipped: check.skippedKeySets.join(', ')
    });
    return `${held} ${keys}`;
  });

  function contextLine(label: string, value: ContextValue) {
    return { label, value };
  }

  const contextRows = $derived(
    session.context
      ? [
          contextLine('patient', session.context.patient),
          contextLine('encounter', session.context.encounter),
          contextLine('fhirUser', session.context.fhirUser)
        ]
      : []
  );

  const SOURCE_NOTES = {
    'token-response': 'context.fromTokenResponse',
    'id-token': 'context.fromIdToken',
    'access-token': 'context.fromAccessToken',
    none: 'context.notProvided'
  } as const satisfies Record<ContextValue['source'], PlainMessageKey>;
</script>

<div class="space-y-6">
  <header>
    <div class="flex items-center gap-3">
      <h1 class="text-2xl font-semibold">{t('session.title')}</h1>
      <!-- Set only by Refresh now and Revoke. -->
      {#if spinnerVisible}<Spinner label={t('session.updating')} />{/if}
    </div>
    <p class="text-fg-muted mt-1 text-sm">
      {t('session.intro')}
    </p>
    <div class="mt-3"><SessionSlots /></div>
  </header>

  {#if config.loadError}
    <Alert severity="error" title={t('session.configNotLoaded')}>
      <p>{config.loadError}</p>
      <p class="mt-2">
        <Message key="session.onDefaults" links={{ config: '/config' }} />
      </p>
    </Alert>
  {/if}

  {#if message}
    <Alert severity={messageOk ? 'info' : 'warning'}><Markdown text={message} inline /></Alert>
  {/if}

  {#if session.current?.tokenFindings?.length}
    <Alert severity="warning" title={t('session.nonConforming')}>
      <ul class="list-inside list-disc space-y-0.5">
        {#each session.current.tokenFindings as finding, i (i)}
          <li>{finding}</li>
        {/each}
      </ul>
    </Alert>
  {/if}

  {#if session.refreshTokenSpent}
    <Alert severity="warning" title={t('session.spentTitle')}>
      <p>
        {t('session.spentBody')}
      </p>
      <div class="mt-2 flex flex-wrap gap-2">
        <button
          type="button"
          class="border-border-control rounded border px-2 py-1 text-xs"
          onclick={() => {
            session.reload();
            message = session.refreshTokenSpent
              ? t('session.noNewerTokens')
              : t('session.reloaded');
            messageOk = !session.refreshTokenSpent;
          }}
        >
          {t('session.reloadTokens')}
        </button>
        <button
          type="button"
          class="border-border-control rounded border px-2 py-1 text-xs"
          disabled={session.busy}
          onclick={() => doRefresh(true)}
        >
          {t('session.sendAnyway')}
        </button>
      </div>
    </Alert>
  {/if}

  {#if session.lastError}
    <Alert severity="error" title={session.lastError.error}>
      <p>{session.lastError.error_description ?? t('session.noErrorDescription')}</p>
    </Alert>
  {/if}

  {#if session.staleConfig}
    <Alert severity="warning" title={t('session.staleTitle')}>
      <p>
        {#if session.staleFields.length > 0}
          {t('session.staleFields', { fields: session.staleFields.join(', ') })}
        {:else}
          {t('session.staleConfig')}
        {/if}
      </p>
      <p class="mt-2">{t('session.staleNote')}</p>
      {#if session.secretWithheld}
        <p class="mt-2">
          {t('session.secretWithheld')}
        </p>
      {/if}
    </Alert>
  {/if}

  {#if !session.isAuthenticated}
    <Card title={t('session.none')}>
      <p class="text-fg-muted text-sm">{t('session.noToken')}</p>
      {#if session.heldSlots.length > 0}
        <p class="text-fg-muted mt-1 text-sm">
          {t('session.otherSlotHolds')}
        </p>
      {/if}
      <div class="mt-3 flex flex-wrap gap-3">
        <a
          href="/launch"
          class="bg-primary text-on-primary rounded-md px-3 py-1.5 text-sm font-medium"
        >
          {t('session.startLaunch')}
        </a>
        <a
          href="/diagnostics"
          class="border-border-control text-fg-muted hover:text-fg rounded-md border px-3 py-1.5 text-sm"
        >
          {t('session.checkConfig')}
        </a>
      </div>
    </Card>
  {:else}
    <Card title={t('session.lifetime')}>
      {#snippet actions()}
        <div class="flex flex-wrap gap-2">
          <button
            type="button"
            class="bg-primary text-on-primary rounded px-2 py-1 text-xs font-medium disabled:opacity-40"
            disabled={session.busy}
            onclick={() => doRefresh()}
          >
            {session.busy ? t('session.working') : t('session.refreshNow')}
          </button>
          <button
            type="button"
            class="border-border-control text-fg-muted hover:text-fg rounded border px-2 py-1 text-xs"
            disabled={session.busy}
            onclick={doRevoke}
          >
            {t('session.revoke')}
          </button>
          <button
            type="button"
            class="border-border-control text-fg-muted hover:text-fg rounded border px-2 py-1 text-xs"
            onclick={() => {
              session.clear();
              message = t('session.discarded');
            }}
          >
            {t('session.discard')}
          </button>
        </div>
      {/snippet}

      <ExpiryCountdown />

      <label class="text-fg-muted mt-3 flex cursor-pointer items-center gap-2 text-xs">
        <input type="checkbox" bind:checked={showRefreshScope} class="accent-primary h-3.5 w-3.5" />
        {t('session.narrowScope')}
      </label>
      {#if showRefreshScope}
        <input
          type="text"
          bind:value={refreshScope}
          placeholder={session.current?.requestedScopes ?? ''}
          class="border-border-control bg-bg mt-1.5 w-full rounded-md border px-2 py-1.5 font-mono text-xs"
        />
        <p class="text-fg-muted mt-1 text-xs">
          {t('session.narrowScopeHelp')}
        </p>
      {/if}

      {#if !session.current?.tokens.refresh_token}
        <p class="text-fg-muted mt-2 text-xs">
          <Message key="session.noRefreshToken" />
        </p>
      {/if}

      {#if !logout.url}
        <p class="text-fg-muted mt-2 text-xs"><Markdown text={logout.reason ?? ''} inline /></p>
      {:else}
        <p class="mt-2 text-xs">
          <a href={logout.url} class="text-primary hover:underline">
            {t('session.logOut')}
          </a>
        </p>
      {/if}
    </Card>

    <Card title={t('context.title')} subtitle={t('context.subtitle')}>
      {#if contextRows.every((r) => !r.value.value)}
        <p class="text-fg-muted text-sm">
          <Message key="context.none" />
        </p>
      {:else}
        <dl class="space-y-2">
          {#each contextRows as row (row.label)}
            {#if row.value.value}
              <div class="flex flex-wrap items-baseline gap-2">
                <dt class="text-fg-muted w-24 shrink-0 font-mono text-xs">{row.label}</dt>
                <dd class="font-mono text-sm">{row.value.value}</dd>
                <span class="text-fg-muted text-[10px] italic">
                  {t(SOURCE_NOTES[row.value.source])}
                </span>
              </div>
              {#if row.value.conflict}
                <p class="text-warning pl-26 text-xs">
                  <Message
                    key="context.conflict"
                    params={{
                      value: row.value.conflict.value,
                      source: t(SOURCE_NOTES[row.value.conflict.source])
                    }}
                  />
                </p>
              {/if}
            {/if}
          {/each}
        </dl>

        {#if fhirUser}
          <div class="border-border mt-3 border-t pt-3 text-xs">
            <p class="font-medium">{t('context.fhirUser')}</p>
            <p class="text-fg-muted mt-0.5 font-mono">
              {fhirUser.resourceType}/{fhirUser.id}
            </p>
            {#if fhirUser.unexpectedType}
              <p class="text-warning mt-1">
                <Message key="context.fhirUserType" params={{ type: fhirUser.unexpectedType }} />
              </p>
            {/if}
            {#if fhirUser.crossOrigin}
              <p class="text-warning mt-1">
                {t('context.fhirUserOrigin')}
              </p>
            {/if}
          </div>
        {/if}

        {#if session.context?.needPatientBanner !== undefined}
          <p class="text-fg-muted mt-2 text-xs">
            need_patient_banner: <span class="font-mono">
              {String(session.context.needPatientBanner)}
            </span>
          </p>
        {/if}
      {/if}

      {#if session.context && Object.keys(session.context.extras).length > 0}
        <div class="border-border mt-3 border-t pt-3">
          <p class="text-xs font-medium">{t('context.extras')}</p>
          <dl class="mt-1 space-y-0.5">
            {#each Object.entries(session.context.extras) as [key, value] (key)}
              <div class="flex gap-2 font-mono text-[11px]">
                <dt class="text-json-key w-32 shrink-0">{key}</dt>
                <dd class="break-all">{JSON.stringify(value)}</dd>
              </div>
            {/each}
          </dl>
        </div>
      {/if}
    </Card>

    {#if session.scopeDiff && session.grantedScopes}
      <Card title={t('scopes.title')} subtitle={t('scopes.subtitle')}>
        <ScopeDiff diff={session.scopeDiff} source={session.grantedScopes.source} />
      </Card>
    {/if}

    <Card title={t('tokens.title')}>
      {#snippet actions()}
        <button
          type="button"
          class="text-primary text-xs hover:underline"
          onclick={() => explainClaim(null)}
        >
          {t('glossary.title')}
        </button>
      {/snippet}
      <div class="-mx-4 -my-3">
        <TokenPanel
          title={t('tokens.access')}
          token={session.tokens?.access_token}
          header={session.accessTokenJwt?.header}
          claims={session.accessTokenJwt?.claims}
          onclaim={explainClaim}
          note={session.accessTokenJwt ? t('tokens.accessJwt') : t('tokens.accessOpaque')}
        />
        <TokenPanel
          title={t('tokens.id')}
          token={session.tokens?.id_token}
          header={session.idTokenJwt?.header}
          claims={session.idTokenJwt?.claims}
          onclaim={explainClaim}
          note={idTokenNote}
        />
        <TokenPanel
          title={t('tokens.refresh')}
          token={session.tokens?.refresh_token}
          sensitive
          note={t('tokens.refreshNote')}
        />
      </div>
    </Card>

    <ClaimGlossary bind:open={glossaryOpen} bind:entry={glossaryEntry} />
  {/if}

  <Card title={t('session.effectiveConfig')} subtitle={t('session.effectiveConfigNote')}>
    {#snippet actions()}
      <a href="/config" class="text-primary text-xs hover:underline">{t('session.edit')}</a>
    {/snippet}

    <dl class="space-y-1.5">
      {#each summary as row (row.key)}
        <div class="flex flex-wrap items-baseline gap-2">
          <dt class="text-fg-muted w-44 shrink-0 text-xs">{t(row.label)}</dt>
          <dd class="font-mono text-sm break-all">{config.current[row.key] || '—'}</dd>
          <SourceBadge source={config.sourceOf(row.key)} />
        </div>
      {/each}
      <div class="flex flex-wrap items-baseline gap-2">
        <dt class="text-fg-muted w-44 shrink-0 text-xs">{t('common.redirectUri')}</dt>
        <dd class="font-mono text-sm break-all">{config.redirectUri}</dd>
        <span class="text-fg-muted text-[10px] italic">{t('session.derived')}</span>
      </div>
      <div class="flex flex-wrap items-baseline gap-2">
        <dt class="text-fg-muted w-44 shrink-0 text-xs">{t('session.scopes')}</dt>
        <dd class="font-mono text-xs break-all">{config.current.scopes}</dd>
        <SourceBadge source={config.sourceOf('scopes')} />
      </div>
    </dl>

    {#if config.overriddenKeys.length > 0}
      <p class="text-warning mt-3 text-xs">
        {t('session.overridden', { count: config.overriddenKeys.length })}
      </p>
    {/if}
  </Card>
</div>
