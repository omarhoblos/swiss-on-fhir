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
  import Doc from '#lib/i18n/Doc.svelte';
  import { d, docs, type DocsKey } from '#lib/i18n/docs.svelte.ts';
  import { onMount } from 'svelte';
  import { version } from '$app/env';
  import { ALL_CHECKS } from '#lib/diagnostics/checks/index.ts';
  import { i18n, t } from '#lib/i18n/i18n.svelte.ts';
  import TranslationProblems from '#lib/components/TranslationProblems.svelte';
  import { GROUP_LABELS } from '#lib/diagnostics/groups.ts';
  import { findText, paintHighlight, SEARCH_HIGHLIGHT } from '#lib/highlight.ts';
  import Figure from '#lib/components/how-it-works/Figure.svelte';
  import { repoPath, sourceUrl } from '#lib/components/how-it-works/source-link.ts';
  import SearchInput from '#lib/components/ui/SearchInput.svelte';
  import AppShape from '#lib/components/how-it-works/AppShape.svelte';
  import StoreImports from '#lib/components/how-it-works/StoreImports.svelte';
  import ConfigLayers from '#lib/components/how-it-works/ConfigLayers.svelte';
  import DiscoveryOrder from '#lib/components/how-it-works/DiscoveryOrder.svelte';
  import SignInSequence from '#lib/components/how-it-works/SignInSequence.svelte';
  import LaunchStates from '#lib/components/how-it-works/LaunchStates.svelte';
  import RequestLog from '#lib/components/how-it-works/RequestLog.svelte';
  import TokenRouting from '#lib/components/how-it-works/TokenRouting.svelte';
  import ReleasePipeline from '#lib/components/how-it-works/ReleasePipeline.svelte';
  import DiagnosticsOrder from '#lib/components/how-it-works/DiagnosticsOrder.svelte';
  import TabScope from '#lib/components/how-it-works/TabScope.svelte';

  /**
   * Swiss's developer documentation: how its parts fit together, one diagram
   * per mechanism, then how to set up, test, change and release it. It is
   * the only copy of this material, and it links nowhere outside the app
   * except the Related files pills, which open their source on main.
   *
   * Anything that would go stale is read from the code: the version from the
   * build, and the Diagnostics inventory from ALL_CHECKS. The diagrams and
   * prose describe the code by hand, so keep them in step with it. Keep it
   * server-agnostic: no product names, and no private test infrastructure.
   *
   * The text is in static/locales/en-docs.json, in page order; this file is
   * only its structure. Commands, code and names stay here.
   */
  const parts: { title: DocsKey; sections: { id: string; title: DocsKey }[] }[] = [
    {
      title: 'contents.howItWorks',
      sections: [
        { id: 'shape', title: 'contents.theSwissLayout' },
        { id: 'imports', title: 'contents.theComponentStructure' },
        { id: 'config', title: 'contents.configuration' },
        { id: 'discovery', title: 'contents.discovery' },
        { id: 'signin', title: 'contents.signingIn' },
        { id: 'transaction', title: 'contents.aLaunchLifecycle' },
        { id: 'session', title: 'contents.afterSignIn' },
        { id: 'tabs', title: 'contents.severalTabsAtOnce' },
        { id: 'backend', title: 'contents.backendServices' },
        { id: 'requests', title: 'contents.requestLogging' },
        { id: 'request-tabs', title: 'contents.requestTabs' },
        { id: 'token', title: 'contents.whereTheTokenGoes' },
        { id: 'diagnostics', title: 'contents.diagnostics' },
        { id: 'container', title: 'contents.theContainer' }
      ]
    },
    {
      title: 'contents.workingOnSwiss',
      sections: [
        { id: 'setup', title: 'contents.setUp' },
        { id: 'commands', title: 'contents.commands' },
        { id: 'source', title: 'contents.readingTheSource' },
        { id: 'conventions', title: 'contents.conventions' },
        { id: 'testing', title: 'contents.testing' },
        { id: 'changes', title: 'contents.makingChanges' },
        { id: 'rules', title: 'contents.rulesTheCodeReliesOn' },
        { id: 'contributing', title: 'contents.changelogAndCommits' },
        { id: 'shipping', title: 'contents.releasing' }
      ]
    }
  ];
  const sections = parts.flatMap((part) => part.sections);

  /**
   * The section being read, highlighted in the contents. A section counts as
   * being read while it crosses a band near the top of the viewport, which is
   * where the eye is after a jump or while scrolling down.
   */
  let active = $state<string | null>(null);

  onMount(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) active = entry.target.id;
        }
      },
      { rootMargin: '-20% 0px -70% 0px' }
    );
    for (const section of sections) {
      const element = document.getElementById(section.id);
      if (element) observer.observe(element);
    }
    return () => observer.disconnect();
  });

  /**
   * Search. The page is structure and passages, so the text searched is read
   * from the rendered sections once they exist. A section matches when every
   * word typed appears in its title or its text; the contents keep only
   * matching sections, and the matches in the page are marked through the CSS
   * Custom Highlight API where the browser has it.
   */
  let query = $state('');
  let article = $state<HTMLElement>();
  let sectionText = $state(new Map<string, string>());

  const terms = $derived(query.trim().toLowerCase().split(/\s+/).filter(Boolean));
  const searching = $derived(terms.length > 0);

  function matches(section: { id: string; title: DocsKey }): boolean {
    const text = `${d(section.title)} ${sectionText.get(section.id) ?? ''}`.toLowerCase();
    return terms.every((term) => text.includes(term));
  }

  const results = $derived(
    parts
      .map((part) => ({ ...part, sections: part.sections.filter((s) => !searching || matches(s)) }))
      .filter((part) => part.sections.length > 0)
  );
  const firstResult = $derived(results[0]?.sections[0]);

  // Read again after a language switch has changed what is on the page.
  $effect(() => {
    void i18n.locale;
    sectionText = new Map(
      sections.map((section) => [
        section.id,
        (document.getElementById(section.id)?.textContent ?? '').replace(/\s+/g, ' ')
      ])
    );
  });

  $effect(() => {
    if (!article || !searching) return;
    return paintHighlight(SEARCH_HIGHLIGHT, findText(article, terms));
  });

  function onSearchKey(event: KeyboardEvent) {
    if (event.key === 'Enter' && firstResult) {
      event.preventDefault();
      location.hash = firstResult.id;
    } else if (event.key === 'Escape' && query) {
      event.preventDefault();
      query = '';
    }
  }

  /**
   * Every card on the page: the principles, the Legend, the
   * Diagnostics groups and the recipes. The one under the pointer takes the primary border and the
   * raised surface, so it is clear which one you are reading in a grid.
   */
  const card =
    'border-border bg-surface hover:border-primary hover:bg-surface-2 rounded-lg border motion-safe:transition-colors';

  // In run order: a group appears where its first check does.
  const checkGroups = [...new Set(ALL_CHECKS.map((check) => check.group))].map((group) => ({
    group,
    ...GROUP_LABELS[group],
    checks: ALL_CHECKS.filter((check) => check.group === group)
  }));
  const manualCount = ALL_CHECKS.filter((check) => check.id.startsWith('manual.')).length;

  const commands: { cmd: string; what: DocsKey }[] = [
    { cmd: 'npm run dev', what: 'commands.devServerWithHotReload' },
    {
      cmd: 'npm run dashboard',
      what: 'commands.theDevServerOpeningSwiss'
    },
    { cmd: 'npm run check', what: 'commands.typeCheckWithSvelteCheck' },
    { cmd: 'npm run lint', what: 'commands.eSLintAndPrettierNpmRun' },
    { cmd: 'npm run test:unit', what: 'commands.vitestUnitTests' },
    { cmd: 'npx vitest run src/lib/oidc/id-token.test.ts', what: 'commands.oneUnitTestFile' },
    { cmd: 'npx vitest run -t "falls back"', what: 'commands.unitTestsWhoseNameMatches' },
    {
      cmd: 'npm run test:e2e',
      what: 'commands.playwrightChromiumAndFirefoxAgainst'
    },
    {
      cmd: 'npx playwright test e2e/flow.spec.ts --project=chromium',
      what: 'commands.oneSpecInOneBrowser'
    },
    { cmd: 'npm run build && npm run preview', what: 'commands.productionBuildIntoBuildAnd' },
    {
      cmd: 'docker compose up -d --build',
      what: 'commands.swissItselfInNginxOn'
    },
    {
      cmd: 'docker build -t swiss-on-fhir:ci . && sh docker/test-entrypoints.sh swiss-on-fhir:ci',
      what: 'commands.feedHostileEnvValuesTo'
    },
    {
      cmd: 'npm run conformance:up -- openid',
      what: 'commands.startAConformanceSuiteIn'
    },
    {
      cmd: 'npm run test:conformance',
      what: 'commands.driveSwissThroughTheRunning'
    },
    {
      cmd: 'npm run security:baseline',
      what: 'commands.passiveSecurityScanOfThe'
    }
  ];

  const sourceMap: { dir: string; owns: DocsKey; start: string[] }[] = [
    {
      dir: 'routes/',
      owns: 'source.oneFolderPerPageLittle',
      start: ['launch/+page.svelte', '+page.svelte (Session)', 'fhir/+page.svelte']
    },
    {
      dir: 'lib/auth/',
      owns: 'source.signInFlowInFlight',
      start: ['flow.ts', 'transaction.ts', 'session.svelte.ts']
    },
    {
      dir: 'lib/oidc/',
      owns: 'source.oAuthAndOIDCFunctionsPKCE',
      start: ['token.ts', 'id-token.ts', 'claims.ts']
    },
    {
      dir: 'lib/smart/',
      owns: 'source.discoveryFeatureGatesLaunchContext',
      start: ['discovery.ts', 'scopes.ts', 'context.ts']
    },
    {
      dir: 'lib/config/',
      owns: 'source.settingsFieldsParsingValidationLayers',
      start: ['fields.ts', 'config.svelte.ts', 'runtime.ts']
    },
    {
      dir: 'lib/diagnostics/',
      owns: 'source.checksAFilePerGroup',
      start: ['checks/discovery.ts', 'runner.ts', 'diagnostics.svelte.ts']
    },
    {
      dir: 'lib/http/',
      owns: 'source.probeExchangeRecordsAndRedaction',
      start: ['probe.ts', 'exchange.ts', 'log.svelte.ts']
    },
    {
      dir: 'lib/fhir/',
      owns: 'source.theFHIRConsoleRequestTabs',
      start: ['client.ts', 'url.ts', 'operation-outcome.ts']
    },
    {
      dir: 'lib/i18n/',
      owns: 'source.interfaceLanguageTheEnglishMessages',
      start: ['messages/en.ts', 'catalog.ts', 'i18n.svelte.ts']
    },
    {
      dir: 'lib/components/',
      owns: 'source.sharedUIAndThisPages',
      start: ['TokenPanel.svelte', 'ExchangeLogDrawer.svelte', 'how-it-works/']
    },
    {
      dir: 'e2e/',
      owns: 'source.playwrightSpecsAndTheirFixtures',
      start: ['fixtures.ts', 'flow.spec.ts', 'diagnostics.spec.ts']
    }
  ];

  const fixtures: { name: string; what: DocsKey }[] = [
    {
      name: 'test',
      what: 'testing.playwrightsTestServingRUNTIMECONFIG'
    },
    {
      name: 'stubDiscovery(page)',
      what: 'testing.stubsSmartConfigurationOpenidConfiguration'
    },
    {
      name: 'seedSession(page, overrides)',
      what: 'testing.writesASessionIntoSessionStorage'
    },
    {
      name: 'diagnosticsFinished(page)',
      what: 'testing.waitsForADiagnosticsRun'
    }
  ];
</script>

<svelte:head>
  <title>{d('page.title')} · Swiss on FHIR</title>
</svelte:head>

{#snippet files(list: string[])}
  <p class="text-fg-muted mt-4 mb-1.5 text-[11px] font-semibold tracking-wider uppercase">
    {d('page.relatedFiles')}
  </p>
  <ul class="flex flex-wrap gap-1.5">
    {#each list as file (file)}
      <li>
        <a
          href={sourceUrl(file)}
          target="_blank"
          rel="noopener noreferrer"
          title={d('page.openFile', { path: repoPath(file) })}
          class="border-border-control bg-surface hover:border-primary hover:bg-surface-2 hover:text-primary inline-block rounded-full border px-2.5 py-0.5 font-mono text-xs motion-safe:transition-colors"
        >
          {file}
        </a>
      </li>
    {/each}
  </ul>
{/snippet}

<div class="lg:grid lg:grid-cols-[12rem_minmax(0,1fr)] lg:gap-10">
  <!--
    On a wide screen the contents stay in view beside the page. The search box
    stays put and only the list of sections scrolls, so the list's scrollbar
    never lies over the box; the list keeps room on its right for that
    scrollbar, and room all round for the focus ring, which its scrolling
    would otherwise clip.
  -->
  <nav
    aria-label={d('page.onThisPage')}
    class="mb-6 text-sm lg:sticky lg:top-[calc(var(--nav-height)+1.5rem)] lg:mb-0 lg:flex lg:max-h-[calc(100vh-var(--nav-height)-5.5rem)] lg:flex-col lg:self-start"
  >
    <div role="search" class="mb-4 lg:shrink-0">
      <SearchInput
        bind:value={query}
        onkeydown={onSearchKey}
        label={d('page.search')}
        describedby="search-status"
        placeholder={d('page.searchPlaceholder')}
      />
      <p id="search-status" class="text-fg-muted mt-1.5 text-xs" aria-live="polite">
        {#if searching}
          {#if firstResult}
            {d('page.found', {
              found: results.reduce((n, part) => n + part.sections.length, 0),
              total: sections.length
            })}
          {:else}
            {d('page.notFound', { query: query.trim() })}
          {/if}
        {/if}
      </p>
    </div>
    <div class="lg:-mx-1 lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain lg:p-1 lg:pr-3">
      {#each results as part (part.title)}
        <p
          class="text-fg-muted mt-3 mb-2 text-[11px] font-semibold tracking-wider uppercase first:mt-0"
        >
          {d(part.title)}
        </p>
        <ol class="flex flex-wrap gap-1.5 lg:flex-col lg:gap-0.5">
          {#each part.sections as section (section.id)}
            <li>
              <a
                href="#{section.id}"
                aria-current={active === section.id ? 'location' : undefined}
                class="block rounded-full border px-2.5 py-0.5 transition-colors lg:rounded-none lg:border-0 lg:border-l-2 lg:px-3 lg:py-1
                {active === section.id
                  ? 'border-primary text-primary'
                  : 'border-border text-fg-muted hover:text-fg'}"
              >
                {d(section.title)}
              </a>
            </li>
          {/each}
        </ol>
      {/each}
    </div>
  </nav>

  <article bind:this={article} class="hiw min-w-0" lang={docs.language}>
    <TranslationProblems problems={docs.problems} />
    <header>
      <p class="text-primary font-mono text-xs">{d('intro.swissOnFHIR', { version: version })}</p>
      <h1 class="mt-1 text-2xl font-semibold">{d('page.title')}</h1>
      <p class="text-fg-muted mt-2">
        {d('intro.swissIsABrowserApp')}
      </p>
      <div class="mt-6 grid gap-3 sm:grid-cols-3" data-testid="principles">
        <div class="{card} p-4">
          <h2 class="text-primary text-base font-semibold">{d('intro.keepingTheUserInformed')}</h2>
          <p class="text-fg-muted mt-1 text-sm">
            {d('intro.aWrongNonceAnUnverifiable')}
          </p>
        </div>
        <div class="{card} p-4">
          <h2 class="text-primary text-base font-semibold">{d('intro.understandingYourServer')}</h2>
          <p class="text-fg-muted mt-1 text-sm">
            {d('intro.aCapabilityMissingFromDiscovery')}
          </p>
        </div>
        <div class="{card} p-4">
          <h2 class="text-primary text-base font-semibold">{d('intro.showEveryRequest')}</h2>
          <p class="text-fg-muted mt-1 text-sm">
            {d('intro.theAuthorizationURLCanBe')}
          </p>
        </div>
      </div>
      <p class="text-fg-muted mt-3 text-sm">
        <Doc key="intro.exceptionBadDeploymentInputSuch" />
      </p>
      <p class="text-fg-muted mt-3 text-sm">
        <Doc key="intro.relatedFilesLinkToTheir" />
      </p>

      <div class="{card} mt-5 p-4" data-testid="legend">
        <h2 id="legend" class="text-primary text-base font-semibold">{d('intro.legend')}</h2>
        <ul
          class="text-fg-muted mt-2 flex flex-wrap gap-x-5 gap-y-2 text-sm"
          aria-labelledby="legend"
        >
          <li class="flex items-center gap-2">
            <span class="swatch border-primary"></span>{d('intro.swisssOwnCodeAndRequests')}
          </li>
          <li class="flex items-center gap-2">
            <span class="swatch border-json-key"></span>{d('intro.dataKeptInTheBrowser')}
          </li>
          <li class="flex items-center gap-2">
            <span class="swatch border-info"></span>{d('intro.yourServers')}
          </li>
          <li class="flex items-center gap-2">
            <span class="dashed"></span>{d('intro.aBrowserUserNavigation')}
          </li>
        </ul>
      </div>
    </header>

    <p class="part">{d('intro.howItWorks')}</p>

    <section id="shape">
      <h2>{d('shape.theSwissLayout')}</h2>
      <ul class="points">
        <li>{d('shape.clientSideSPAServedBy')}</li>
        <li>{d('shape.logsStayInTheBrowser')}</li>
      </ul>
      <Figure>
        <AppShape />
        {#snippet caption()}
          <Doc key="shape.swissShipsSolelyAsAn" />
        {/snippet}
      </Figure>
      <ul class="points">
        <li><Doc key="shape.builtBySvelteKitWithAdapter" /></li>
        <li>
          <Doc key="shape.routesLayoutTsSetsSsr" />
        </li>
        <li><Doc key="shape.everyRouteFallsBackTo" /></li>
        <li>
          <Doc key="shape.onlyRuntimeDependencyJoseID" />
        </li>
      </ul>
      {@render files([
        'routes/+layout.ts',
        'routes/+layout.svelte',
        'vite.config.ts',
        'docker/docker-entrypoint.d/',
        'docker/nginx.conf'
      ])}
    </section>

    <section id="imports">
      <h2>{d('imports.theComponentStructure')}</h2>
      <ul class="points">
        <li>{d('imports.sharedStateLivesInFour')}</li>
        <li>
          <Doc key="imports.svelte5RuneClassesState" />
        </li>
        <li>{d('imports.everythingElseIsAPlain')}</li>
      </ul>
      <Figure>
        <StoreImports />
        {#snippet caption()}
          <Doc key="imports.theStoresFormAChain" />
        {/snippet}
      </Figure>
    </section>

    <section id="config">
      <h2>{d('config.configurationManagingMultipleSources')}</h2>
      <p>
        <Doc key="config.everyPageReadsConfigCurrent" />
      </p>
      <Figure>
        <ConfigLayers />
        {#snippet caption()}
          <Doc key="config.layersStackPerFieldThe" />
        {/snippet}
      </Figure>
      <ul class="points">
        <li>
          <Doc key="config.fieldsFIELDSInConfigFields" />
          <ul>
            <li>{d('config.labelHelpTextInputKind')}</li>
            <li><Doc key="config.whetherItComesFromEnv" /></li>
            <li>{d('config.whetherChangingItMarksA')}</li>
            <li>
              {d('config.readByTheConfigForm')}
            </li>
          </ul>
        </li>
        <li>
          <Doc key="config.coercionEverythingInSwissEnv" />
          <ul>
            <li>
              <Doc key="config.renderedBy40SwissConfig" />
            </li>
            <li>
              <Doc key="config.configCoerceTsParsesURLs" />
            </li>
            <li>{d('config.detectsUnfilledPlaceholders')}</li>
            <li><Doc key="config.capsEveryValueAtMAX" /></li>
          </ul>
        </li>
        <li>
          <Doc key="config.validationConfigValidateTs" />
          <ul>
            <li>{d('config.suspiciousValuesAreWarningsNot')}</li>
            <li>{d('config.errorsOnlyForUnusableStates')}</li>
          </ul>
        </li>
        <li>
          <Doc key="config.environments" />
          <ul>
            <li>
              {d('config.eachHoldsAFHIRServer')}
            </li>
            <li>
              {d('config.allThreeLaunchTypesWork')}
            </li>
            <li><Doc key="config.defaultComesFromEnv" /></li>
            <li>{d('config.createCopyRenameAndDelete')}</li>
            <li>{d('config.theNavPickerSwitchesThis')}</li>
          </ul>
        </li>
        <li>
          <Doc key="config.exportAndImportEnvironmentsFormat" />
          <ul>
            <li>{d('config.exportEveryEnvironmentAsA')}</li>
            <li>{d('config.importPreviewedAllOrNothing')}</li>
            <li><Doc key="config.settingsGoThroughTheSwiss" /></li>
            <li>{d('config.aNameInUseBecomes')}</li>
            <li>{d('config.aSingle31Style')}</li>
          </ul>
        </li>
        <li>
          <Doc key="config.switchingEnvironmentsSwitchTsIn" />
          <ul>
            <li>{d('config.stopsADiagnosticsRunAnd')}</li>
            <li>{d('config.forgetsDiscoveredEndpoints')}</li>
            <li>{d('config.changesTheConfigurationAndLoads')}</li>
            <li>{d('config.separateModuleBecauseTheConfig')}</li>
          </ul>
        </li>
        <li>
          <Doc key="config.launchLayerOwnedByThe" />
          <ul>
            <li><Doc key="config.appliesAnEHRLaunchsIss" /></li>
            <li>{d('config.reAppliesItOverA')}</li>
            <li>{d('config.clearsItWhenTheURL')}</li>
            <li><Doc key="config.offersToSwitchWhenIss" /></li>
          </ul>
        </li>
        <li>
          <Doc key="config.clientSecretOwnSlotIn" />
        </li>
      </ul>
      {@render files([
        'config/config.svelte.ts',
        'config/fields.ts',
        'config/runtime.ts',
        'config/coerce.ts',
        'config/validate.ts',
        'config/persist.ts',
        'config/merge.ts',
        'scripts/render-config.mjs'
      ])}
    </section>

    <section id="discovery">
      <h2>{d('discovery.discoveryReconcilingMultipleSources')}</h2>
      <p>
        {d('discovery.swissReadsUpToThree')}
      </p>
      <Figure>
        <DiscoveryOrder />
        {#snippet caption()}
          <Doc key="discovery.theFHIRServerOutranksThe" />
        {/snippet}
      </Figure>
      <ul class="points">
        <li>
          <Doc key="discovery.whenItRuns" />
          <ul>
            <li>{d('discovery.onOpeningTheLaunchPage')}</li>
            <li>{d('discovery.neverOnASettingsEdit')}</li>
            <li>
              <Doc key="discovery.skippedWhileDiagnosticsDiscoveredMatches" />
            </li>
            <li>{d('discovery.concurrentCallersShareOneRun')}</li>
          </ul>
        </li>
        <li>
          <Doc key="discovery.smartConfigurationIsTriedUnder" />
        </li>
        <li><Doc key="discovery.orderOfTrustPRECEDENCEIn" /></li>
        <li>
          <Doc key="discovery.advertisedValuesReturnsEveryCandidateFor" />
        </li>
        <li>
          <Doc key="discovery.ehrLaunchWhenIssNames" />
        </li>
        <li>
          <Doc key="discovery.diagnosticsDiscoveryStaleFlagsEndpointsFrom" />
        </li>
      </ul>
      {@render files([
        'smart/discovery.ts',
        'diagnostics/diagnostics.svelte.ts',
        'smart/capabilities.ts'
      ])}
    </section>

    <section id="signin">
      <h2>{d('signin.signingInTheAuthenticationLife')}</h2>
      <ul class="points">
        <li>{d('signin.authorizationCodeFlowWithPKCE')}</li>
        <li>
          <Doc key="signin.authFlowTsBeginAuthorizationBefore" />
        </li>
      </ul>
      <Figure>
        <SignInSequence />
        {#snippet caption()}
          <Doc key="signin.everythingTheCallbackNeedsIs" />
        {/snippet}
      </Figure>
      <ul class="points">
        <li>
          <Doc key="signin.idTokenOidcIdToken" />
          <ul>
            <li>{d('signin.asymmetricAlgorithmsOnly')}</li>
            <li><Doc key="signin.requiresSubExpIat" /></li>
            <li><Doc key="signin.checksIssAudNonce" /></li>
          </ul>
        </li>
        <li>
          <Doc key="signin.rfc9207OidcIssParameter" />
        </li>
        <li>
          <Doc key="signin.authorizeURLBuiltByHand" />
          <ul>
            <li>{d('signin.previewedExactlyOnTheLaunch')}</li>
            <li>{d('signin.neverCarriesTheClientSecret')}</li>
            <li><Doc key="signin.theFormOfAudIs" /></li>
          </ul>
        </li>
        <li>
          <Doc key="signin.scopesAdjustScopesForFlavorSendsLaunchOn" />
        </li>
      </ul>
      {@render files([
        'auth/flow.ts',
        'oidc/pkce.ts',
        'oidc/authorize.ts',
        'oidc/token.ts',
        'oidc/id-token.ts',
        'oidc/iss-parameter.ts',
        'routes/launch/+page.svelte',
        'routes/callback/+page.svelte',
        'e2e/flow.spec.ts'
      ])}
    </section>

    <section id="transaction">
      <h2>{d('transaction.aLaunchLifecycle')}</h2>
      <ul class="points">
        <li>
          <Doc key="transaction.storedInSessionStorageUnderSwiss" />
        </li>
        <li>
          <Doc key="transaction.fourStatesTheyStopA" />
        </li>
      </ul>
      <Figure>
        <LaunchStates />
        {#snippet caption()}
          <Doc key="transaction.aStateThatMatchesNothing" />
        {/snippet}
      </Figure>
      <ul class="points">
        <li>{d('transaction.olderThan10MinutesWarned')}</li>
        <li>
          <Doc key="transaction.readBackTransactionsPassIsAuthTransaction" />
        </li>
      </ul>
      {@render files(['auth/transaction.ts', 'routes/callback/+page.svelte'])}
    </section>

    <section id="session">
      <h2>{d('session.afterSignInTheSession')}</h2>
      <ul class="points">
        <li>
          <Doc key="session.slotsAuthSessionSvelteTs" />
          <ul>
            <li>{d('session.aBackendServicesTokenSits')}</li>
            <li>{d('session.theSessionPageSwitchesBetween')}</li>
          </ul>
        </li>
        <li>
          <Doc key="session.storageASetting" />
          <ul>
            <li><Doc key="session.sessionStorageDefaultLocalStorageOrMemory" /></li>
            <li>{d('session.changingItMovesStoredSessions')}</li>
            <li>{d('session.sessionsLoadAfterTheConfiguration')}</li>
          </ul>
        </li>
        <li>
          <Doc key="session.inFlightRequestsRefreshBackend" />
        </li>
        <li>
          <Doc key="session.launchContextSmartContextTs" />
          <ul>
            <li>
              <Doc key="session.patientEncounterTokenResponseThen" />
            </li>
            <li><Doc key="session.fhirUserIDTokenFirst" /></li>
            <li>{d('session.recordsEachValuesSourceAnd')}</li>
          </ul>
        </li>
        <li>
          <Doc key="session.scopesSmartScopesTsDiffs" />
          <ul>
            <li>
              <Doc key="session.smart10ReadWrite" />
            </li>
            <li>{d('session.aSyntaxChangeAloneIs')}</li>
          </ul>
        </li>
        <li>
          <Doc key="session.refreshManualOnlySoA" />
          <ul>
            <li>{d('session.aRefreshedIDTokenIs')}</li>
          </ul>
        </li>
        <li>
          <Doc key="session.revokeCallsTheRevocationEndpoint" />
        </li>
        <li>
          <Doc key="session.logOutLinksToEnd" />
        </li>
      </ul>
      {@render files([
        'auth/session.svelte.ts',
        'auth/storage.ts',
        'smart/context.ts',
        'smart/scopes.ts',
        'routes/+page.svelte',
        'components/TokenPanel.svelte',
        'components/ClaimGlossary.svelte',
        'oidc/claims.ts'
      ])}
    </section>

    <section id="tabs">
      <h2>{d('tabs.severalTabsAtOnce')}</h2>
      <Figure>
        <TabScope />
        {#snippet caption()}
          <Doc key="tabs.aTabsOwnWorkStays" />
        {/snippet}
      </Figure>
      <p>
        <Doc key="tabs.theseAreBrowserTabsThe" links={{ requesttabs: '#request-tabs' }} />
      </p>
      <ul class="points">
        <li>
          <Doc key="tabs.tabIdTabsSvelteTs" />
          <ul>
            <li>{d('tabs.survivesAReloadUsedBy')}</li>
            <li>
              {d('tabs.aDuplicatedTabWhoseId')}
            </li>
          </ul>
        </li>
        <li><Doc key="tabs.tabsTalkOverABroadcastChannel" /></li>
        <li>
          <Doc key="tabs.perTabEnvironmentSessionSlot" />
          <ul>
            <li>{d('tabs.tabsShareASessionOnly')}</li>
          </ul>
        </li>
        <li>
          <Doc key="tabs.refreshTokenOneTabAt" />
          <ul>
            <li>{d('tabs.refreshAndRevokeTakeA')}</li>
            <li>
              {d('tabs.thenReReadStoredTokens')}
            </li>
            <li>
              <Doc key="tabs.theRotatingTabAlsoHolds" />
            </li>
            <li>{d('tabs.webLocksNeedASecure')}</li>
          </ul>
        </li>
        <li>
          <Doc key="tabs.rotatedCopies" />
          <ul>
            <li>
              {d('tabs.afterARotationTheTab')}
            </li>
            <li>{d('tabs.aTabHoldingACopy')}</li>
            <li>{d('tabs.canBeSentAnywayTo')}</li>
          </ul>
        </li>
        <li>
          <Doc key="tabs.settingsSyncThroughTheStorage" />
          <ul>
            <li>{d('tabs.aLaunchInFlightKeeps')}</li>
            <li>{d('tabs.theCallbackAddsAFinding')}</li>
          </ul>
        </li>
      </ul>
      {@render files(['tabs.svelte.ts', 'auth/session.svelte.ts', 'http/log-persist.ts'])}
    </section>

    <section id="backend">
      <h2>{d('backend.backendServices')}</h2>
      <p>
        <Doc key="backend.theLaunchPagesThirdMode" />
      </p>
      <ul class="points">
        <li>
          <Doc key="backend.keysOidcKeysTs" />
          <ul>
            <li>{d('backend.generatesANonExtractableRS384')}</li>
            <li><Doc key="backend.storedInIndexedDBSwissKeys" /></li>
            <li>{d('backend.exportsThePublicJWKSFor')}</li>
          </ul>
        </li>
        <li>
          <Doc key="backend.tokenOidcAssertionTsSigns" />
        </li>
        <li>
          <Doc key="backend.importOidcKeyImportTs" />
          <ul>
            <li>{d('backend.privateJWKOrPKCS8')}</li>
            <li>{d('backend.rsa2048BitsOrMore')}</li>
            <li>{d('backend.storedNonExtractableLikeA')}</li>
            <li>{d('backend.aPEMIsReadOnce')}</li>
            <li>{d('backend.anythingElseIsRefusedWith')}</li>
          </ul>
        </li>
        <li>
          <Doc key="backend.privateKeyJwtSignIns" />
          <ul>
            <li>
              <Doc key="backend.withClientAssertionSignsAFreshAssertion" />
            </li>
            <li><Doc key="backend.anAssertionsJtiMustNot" /></li>
          </ul>
        </li>
      </ul>
      {@render files([
        'oidc/keys.ts',
        'oidc/key-import.ts',
        'oidc/assertion.ts',
        'components/BackendServices.svelte'
      ])}
    </section>

    <section id="requests">
      <h2>{d('requests.requestLogging')}</h2>
      <ul class="points">
        <li>
          <Doc key="requests.discoveryTokenRequestsDiagnosticsProbes" />
        </li>
        <li><Doc key="requests.probeRecordsTheExchangeAnd" /></li>
        <li>{d('requests.theCallerAddsTheRecord')}</li>
      </ul>
      <Figure>
        <RequestLog />
        {#snippet caption()}
          <Doc key="requests.onlyTheRedactedFormEver" />
        {/snippet}
      </Figure>
      <ul class="points">
        <li>
          <Doc key="requests.timeoutsEveryRequestHasOne" />
          <ul>
            <li>{d('requests.aCallersStopSignalIs')}</li>
            <li><Doc key="requests.aStoppedRequestIsAborted" /></li>
          </ul>
        </li>
        <li>
          <Doc key="requests.filtersSearchStatusChipsNarrow" />
        </li>
        <li>
          <Doc key="requests.storageOneIndexedDBRecordPer" />
          <ul>
            <li>{d('requests.aTabRewritesOnlyIts')}</li>
            <li>{d('requests.max200PerTab1000')}</li>
          </ul>
        </li>
        <li>
          <Doc key="requests.drawer" />
          <ul>
            <li>{d('requests.showsThisTabsEntriesFor')}</li>
            <li>{d('requests.anEntryIsUnredactedOnly')}</li>
          </ul>
        </li>
      </ul>
      {@render files([
        'http/probe.ts',
        'http/exchange.ts',
        'http/log.svelte.ts',
        'http/log-persist.ts',
        'http/log-filter.ts',
        'components/ExchangeLogDrawer.svelte'
      ])}
    </section>

    <section id="request-tabs">
      <h2>{d('requestTabs.requestTabs')}</h2>
      <p>{d('requestTabs.theFHIRConsoleKeepsSeveral')}</p>
      <ul class="points">
        <li>
          <Doc key="requestTabs.theSelectedTabIsAlways" />
          <ul>
            <li>
              {d('requestTabs.choosingATabSwitchesSwiss')}
            </li>
            <li>
              {d('requestTabs.switchingFromThePickerBrings')}
              <ul>
                <li>{d('requestTabs.noneAnUntouchedTabMoves')}</li>
                <li>{d('requestTabs.aTabWithARequest')}</li>
              </ul>
            </li>
          </ul>
        </li>
        <li>
          <Doc key="requestTabs.eachTabOwnsMethodQuery" />
          <ul>
            <li>
              {d('requestTabs.aRequestInFlightFinishes')}
            </li>
          </ul>
        </li>
        <li>
          <Doc key="requestTabs.headersBelongToTheEnvironment" />
        </li>
        <li>
          <Doc key="requestTabs.persistence" />
          <ul>
            <li>{d('requestTabs.requestsSurviveAReloadSession')}</li>
            <li>{d('requestTabs.theLastSetIsAlso')}</li>
            <li>
              {d('requestTabs.anUnknownMethodAMalformed')}
            </li>
            <li>{d('requestTabs.writesAndCrossOriginToken')}</li>
          </ul>
        </li>
        <li>
          <Doc key="requestTabs.keyboardNavigation" />
          <ul>
            <li>{d('requestTabs.arrowKeysHomeEndMove')}</li>
            <li>{d('requestTabs.enterSpaceSelectTabSwitching')}</li>
            <li>{d('requestTabs.shiftArrowKeyMoveTab')}</li>
          </ul>
        </li>
        <li>{d('requestTabs.dragATabToReorder')}</li>
        <li>{d('requestTabs.renameATabByDouble')}</li>
        <li>{d('requestTabs.closeATabWithDelete')}</li>
        <li>{d('requestTabs.max20TabsClosingThe')}</li>
        <li>{d('requestTabs.deletingAnEnvironmentClosesIts')}</li>
      </ul>
      {@render files([
        'fhir/request-tabs.ts',
        'fhir/request-tabs.svelte.ts',
        'components/RequestTabStrip.svelte'
      ])}
    </section>

    <section id="token">
      <h2>{d('token.whereTheTokenGoes')}</h2>
      <ul class="points">
        <li>{d('token.theFHIRConsoleAttachesThe')}</li>
        <li>
          <Doc key="token.itFollowsTheSessionNot" />
        </li>
        <li>
          <Doc key="token.headerEditor" />
          <ul>
            <li>
              <Doc key="token.anAuthorizationHeaderReplacesThe" />
            </li>
            <li>{d('token.canBuildItFromA')}</li>
            <li>
              <Doc key="token.credentialHeadersAuthorizationOrNamed" />
            </li>
            <li>{d('token.storedCredentialsAreWipedAn')}</li>
          </ul>
        </li>
      </ul>
      <Figure>
        <TokenRouting />
        {#snippet caption()}
          <Doc key="token.typedURLsAndPagingLinks" />
        {/snippet}
      </Figure>
      <ul class="points">
        <li>
          <Doc key="token.401403HintsFhirDenial" />
          <ul>
            <li>
              <Doc key="token.worksOutTheResourceType" />
            </li>
            <li>{d('token.noHeldScopeAllowsIt')}</li>
            <li>
              {d('token.aHeldScopeAllowsIt')}
            </li>
            <li>
              <Doc key="token.readsWWWAuthenticateInsufficientScope" />
            </li>
            <li>{d('token.computedWhenTheResponseArrives')}</li>
          </ul>
        </li>
      </ul>
      {@render files([
        'fhir/client.ts',
        'fhir/denial.ts',
        'fhir/url.ts',
        'fhir/operation-outcome.ts',
        'fhir/header-rows.ts',
        'components/HeaderEditor.svelte',
        'routes/fhir/+page.svelte'
      ])}
    </section>

    <section id="diagnostics">
      <h2>{d('diagnostics.diagnostics')}</h2>
      <ul class="points">
        <li>{d('diagnostics.checksInAFixedOrder', { count: ALL_CHECKS.length })}</li>
        <li>{d('diagnostics.aCheckIsSkippedBy')}</li>
        <li>{d('diagnostics.cannotBeCheckedFromA', { count: manualCount })}</li>
        <li>{d('diagnostics.eachResultCarriesTheRaw')}</li>
      </ul>
      <Figure>
        <DiagnosticsOrder />
        {#snippet caption()}
          <Doc key="diagnostics.theOrderIsTheNarrative" />
        {/snippet}
      </Figure>

      <div class="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3" data-testid="check-inventory">
        {#each checkGroups as group (group.group)}
          <div class="{card} min-w-0 p-3">
            <h3 class="flex items-baseline justify-between gap-2 text-sm font-semibold">
              {t(group.title)}
              <span class="text-fg-muted font-mono text-xs font-normal">{group.checks.length}</span>
            </h3>
            <p class="text-fg-muted mt-0.5 mb-2 text-xs">{t(group.blurb)}</p>
            <ul class="space-y-1.5">
              {#each group.checks as check (check.id)}
                <li class="text-xs">
                  <span class="block">{check.title}</span>
                  <span class="text-fg-muted block font-mono text-[11px] break-all">
                    {check.id}{#if check.dependsOn?.length}&nbsp;· {d('page.needs', {
                        checks: check.dependsOn.join(', ')
                      })}{/if}
                  </span>
                </li>
              {/each}
            </ul>
          </div>
        {/each}
      </div>
      <ul class="points">
        <li>
          <Doc key="diagnostics.aCheckIdTitleGroup" />
          <ul>
            <li><Doc key="diagnostics.oneFilePerGroupIn" /></li>
            <li><Doc key="diagnostics.checksIndexTsSetsThe" /></li>
          </ul>
        </li>
        <li>
          <Doc key="diagnostics.diagnosticsContextConfigurationDiscoveryDocumentsEndpoints" />
        </li>
        <li>
          <Doc key="diagnostics.resultsTheRawHttpExchangesPlus" />
        </li>
        <li>
          <Doc key="diagnostics.mutatingChecksChangeTheServer" />
        </li>
        <li>
          <Doc key="diagnostics.fakeCodeProbeTheCORS" />
          <ul>
            <li>{d('diagnostics.noReadableResponseCORSProblem')}</li>
            <li><Doc key="diagnostics.invalidClientClientRegistrationProblem" /></li>
            <li><Doc key="diagnostics.invalidGrantHealthy" /></li>
          </ul>
        </li>
      </ul>
      {@render files([
        'diagnostics/checks/*.ts',
        'diagnostics/runner.ts',
        'diagnostics/types.ts',
        'diagnostics/remediation.ts',
        'diagnostics/groups.ts',
        'diagnostics/filter.ts',
        'routes/diagnostics/+page.svelte'
      ])}
    </section>

    <section id="container">
      <h2>{d('container.theContainer')}</h2>
      <ul class="points">
        <li>
          <Doc key="container.twoStageBuildNodeBuilds" />
        </li>
        <li>
          <Doc key="container.noConfigurationBakedInRender" />
        </li>
        <li>
          <Doc key="container.startupScripts" />
          <ul>
            <li>
              <Doc key="container.40SwissConfigShWrites" />
            </li>
            <li>
              <Doc key="container.41SwissSecurityHeadersSh" />
            </li>
            <li>
              <Doc key="container.42SwissEnvironmentsShServes" />
            </li>
          </ul>
        </li>
        <li>
          <Doc key="container.badInputAControlCharacter" />
        </li>
        <li>
          <Doc key="container.frameANCESTORSForALaunch" />
          <ul>
            <li>{d('container.defaultSwissItselfAndThe')}</li>
            <li>
              <Doc key="container.spaceSeparatedSelfAndNone" />
            </li>
            <li>{d('container.aLaunchThatOpensSwiss')}</li>
            <li>
              <Doc key="container.chromiumBasedBrowsersRefuseA" />
            </li>
            <li>{d('container.theConfigScreenShowsThe')}</li>
          </ul>
        </li>
        <li>
          <Doc key="container.deploymentEnvironments" />
          <ul>
            <li>
              <Doc key="container.mountAFileInThe" />
            </li>
            <li><Doc key="container.servedAtSwissEnvironmentsJson" /></li>
            <li>{d('container.itsEnvironmentsAppearBesideDefault')}</li>
            <li><Doc key="container.defaultEnvironmentPicksWhereAFirst" /></li>
            <li>{d('container.anEnvironmentMayCarryA')}</li>
            <li>
              {d('container.theScriptRefusesADirectory')}
            </li>
            <li>{d('container.noFileNginxAnswers404')}</li>
            <li>{d('container.servedToAnyoneWhoCan')}</li>
            <li>
              <Doc key="container.withoutFileMountsFROMThis" />
            </li>
          </ul>
        </li>
        <li>
          <Doc key="container.translations" />
          <ul>
            <li>
              <Doc key="container.oneFilePerLanguageAt" />
            </li>
            <li>
              <Doc key="container.toUseYourOwnMount" />
            </li>
            <li>{d('container.aMissingFileOrMessage')}</li>
          </ul>
        </li>
      </ul>
      {@render files([
        'Dockerfile',
        'static/locales/',
        'docker/nginx.conf',
        'docker/docker-entrypoint.d/',
        'environments/deployment.ts',
        'docker/security-headers.conf.template',
        'config/env.template.json',
        'compose.yaml'
      ])}
    </section>

    <p class="part">{d('intro.workingOnSwiss')}</p>

    <section id="setup">
      <h2>{d('setup.setUp')}</h2>
      <p>{d('setup.youNeedNode2217')}</p>
      <pre><code
          >cp .env.example .env
npm install
npm run dev</code
        ></pre>
      <ul class="points">
        <li>
          <Doc key="setup.port4200IsFixedClient" />
        </li>
        <li>
          <Doc key="setup.npmRunDevRendersEnv" />
        </li>
        <li>
          <Doc key="setup.useHttpLocalhostNotHttp" />
        </li>
      </ul>
      <h3>{d('setup.serversToTestAgainst')}</h3>
      <ul class="points">
        <li>
          <Doc key="setup.defaultsInEnvExample" />
          <ul>
            <li><Doc key="setup.smartAuthorizationServerHttpLocalhost" /></li>
            <li><Doc key="setup.fhirServerItProtectsHttp" /></li>
            <li>
              <Doc key="setup.publicClientSwissRedirectURI" />
            </li>
          </ul>
        </li>
        <li>
          <Doc key="setup.publicSMARTSandboxAcceptsAny" />
        </li>
      </ul>
    </section>

    <section id="commands">
      <h2>{d('commands.commands')}</h2>
      <div class="border-border mt-4 overflow-x-auto rounded-lg border">
        <table class="w-full min-w-160 text-sm">
          <thead class="bg-surface text-fg-muted text-left text-[11px] tracking-wider uppercase">
            <tr>
              <th class="px-3 py-2 font-semibold">{d('commands.command')}</th>
              <th class="px-3 py-2 font-semibold">{d('commands.whatItDoes')}</th>
            </tr>
          </thead>
          <tbody>
            {#each commands as row (row.cmd)}
              <tr class="border-border border-t align-top">
                <td class="px-3 py-2 font-mono text-xs break-all">{row.cmd}</td>
                <td class="px-3 py-2">{d(row.what)}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
      <ul class="points">
        <li>
          {d('commands.ciRunsLintTypeCheck')}
        </li>
        <li><Doc key="commands.firstEndToEndRun" /></li>
        <li>
          <Doc key="commands.playwrightReusesAServerOn" />
        </li>
        <li>
          <Doc key="commands.leaveCFFIXEDUSERHOMEIn" />
        </li>
      </ul>
    </section>

    <section id="source">
      <h2>{d('source.readingTheSource')}</h2>
      <ul class="points">
        <li><Doc key="source.staticSvelteKitAppOnlyRuntime" /></li>
        <li>
          <Doc key="source.pagesInSrcRoutesThe" />
        </li>
        <li><Doc key="source.unitTestsBesideTheCode" /></li>
      </ul>
      <div class="border-border mt-4 overflow-x-auto rounded-lg border">
        <table class="w-full min-w-160 text-sm">
          <thead class="bg-surface text-fg-muted text-left text-[11px] tracking-wider uppercase">
            <tr>
              <th class="px-3 py-2 font-semibold">{d('source.directory')}</th>
              <th class="px-3 py-2 font-semibold">{d('source.whatItOwns')}</th>
              <th class="px-3 py-2 font-semibold">{d('source.startWith')}</th>
            </tr>
          </thead>
          <tbody>
            {#each sourceMap as row (row.dir)}
              <tr class="border-border border-t align-top">
                <td class="text-primary px-3 py-2 font-mono text-xs whitespace-nowrap">
                  {row.dir}
                </td>
                <td class="px-3 py-2">{d(row.owns)}</td>
                <td class="px-3 py-2 font-mono text-xs">
                  {#each row.start as file (file)}<span class="block">{file}</span>{/each}
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
      <ul class="points">
        <li>
          <Doc key="source.outsideSrc" />
          <ul>
            <li><Doc key="source.dockerDockerfileTheImage" /></li>
            <li><Doc key="source.configEnvTemplateJsonSettings" /></li>
            <li><Doc key="source.scriptsRenderConfigMjsRenders" /></li>
            <li><Doc key="source.githubWorkflowsCIAndRelease" /></li>
            <li><Doc key="source.doAppYamlTheHosted" /></li>
          </ul>
        </li>
      </ul>
    </section>

    <section id="conventions">
      <h2>{d('conventions.conventions')}</h2>
      <ul class="points">
        <li>
          <Doc key="conventions.storesAreClassesPrivateState" />
        </li>
        <li>
          <Doc key="conventions.injectDependenciesRequestFunctionsTake" />
        </li>
        <li>
          <Doc key="conventions.uiTextUseTheUsers" />
        </li>
        <li>
          <Doc key="conventions.languagesInterfaceTextComesFrom" />
        </li>
      </ul>
    </section>

    <section id="testing">
      <h2>{d('testing.testing')}</h2>
      <h3>{d('testing.unitTests')}</h3>
      <ul class="points">
        <li>{d('testing.vitestInNodeNoDOM')}</li>
        <li>
          <Doc key="testing.fakeFetchImplAnswerExpectedURLs" />
        </li>
        <li>
          <Doc key="testing.checksHandBuildADiagnosticsContext" />
        </li>
      </ul>
      <h3>{d('testing.endToEndTests')}</h3>
      <p>
        <Doc key="testing.playwrightChromiumAndFirefoxOn" />
      </p>
      <div class="border-border mt-3 overflow-x-auto rounded-lg border">
        <table class="w-full min-w-160 text-sm">
          <thead class="bg-surface text-fg-muted text-left text-[11px] tracking-wider uppercase">
            <tr>
              <th class="px-3 py-2 font-semibold">{d('testing.fixture')}</th>
              <th class="px-3 py-2 font-semibold">{d('testing.whatItDoes')}</th>
            </tr>
          </thead>
          <tbody>
            {#each fixtures as row (row.name)}
              <tr class="border-border border-t align-top">
                <td class="text-primary px-3 py-2 font-mono text-xs whitespace-nowrap">
                  {row.name}
                </td>
                <td class="px-3 py-2">{d(row.what)}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
      <ul class="points">
        <li>
          <Doc key="testing.mostSpecsSeedASession" />
        </li>
        <li><Doc key="testing.openTokenPanelsDetailsBefore" /></li>
        <li>
          <Doc key="testing.phoneViewportTestUseViewport" />
        </li>
        <li>
          <strong><code>e2e/security.spec.ts</code>:</strong>
          <ul>
            <li><Doc key="testing.noCredentialInAURL" /></li>
            <li><Doc key="testing.noLinkFromADiscovered" /></li>
            <li>{d('testing.noMarkupInjectedByAn')}</li>
          </ul>
        </li>
      </ul>
      <h3 id="conformance">{d('testing.conformanceRuns')}</h3>
      <ul class="points">
        <li>
          <Doc key="testing.dockerSuitesInConformanceOwn" />
        </li>
        <li>{d('testing.swissIsSetUpBy')}</li>
        <li>
          <Doc key="testing.openIDConnectRPSuiteOne" />
        </li>
        <li>
          <Doc key="testing.smartClientSuitePublicConfidential" />
        </li>
        <li>
          <Doc key="testing.negativeTestsJudgedOnSwisss" />
        </li>
        <li>
          <Doc key="testing.conformanceExpectationsExpectedOutcomeFinding" />
        </li>
        <li>
          <Doc key="testing.fhirBaseSwissItselfFor" />
        </li>
        <li>
          <Doc key="testing.securityScanScriptsSecurityScan" />
        </li>
        <li>
          <Doc key="testing.reportsConformanceResultsGitIgnored" />
        </li>
      </ul>
    </section>

    <section id="changes">
      <h2>{d('changes.makingChanges')}</h2>
      <div class="mt-4 grid gap-3 md:grid-cols-2" data-testid="recipes">
        <div class="{card} p-4">
          <h3 class="text-sm font-semibold">{d('changes.addADiagnosticCheck')}</h3>
          <ol class="steps">
            <li>
              <Doc key="changes.writeACheckInDiagnostics" />
            </li>
            <li>{d('changes.appendItToTheFiles')}</li>
            <li>
              <Doc key="changes.dependsOnForAPrerequisiteCheck" />
            </li>
            <li>
              <Doc key="changes.requestViaProbeWithCtx" />
            </li>
            <li>
              <Doc key="changes.fixItTextREMEDIATIONSIn" />
            </li>
            <li>{d('changes.unitTestWithAHand')}</li>
          </ol>
        </div>
        <div class="{card} p-4">
          <h3 class="text-sm font-semibold">{d('changes.addASetting')}</h3>
          <ol class="steps">
            <li>
              <Doc key="changes.keyInAppConfigConfigTypes" />
            </li>
            <li>
              <Doc key="changes.rowInFIELDSConfigFields" />
            </li>
            <li>
              <Doc key="changes.fromEnvSetEnvKeyAdd" />
            </li>
            <li><Doc key="changes.runDockerTestEntrypointsSh" /></li>
          </ol>
        </div>
        <div class="{card} p-4">
          <h3 class="text-sm font-semibold">{d('changes.explainAClaimOrHeader')}</h3>
          <ol class="steps">
            <li>
              <Doc key="changes.addToDEFINITIONSOrHEADER" />
            </li>
            <li>
              <Doc key="changes.giveAOneSentenceSummary" />
            </li>
          </ol>
        </div>
        <div class="{card} p-4">
          <h3 class="text-sm font-semibold">{d('changes.testASignInScenario')}</h3>
          <ol class="steps">
            <li><Doc key="changes.addACaseToE2e" /></li>
            <li>
              <Doc key="changes.setStubOptionsWrongNonce" />
            </li>
            <li>{d('changes.assertOnWhatSwissShows')}</li>
          </ol>
        </div>
        <div class="{card} p-4">
          <h3 class="text-sm font-semibold">{d('changes.addAPage')}</h3>
          <ol class="steps">
            <li>
              <Doc key="changes.createSrcRoutesNamePage" />
            </li>
            <li>{d('changes.theLayoutSuppliesNavExchange')}</li>
            <li><Doc key="changes.addItToE2eResponsive" /></li>
          </ol>
        </div>
        <div class="{card} p-4">
          <h3 class="text-sm font-semibold">{d('changes.addOrTranslateText')}</h3>
          <ol class="steps">
            <li>
              <Doc key="changes.addAKeyToI18n" />
            </li>
            <li>
              <Doc key="changes.callTKeyNameIn" />
            </li>
            <li>
              <Doc key="changes.translateItInStaticLocales" />
            </li>
            <li><Doc key="changes.thisPage" /></li>
            <li>
              <Doc key="changes.pickPseudoInTheLanguage" />
            </li>
            <li>{d('changes.at90TranslatedBrowsersThat')}</li>
          </ol>
        </div>
        <div class="{card} p-4">
          <h3 class="text-sm font-semibold">{d('changes.documentAFHIRServer')}</h3>
          <ol class="steps">
            <li><Doc key="changes.addAFolderOfIts" /></li>
            <li>{d('changes.linkItFromTheREADMEs')}</li>
          </ol>
        </div>
      </div>
    </section>

    <section id="rules">
      <h2>{d('rules.rulesTheCodeReliesOn')}</h2>
      <ul class="rules">
        <li>
          <Doc key="rules.everyRequestGoesThroughProbe" />
        </li>
        <li><Doc key="rules.noDiscoveryFromAnEffect" /></li>
        <li>
          <Doc key="rules.tokenDestinationSessionsConfigSnapshotFhirBaseUrl" />
        </li>
        <li>
          <Doc key="rules.beforeUsingDiagnosticsEndpointsRe" />
        </li>
        <li>
          <Doc key="rules.uRLsFromAServerOr" />
        </li>
        <li>
          <Doc key="rules.storageAndServerTextAre" />
        </li>
        <li>
          {d('rules.noSecretOnDiskOr')}
        </li>
        <li>{d('rules.checksReportNeverBlockOnly')}</li>
      </ul>
    </section>

    <section id="contributing">
      <h2>{d('contributing.changelogAndCommits')}</h2>
      <ul class="points">
        <li>
          <Doc key="contributing.changelogEachUserFacingChange" />
        </li>
        <li>
          <Doc key="contributing.commitsImperativeSubjectNamingThe" />
        </li>
        <li><Doc key="contributing.pullRequestsAgainstMainCI" /></li>
      </ul>
    </section>

    <section id="shipping">
      <h2>{d('shipping.releasing')}</h2>
      <ul class="points">
        <li>{d('shipping.aReleaseIsAVersion')}</li>
        <li>{d('shipping.nothingPublishesUntilFullCI')}</li>
        <li>{d('shipping.theHostedCopyThenUpdates')}</li>
      </ul>
      <pre><code>npm version 3.2.0 &amp;&amp; git push --follow-tags</code></pre>
      <ol class="steps">
        <li><Doc key="shipping.moveUnreleasedInCHANGELOGMd" /></li>
        <li>
          <Doc key="shipping.runTheCommandAboveIt" />
        </li>
      </ol>
      <Figure>
        <ReleasePipeline />
        {#snippet caption()}
          <Doc key="shipping.oneTagFourImageTags" />
        {/snippet}
      </Figure>
      <ul class="points">
        <li>
          <Doc key="shipping.registryOverviewGeneratedFromThe" />
        </li>
      </ul>
      {@render files([
        '.github/workflows/release.yml',
        '.github/workflows/ci.yml',
        '.github/workflows/dockerhub-readme.yml',
        'Dockerfile',
        '.do/app.yaml'
      ])}
    </section>
  </article>
</div>

<style>
  .hiw section {
    margin-top: 2.75rem;
    padding-top: 2.75rem;
    border-top: 1px solid var(--color-border);
    scroll-margin-top: 1rem;
  }
  .hiw .part + section {
    margin-top: 0.75rem;
    border-top: 0;
    padding-top: 0;
  }
  .hiw .part {
    margin-top: 3.5rem;
    padding-top: 1rem;
    border-top: 2px solid var(--color-primary);
    color: var(--color-primary);
    font-family: var(--font-mono);
    font-size: 0.75rem;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }
  .hiw section > h2 {
    margin-bottom: 0.5rem;
    font-size: 1.25rem;
    font-weight: 600;
    text-wrap: balance;
  }
  .hiw section > h3 {
    margin-top: 1.5rem;
    font-size: 1rem;
    font-weight: 600;
  }
  .hiw section > p {
    margin-top: 0.75rem;
  }
  .hiw :global(code) {
    font-family: var(--font-mono);
    font-size: 0.85em;
    background: var(--color-surface-2);
    border-radius: 0.25rem;
    padding: 0.05rem 0.3rem;
    overflow-wrap: anywhere;
  }
  .hiw pre {
    margin-top: 0.75rem;
    overflow-x: auto;
    border: 1px solid var(--color-border);
    border-radius: 0.5rem;
    background: var(--color-surface);
    padding: 0.75rem 1rem;
    font-size: 0.875rem;
  }
  .hiw pre :global(code) {
    background: none;
    padding: 0;
    font-size: inherit;
    overflow-wrap: normal;
    white-space: pre;
  }
  .swatch {
    display: inline-block;
    width: 0.9rem;
    height: 0.65rem;
    border-width: 1.5px;
    border-radius: 2px;
  }
  .dashed {
    display: inline-block;
    width: 1.4rem;
    border-top: 2px dashed var(--color-fg-muted);
  }
  .points {
    margin-top: 1rem;
    display: grid;
    gap: 0.6rem;
    font-size: 0.925rem;
    list-style: disc;
    padding-left: 1.25rem;
  }
  .points li::marker {
    color: var(--color-primary);
  }
  .points ul {
    margin-top: 0.3rem;
    display: grid;
    gap: 0.25rem;
    list-style: circle;
    padding-left: 1.25rem;
  }
  .steps {
    margin-top: 0.5rem;
    padding-left: 1.25rem;
    list-style: decimal;
    font-size: 0.875rem;
    display: grid;
    gap: 0.35rem;
  }
  .steps li::marker {
    color: var(--color-primary);
    font-family: var(--font-mono);
    font-size: 0.75rem;
  }
  .rules {
    margin-top: 0.75rem;
    display: grid;
    gap: 0.5rem;
    font-size: 0.875rem;
  }
  .rules li {
    position: relative;
    padding-left: 1.25rem;
  }
  .rules li::before {
    content: '';
    position: absolute;
    left: 0.2rem;
    top: 0.55em;
    width: 0.5rem;
    height: 0.5rem;
    border-radius: 2px;
    background: var(--color-primary);
  }
</style>
