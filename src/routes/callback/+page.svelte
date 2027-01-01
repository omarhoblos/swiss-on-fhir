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
  import { goto } from '$app/navigation';
  import { completeCallback, type CallbackOutcome } from '#lib/auth/flow.ts';
  import type { PlainMessageKey } from '#lib/i18n/types.ts';
  import Alert from '#lib/components/ui/Alert.svelte';
  import Card from '#lib/components/ui/Card.svelte';
  import UrlLink from '#lib/components/UrlLink.svelte';

  let outcome = $state<CallbackOutcome | null>(null);
  let working = $state(true);
  /**
   * Something the callback did not expect threw. Shown, never swallowed: a
   * swallowed error left this page saying the URL "carried no authorization
   * response" after a code had in fact been exchanged.
   */
  let failure = $state<string | null>(null);

  onMount(() => {
    // Capture the parameters and strip them from the URL SYNCHRONOUSLY,
    // before the first await. An authorization code is single-use, so if the
    // user reloads this page with the code still in the URL, the second
    // exchange fails with invalid_grant -- which reads as a server fault and
    // almost nobody diagnoses correctly.
    const url = new URL(location.href);
    const hadParams = url.search.length > 1 || url.hash.length > 1;
    if (hadParams) {
      history.replaceState({}, '', `${location.pathname}`);
    }

    void (async () => {
      try {
        outcome = await completeCallback(url);
        if (outcome.kind === 'success') {
          // Land on the token inspector, which is the point of getting here.
          setTimeout(() => void goto('/', { replace: true }), 600);
        }
      } catch (cause) {
        failure = cause instanceof Error ? cause.message : String(cause);
      } finally {
        working = false;
      }
    })();
  });

  const OAUTH_EXPLANATIONS: Record<string, PlainMessageKey> = {
    access_denied: 'callback.accessDenied',
    invalid_scope: 'callback.invalidScope',
    invalid_request: 'callback.invalidRequest',
    invalid_client: 'callback.invalidClient',
    unauthorized_client: 'callback.unauthorizedClient',
    unsupported_response_type: 'callback.unsupportedResponseType',
    server_error: 'callback.serverError'
  };
  // Own properties only: `?error=constructor` would otherwise print a function.
  const explain = (code: string) => {
    const key = Object.hasOwn(OAUTH_EXPLANATIONS, code) ? OAUTH_EXPLANATIONS[code] : undefined;
    return key && t(key);
  };
</script>

<div class="mx-auto max-w-2xl space-y-4">
  {#if working}
    <h1 class="text-2xl font-semibold">{t('callback.working')}</h1>
    <p class="text-fg-muted text-sm">{t('callback.exchanging')}</p>
  {:else if outcome?.kind === 'success'}
    <h1 class="text-2xl font-semibold">{t('callback.signedIn')}</h1>
    {#each outcome.warnings as warning, i (i)}
      <Alert severity="warning">{warning}</Alert>
    {/each}
    <p class="text-fg-muted text-sm">{t('callback.leaving')}</p>
    <a href="/" class="text-primary text-sm hover:underline">{t('callback.goNow')}</a>
  {:else if outcome?.kind === 'oauth-error'}
    <h1 class="text-2xl font-semibold">{t('callback.refused')}</h1>
    <Alert severity="error" title={outcome.error.error}>
      {#if outcome.error.error_description}
        <p>{outcome.error.error_description}</p>
      {/if}
      {#if explain(outcome.error.error)}
        <p class="mt-2">{explain(outcome.error.error)}</p>
      {/if}
      {#if outcome.error.error_uri}
        <!-- UrlLink links only http(s); anything else is shown as text. -->
        <p class="mt-2">
          {t('callback.moreDetail')}
          <UrlLink value={outcome.error.error_uri} class="underline" />
        </p>
      {/if}
    </Alert>
    {#if !outcome.matched}
      <Alert severity="warning" title={t('callback.notOurs')}>
        <p>
          <Message key="callback.notOursNote" />
        </p>
      </Alert>
    {/if}
    {#if outcome.deliveredIn === 'fragment'}
      <Alert severity="info" title={t('callback.fragment')}>
        <p>
          {t('callback.fragmentNote')}
        </p>
      </Alert>
    {/if}
    <a href="/launch" class="text-primary text-sm hover:underline">{t('callback.back')}</a>
  {:else if outcome?.kind === 'token-error'}
    <h1 class="text-2xl font-semibold">{t('callback.exchangeFailed')}</h1>
    <Alert severity="error" title={outcome.error.error}>
      {#if outcome.error.error_description}
        <p>{outcome.error.error_description}</p>
      {/if}
    </Alert>
    <Card title={t('callback.whatToCheck')}>
      <ul class="text-fg-muted list-inside list-disc space-y-1 text-sm">
        <li>
          <Message key="callback.checkGrant" />
        </li>
        <li>
          <Message key="callback.checkClient" />
        </li>
        <li>
          {t('callback.checkNetwork')}
        </li>
      </ul>
    </Card>
    <div class="flex gap-4">
      <a href="/diagnostics" class="text-primary text-sm hover:underline">
        {t('callback.runDiagnostics')}
      </a>
      <a href="/launch" class="text-primary text-sm hover:underline">{t('callback.back')}</a>
    </div>
  {:else if outcome?.kind === 'validation-error'}
    <h1 class="text-2xl font-semibold">{t('callback.notProcessed')}</h1>
    <Alert severity="error" title={outcome.code.replace(/-/g, ' ')}>
      <p>{outcome.message}</p>
    </Alert>
    <a href="/launch" class="text-primary text-sm hover:underline">{t('callback.newLaunch')}</a>
  {:else if failure}
    <h1 class="text-2xl font-semibold">{t('callback.unexpected')}</h1>
    <Alert severity="error" title={t('callback.unexpectedTitle')}>
      <p class="font-mono text-xs break-all">{failure}</p>
      <p class="mt-2">
        {t('callback.unexpectedNote')}
      </p>
    </Alert>
    <a href="/launch" class="text-primary text-sm hover:underline">{t('callback.newLaunch')}</a>
  {:else}
    <h1 class="text-2xl font-semibold">{t('callback.nothing')}</h1>
    <p class="text-fg-muted text-sm">
      {t('callback.nothingNote')}
    </p>
    <a href="/launch" class="text-primary text-sm hover:underline">{t('callback.goToLaunch')}</a>
  {/if}
</div>
