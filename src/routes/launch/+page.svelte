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
  import { onDestroy, onMount, untrack } from 'svelte';
  import { page } from '$app/state';
  import { httpUrl, originOf } from '#lib/url.ts';
  import { config } from '#lib/config/config.svelte.ts';
  import { diagnostics } from '#lib/diagnostics/diagnostics.svelte.ts';
  import { adjustScopesForFlavor, beginAuthorization } from '#lib/auth/flow.ts';
  import { session } from '#lib/auth/session.svelte.ts';
  import { cancelFlow, getFlowState } from '#lib/auth/transaction.ts';
  import { canUseS256 } from '#lib/oidc/pkce.ts';
  import { coerceUrl } from '#lib/config/coerce.ts';
  import { switchEnvironment } from '#lib/environments/switch.ts';
  import type { PlainMessageKey } from '#lib/i18n/types.ts';
  import type { LaunchType } from '#lib/environments/types.ts';
  import Alert from '#lib/components/ui/Alert.svelte';
  import Card from '#lib/components/ui/Card.svelte';
  import BackendServices from '#lib/components/BackendServices.svelte';
  import CopyButton from '#lib/components/ui/CopyButton.svelte';
  import Markdown from '#lib/components/Markdown.svelte';

  type Mode = 'standalone' | 'ehr' | 'backend';

  const toMode = (launchType: LaunchType): Mode =>
    launchType === 'backend-services' ? 'backend' : launchType;
  const toLaunchType = (m: Mode): LaunchType => (m === 'backend' ? 'backend-services' : m);
  const MODE_LABELS = {
    standalone: 'launchMode.standalone',
    ehr: 'launchMode.ehr',
    backend: 'launchMode.backend'
  } as const satisfies Record<Mode, PlainMessageKey>;
  const MODES = [
    { value: 'standalone', help: 'launch.standaloneHelp' },
    { value: 'ehr', help: 'launch.ehrHelp' },
    {
      value: 'backend',
      help: 'launch.backendHelp'
    }
  ] as const satisfies { value: Mode; help: PlainMessageKey }[];

  /** Every launch type is offered; the environment says which one the page opens with. */
  let mode = $state<Mode>(toMode(config.current.defaultLaunchType));
  const isDefaultMode = $derived(toLaunchType(mode) === config.current.defaultLaunchType);
  let starting = $state(false);
  let error = $state<string | null>(null);
  let preview = $state<string | null>(null);
  let verbatimScopes = $state(false);
  let flowState = $state(getFlowState());

  /** EHR launch parameters, read from the URL at mount. */
  const rawIss = $derived(page.url.searchParams.get('iss'));
  // Only an http(s) iss is ever used: it becomes the FHIR base, the aud, and
  // the host every discovery document is fetched from.
  const iss = $derived(httpUrl(rawIss));
  const issRejected = $derived(rawIss !== null && iss === null);
  const launchToken = $derived(page.url.searchParams.get('launch'));
  const isEhrLaunch = $derived(rawIss !== null || launchToken !== null);

  /**
   * A launch against an `iss` sends the configured client secret, if any, to
   * whatever token endpoint that server advertises. Worth saying out loud
   * when the iss came from a link rather than from configuration.
   */
  const secretWillTravel = $derived(
    iss !== null &&
      config.current.clientSecret !== '' &&
      (config.current.clientAuthMethod === 'basic' || config.current.clientAuthMethod === 'body')
  );

  // For the launch that is selected, not only for an EHR one: a standalone
  // launch drops `launch` just as an EHR launch drops `launch/patient`.
  const scopeAdjustment = $derived(
    adjustScopesForFlavor(config.current.scopes, mode === 'ehr' ? 'ehr' : 'standalone')
  );
  const scopesToSend = $derived(verbatimScopes ? config.current.scopes : scopeAdjustment.scopes);

  /**
   * Where an EHR sends the user to start Swiss. An EHR launch begins in the
   * EHR, which has to be told this address in advance; it then opens it with
   * `iss` and `launch` added. Derived from the origin this page is served
   * from, like the redirect URI, so it is right wherever Swiss is deployed.
   */
  const launchUrl = $derived(config.origin ? `${config.origin}/launch` : '');

  /**
   * The FHIR base the current session's token was issued for, when this
   * launch names a different server. Said out loud because the link, not the
   * user, chose that server.
   */
  const sessionBase = $derived(session.current?.configSnapshot.fhirBaseUrl ?? '');
  const launchIsForAnotherServer = $derived(
    iss !== null && sessionBase !== '' && originOf(sessionBase) !== originOf(iss)
  );

  /**
   * The override belongs to this URL and ends with it. It used to outlive
   * the page: a link to /launch?iss=... left every later screen pointed at
   * the server the link named, including the FHIR console, which then sent
   * the existing session's bearer token there, and left that server's
   * endpoints in place for the next launch. A launch that is actually started
   * leaves by navigation, with the override already snapshotted into its
   * transaction, so nothing is lost by clearing it here.
   */
  let overrideApplied = false;

  function followIss(next: string | null) {
    if (overrideApplied) {
      config.clearLaunchOverride();
      diagnostics.resetDiscovery();
      overrideApplied = false;
      // Without an `iss` there is no EHR launch left to run.
      if (!next) mode = toMode(config.current.defaultLaunchType);
    }
    if (!next) return;

    mode = 'ehr';
    // `iss` wins over configured values, but as an EPHEMERAL layer -- one
    // EHR launch must not quietly rewrite the user's saved configuration.
    // Compared against the effective value, in-app overrides included, so
    // the banner reflects what actually changed.
    const effective = config.current.fhirBaseUrl;
    overrideApplied = true;
    config.applyLaunchOverride({
      fhirBaseUrl: next,
      overriddenFhirBaseUrl: effective !== next ? effective : undefined
    });
    void diagnostics.discover();
  }

  /**
   * Discovers on arrival, so the request summary is filled in and a server
   * that cannot be reached is reported before "Start launch" is clicked
   * rather than after.
   *
   * Opening this page is the user's action, which keeps the rule that every
   * request is traceable to one. It is not a refetch on every visit: nothing
   * is fetched while what is held was discovered for the base and issuer now
   * configured. With an `iss`, followIss has already started it.
   */
  function discoverOnArrival() {
    if (diagnostics.discovered || diagnostics.discovering) return;
    if (!config.current.fhirBaseUrl && !config.current.authIssuer) return;
    void diagnostics.discover();
  }

  /**
   * Another environment whose FHIR base is the one this EHR launch names,
   * compared the way configured URLs are normalised. Offered rather than
   * switched to: the link chose the server, the user chooses the client.
   */
  const matchingEnvironment = $derived.by(() => {
    if (!iss || !config.launchInfo?.overriddenFhirBaseUrl) return null;
    const normalise = (value: string | undefined) => {
      const parsed = coerceUrl(value ?? '');
      return parsed.ok ? parsed.value : null;
    };
    const target = normalise(iss);
    return (
      config.environments.find(
        (env) =>
          env.id !== config.activeEnvironmentId &&
          normalise(config.effectiveFor(env.id)?.fhirBaseUrl) === target
      ) ?? null
    );
  });

  // An effect rather than onMount: the nav link to /launch reuses this
  // component, so the URL can lose its `iss` without the page being
  // destroyed. `iss` and the environment are tracked; the rest reads and
  // writes config. After a switch the launch layer is applied again over the
  // new environment, so what it says it overrides is that environment's base.
  let shownEnvironment = config.activeEnvironmentId;
  $effect(() => {
    const next = iss;
    const environmentId = config.activeEnvironmentId;
    untrack(() => {
      if (environmentId !== shownEnvironment) {
        shownEnvironment = environmentId;
        if (!next) mode = toMode(config.current.defaultLaunchType);
      }
      followIss(next);
      if (!next) discoverOnArrival();
    });
  });

  onDestroy(() => followIss(null));

  onMount(() => {
    flowState = getFlowState();
    if (rawIss !== null || launchToken) mode = 'ehr';
  });

  async function start(previewOnly = false) {
    starting = true;
    error = null;
    preview = null;
    try {
      const result = await beginAuthorization({
        intent:
          mode === 'ehr'
            ? { flavor: 'ehr', launch: launchToken ?? undefined, iss: iss ?? undefined }
            : { flavor: 'standalone' },
        verbatimScopes,
        previewOnly
      });
      // Nothing discovered is already explained by the warning above the
      // buttons, which reads the same endpoints this launch just did. Saying
      // it again in a second alert only stacked two boxes with one message.
      if (!result.ok && result.reason !== 'no-authorization-endpoint') {
        error = result.error ?? t('launch.failed');
      } else if (previewOnly) preview = result.authorizeUrl ?? null;
    } finally {
      starting = false;
    }
  }
</script>

<div class="space-y-6">
  <header>
    <h1 class="text-2xl font-semibold">{t('launch.title')}</h1>
    <p class="text-fg-muted mt-1 text-sm">
      {t('launch.intro')}
    </p>
  </header>

  {#if !canUseS256()}
    <Alert severity="error" title={t('launch.noPkce')}>
      <p>
        <Message key="launch.noPkceWhy" params={{ origin: config.origin ?? '' }} />
      </p>
      <p class="mt-2">
        <Message key="launch.noPkceFix" />
      </p>
    </Alert>
  {/if}

  {#if flowState !== 'idle'}
    <Alert severity="warning" title={t('launch.inProgress')}>
      <p>{t('launch.inProgressNote')}</p>
      <button
        type="button"
        class="border-warning text-warning mt-2 rounded border px-2 py-1 text-xs"
        onclick={() => {
          cancelFlow();
          flowState = 'idle';
        }}
      >
        {t('launch.cancelPending')}
      </button>
    </Alert>
  {/if}

  {#if session.isAuthenticated}
    <Alert severity="info" title={t('launch.hasSession')}>
      <p>
        <Message key="launch.hasSessionNote" links={{ session: '/' }} />
      </p>
    </Alert>
  {/if}

  {#if matchingEnvironment}
    <Alert severity="info" title={t('launch.otherEnvironment')}>
      <p>
        <Message
          key="launch.otherEnvironmentNote"
          params={{ iss: iss ?? '', name: matchingEnvironment.name }}
        />
      </p>
      <button
        type="button"
        class="border-info text-info mt-2 rounded border px-2 py-1 text-xs"
        onclick={() => matchingEnvironment && switchEnvironment(matchingEnvironment.id)}
      >
        {t('launch.switchTo', { name: matchingEnvironment.name })}
      </button>
    </Alert>
  {/if}

  {#if isEhrLaunch}
    <Card title={t('launch.detected')} subtitle={t('launch.detectedNote')}>
      <dl class="space-y-2 text-sm">
        <div class="flex flex-wrap items-baseline gap-2">
          <dt class="text-fg-muted w-32 shrink-0 text-xs">{t('launch.issLabel')}</dt>
          <dd class="font-mono text-xs break-all">{iss ?? t('launch.notProvided')}</dd>
        </div>
        <div class="flex flex-wrap items-baseline gap-2">
          <dt class="text-fg-muted w-32 shrink-0 text-xs">launch</dt>
          <dd class="font-mono text-xs break-all">{launchToken ?? t('launch.notProvided')}</dd>
        </div>
      </dl>

      {#if issRejected}
        <Alert severity="error" title={t('launch.badIss')}>
          <p>
            <Message key="launch.badIssNote" params={{ iss: rawIss ?? '' }} />
          </p>
        </Alert>
      {:else if !iss}
        <Alert severity="error" title={t('launch.noIss')}>
          <p>
            <Message key="launch.noIssNote" />
          </p>
        </Alert>
      {:else if !launchToken}
        <Alert severity="warning" title={t('launch.noLaunch')}>
          <p>
            <Message key="launch.noLaunchNote" />
          </p>
        </Alert>
      {/if}

      {#if config.launchInfo?.overriddenFhirBaseUrl}
        <Alert severity="info" title={t('launch.baseOverridden')}>
          <p>
            <Message
              key="launch.baseOverriddenNote"
              params={{
                used: config.launchInfo.fhirBaseUrl,
                configured: config.launchInfo.overriddenFhirBaseUrl
              }}
            />
          </p>
        </Alert>
      {/if}

      {#if launchIsForAnotherServer}
        <Alert severity="warning" title={t('launch.otherServer')}>
          <p>
            <Message
              key="launch.otherServerNote"
              params={{ session: sessionBase, iss: iss ?? '' }}
            />
          </p>
        </Alert>
      {/if}

      {#if secretWillTravel}
        <Alert severity="warning" title={t('launch.secretTravels')}>
          <p>
            <Message
              key="launch.secretTravelsNote"
              params={{ method: config.current.clientAuthMethod, iss: iss ?? '' }}
            />
          </p>
        </Alert>
      {/if}
    </Card>
  {/if}

  <Card
    title={t('launch.mode')}
    subtitle={t('launch.opensIn', {
      name: config.activeEnvironment.name,
      mode: t(MODE_LABELS[toMode(config.current.defaultLaunchType)])
    })}
  >
    {#snippet actions()}
      {#if !isDefaultMode && !isEhrLaunch}
        <button
          type="button"
          class="border-border-control text-fg-muted hover:text-fg rounded border px-2 py-1 text-xs"
          onclick={() => config.set('defaultLaunchType', toLaunchType(mode))}
        >
          {t('launch.makeDefault')}
        </button>
      {/if}
    {/snippet}
    <div class="space-y-2">
      {#each MODES as option (option.value)}
        <label class="flex cursor-pointer items-start gap-2.5">
          <input
            type="radio"
            name="launch-mode"
            value={option.value}
            checked={mode === option.value}
            onchange={() => (mode = option.value)}
            class="accent-primary mt-1"
          />
          <span>
            <span class="text-sm font-medium">{t(MODE_LABELS[option.value])}</span>
            <span class="text-fg-muted block text-xs">{t(option.help)}</span>
          </span>
        </label>
      {/each}
    </div>
  </Card>

  {#if mode === 'ehr'}
    <Card title={t('launch.register')} subtitle={t('launch.registerNote')}>
      <dl class="space-y-3 text-xs">
        <div>
          <div class="flex items-center gap-2">
            <dt class="text-sm font-medium">{t('launch.url')}</dt>
            <span class="ml-auto">
              <CopyButton value={launchUrl} label={t('launch.copyUrl')} />
            </span>
          </div>
          <dd class="mt-1">
            <code
              class="bg-bg border-border block rounded border p-2 font-mono text-[11px] break-all"
              data-testid="launch-url"
            >
              {launchUrl}
            </code>
            <p class="text-fg-muted mt-1">
              <Message key="launch.urlHelp" />
            </p>
          </dd>
        </div>
        <div>
          <div class="flex items-center gap-2">
            <dt class="text-sm font-medium">{t('common.redirectUri')}</dt>
            <span class="ml-auto">
              <CopyButton value={config.redirectUri} label={t('launch.copyRedirect')} />
            </span>
          </div>
          <dd class="mt-1">
            <code
              class="bg-bg border-border block rounded border p-2 font-mono text-[11px] break-all"
              data-testid="redirect-uri"
            >
              {config.redirectUri}
            </code>
            <p class="text-fg-muted mt-1">
              <Message key="launch.redirectHelp" />
            </p>
          </dd>
        </div>
      </dl>
    </Card>
  {/if}

  {#if mode === 'backend'}
    <!-- Remounted per environment: each has its own key, client and scopes. -->
    {#key config.activeEnvironmentId}
      <BackendServices />
    {/key}
  {:else}
    <Card title={t('launch.summary')} subtitle={t('launch.summaryNote')}>
      <dl class="summary-adjust space-y-1.5 text-xs">
        <div class="flex flex-wrap items-baseline gap-2">
          <dt class="text-fg-muted w-36 shrink-0">{t('launch.authorizationEndpoint')}</dt>
          <dd class="font-mono break-all">
            {diagnostics.endpoints.authorization_endpoint?.value ??
              (diagnostics.discovering ? t('launch.discovering') : t('launch.notDiscovered'))}
          </dd>
        </div>
        <div class="flex flex-wrap items-baseline gap-2">
          <dt class="text-fg-muted w-36 shrink-0">redirect_uri</dt>
          <dd class="font-mono break-all">{config.redirectUri}</dd>
        </div>
        <div class="flex flex-wrap items-baseline gap-2">
          <dt class="text-fg-muted w-36 shrink-0">aud</dt>
          <dd class="font-mono break-all">
            {config.current.audMode === 'omit' ? t('launch.omitted') : config.current.fhirBaseUrl}
          </dd>
        </div>
        <div class="flex flex-wrap items-baseline gap-2">
          <dt class="text-fg-muted w-36 shrink-0">scope</dt>
          <dd class="font-mono break-all">
            {scopesToSend}
          </dd>
        </div>
      </dl>

      {#if scopeAdjustment.changes.length > 0}
        <div class="border-border mt-3 border-t pt-3">
          <p class="text-sm font-medium">{t('launch.scopeAdjustment')}</p>
          <ul class="text-fg-muted mt-1 list-inside list-disc space-y-0.5 text-xs">
            {#each scopeAdjustment.changes as change, i (i)}
              <li class:line-through={verbatimScopes}><Markdown text={change} inline /></li>
            {/each}
          </ul>
          <label class="text-fg-muted mt-2 flex cursor-pointer items-center gap-2 text-xs">
            <input
              type="checkbox"
              bind:checked={verbatimScopes}
              class="accent-primary h-3.5 w-3.5"
            />
            {t('launch.verbatim')}
          </label>
        </div>
      {/if}

      {#if diagnostics.discovering}
        <Alert severity="info">
          <p role="status">{t('launch.reading')}</p>
        </Alert>
      {:else if !diagnostics.endpoints.authorization_endpoint && mode === 'ehr' && iss}
        <Alert severity="warning" title={t('launch.serverNoEndpoint')}>
          <p>
            <Message key="launch.serverNoEndpointNote" params={{ iss: iss ?? '' }} />
          </p>
          {#if diagnostics.configuredIssuerSkipped}
            <p class="mt-2">
              <Message key="launch.issuerNotAsked" params={{ issuer: config.current.authIssuer }} />
            </p>
          {/if}
          <p class="mt-2">
            {t('launch.seeLog')}
          </p>
          <button
            type="button"
            class="border-warning text-warning mt-2 rounded border px-2 py-1 text-xs"
            onclick={() => void diagnostics.discover()}
          >
            {t('common.tryAgain')}
          </button>
        </Alert>
      {:else if !diagnostics.endpoints.authorization_endpoint}
        <Alert severity="warning" title={t('launch.noEndpoint')}>
          <p>
            <Message
              key="launch.noEndpointNote"
              links={{ diagnostics: '/diagnostics', config: '/config' }}
            />
          </p>
          <button
            type="button"
            class="border-warning text-warning mt-2 rounded border px-2 py-1 text-xs"
            onclick={() => void diagnostics.discover()}
          >
            {t('common.tryAgain')}
          </button>
        </Alert>
      {/if}

      {#if error}
        <Alert severity="error" title={t('launch.failedTitle')}>
          <p>{error}</p>
        </Alert>
      {/if}

      <div class="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          class="bg-primary text-on-primary rounded-md px-3 py-1.5 text-sm font-medium disabled:opacity-40"
          disabled={starting || !canUseS256() || (mode === 'ehr' && !iss)}
          onclick={() => void start(false)}
        >
          {starting ? t('launch.starting') : t('launch.start')}
        </button>
        <button
          type="button"
          class="border-border-control text-fg-muted hover:text-fg rounded-md border px-3 py-1.5 text-sm disabled:opacity-40"
          disabled={starting}
          onclick={() => void start(true)}
        >
          {t('launch.preview')}
        </button>
      </div>

      {#if preview}
        <div class="mt-3">
          <div class="flex items-center gap-2">
            <p class="text-sm font-medium">{t('launch.authorizationUrl')}</p>
            <span class="ml-auto">
              <CopyButton value={preview} label={t('launch.copyAuthorizationUrl')} />
            </span>
          </div>
          <pre
            class="bg-bg border-border mt-1 max-h-48 overflow-auto rounded border p-2 font-mono text-[11px] break-all whitespace-pre-wrap">{preview}</pre>
          <ul class="text-fg-muted mt-1 list-disc space-y-0.5 pl-5 text-xs">
            <li>
              <Message key="launch.previewReal" />
            </li>
            <li>
              {t('launch.previewTab')}
            </li>
            <li>{t('launch.previewAgain')}</li>
          </ul>
        </div>
      {/if}
    </Card>
  {/if}
</div>
