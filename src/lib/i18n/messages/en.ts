/*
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
*/

import type { Message } from '../types';

/**
 * The English text, and the list of every message there is: a key exists
 * because it is here, and its `{placeholders}` are the parameters `t()` asks
 * for. Other languages are served files (../catalog.ts), which fall back to
 * this one message at a time; static/locales/en.json can reword it in place.
 *
 * Writing a message:
 * - One whole sentence per key. Gluing translated pieces together fixes the
 *   English word order, which other languages do not share.
 * - Text shown through `<Markdown inline>` may use `code`, **strong** and
 *   _em_; plain text may not.
 * - Plural forms take a `count`: `{ one: '…', other: '…' }`.
 * - Protocol words (`expires_in`, FHIR, OAuth) stay as they are in every
 *   language.
 */
export const en = {
  'nav.label': 'Main',
  'nav.config': 'Config',
  'nav.diagnostics': 'Diagnostics',
  'nav.launch': 'Launch',
  'nav.session': 'Session',
  'nav.fhir': 'FHIR API',
  'nav.language': 'Language',
  'nav.openMenu': 'Open menu',
  'nav.closeMenu': 'Close menu',

  'theme.toDark': 'Switch to dark theme',
  'theme.toLight': 'Switch to light theme',

  'language.label': 'Language: {name}',
  'language.notReady': 'not translated yet',
  'language.partly': '{percent}% translated',

  'footer.madeWith': 'Made with',
  'footer.by': 'by {name}',
  'footer.documentation': 'Swiss on FHIR Documentation',
  'footer.version': 'Version {version}',

  'copy.copy': 'Copy',
  'copy.done': 'Copied',

  'backToTop.label': 'Back to top',

  'environment.button': 'Environment: {name}',
  'environment.menu': 'Environments',
  'environment.fromDeployment': 'This deployment',
  'environment.fromBrowser': 'This browser',
  'environment.manage': 'Manage environments…',
  'environment.noSessions': 'no sessions',
  'environment.sessions': 'sessions: {types}',
  'launchType.standalone': 'Standalone',
  'launchType.ehr': 'EHR',
  'launchType.backendServices': 'Backend',

  'session.active': 'Active session',
  'session.expired': 'Session expired',
  'session.expiredHint':
    'The access token has passed its lifetime. Open the Session page to refresh it.',
  'session.expiresInHint': 'Expires in {time}',
  'session.openHint': 'Open the Session page',
  'session.expiresIn': 'Expires in `{time}`',
  'session.expiredAgo': 'Access token expired `{time}` ago',
  'session.lifetimeUnknown':
    'Lifetime unknown — the server sent no `expires_in` and the access token is not a JWT with an `exp` claim.',
  'session.clockSkew': '· clock skew {seconds}s between the server’s `exp` and its `expires_in`',

  'duration.days': '{days}d {hours}h',
  'duration.hours': '{hours}h {minutes}m',
  'duration.minutes': '{minutes}m {seconds}s',
  'duration.seconds': '{seconds}s',

  'log.title': 'Exchange log',
  'log.failed': { one: '{count} failed', other: '{count} failed' },
  'log.download': 'Download',
  'log.clear': 'Clear',
  'log.empty': 'No requests yet. Run Diagnostics or send a FHIR query.',
  'log.kept':
    'Newest first. The latest {perTab} are kept in each browser tab, and {total} across all of them.',
  'log.atCapacity': 'The oldest entries are being dropped.',
  'log.notSaved':
    'Could not be saved ({reason}), so the log lasts for this page view only. Download it before reloading.',
  'log.saved':
    'Survives a reload and the OAuth redirect. **Only the redacted form is stored**; turning redaction off affects only this view and downloads.',
  'log.storageBlocked':
    'This browser blocks storage here, so the log lasts for this page view only.',
  'log.includeSecrets': 'Include secrets in downloads',
  'log.includeSecretsWarning': '— the file will contain live tokens in plaintext',
  'log.redactionOff':
    'Redaction is off in Testing options, so this view shows unmasked credentials.',
  'log.environment': 'Environment',
  'log.environmentCurrent': 'Current ({name})',
  'log.environmentAll': 'All environments',
  'log.search': 'Search the exchange log',
  'log.searchPlaceholder': 'Search by URL, method, status or what made the request',
  'log.show': 'Show:',
  'log.showStatus': 'Show {status} responses',
  'log.hideStatus': 'Hide {status} responses',
  'log.showing': 'Showing {shown} of {total}',
  'log.showAll': 'Show all',
  'log.noMatches': 'No requests match the search or the statuses shown.',
  'log.copyCurl': 'Copy as curl',
  'log.redacted': 'Redacted: {names}',
  'log.likelyCause': 'Likely cause: {cause} ({confidence})',
  'log.requestHeaders': 'Request headers',
  'log.requestBody': 'Request body',
  'log.responseBody': 'Response body',
  'log.none': '(none)',

  // The Session page
  'session.summaryFhirBase': 'FHIR base',
  'session.summaryIssuer': 'Authorization server',
  'session.summaryClientId': 'Client ID',
  'context.fromTokenResponse': 'from the token response (authoritative)',
  'context.fromIdToken': 'from an ID token claim (see the ID token panel for whether it verified)',
  'context.fromAccessToken':
    'from an access token claim — non-normative, since the access token is opaque to clients by spec',
  'context.notProvided': 'not provided',
  'session.title': 'Session',
  'session.updating': 'Updating the session',
  'session.intro': 'Inspect the tokens, launch context and granted scopes for the current session.',
  'session.configNotLoaded': 'Runtime configuration could not be loaded',
  'session.onDefaults': 'Running on built-in defaults. [Open Configuration](config).',
  'session.nonConforming': 'The token response did not conform',
  'session.spentTitle': 'This refresh token was already used by another tab',
  'session.spentBody':
    'Sending it again may make the server revoke the whole token family, the other tab’s included. Reload the tokens that tab stored, or send this one to test reuse detection.',
  'session.noNewerTokens':
    'Storage holds no newer tokens for this tab: session storage is per tab.',
  'session.reloaded': 'Reloaded the tokens from storage.',
  'session.reloadTokens': 'Reload tokens from storage',
  'session.sendAnyway': 'Send anyway (tests reuse detection)',
  'session.noErrorDescription': 'No description was provided.',
  'session.staleTitle': 'These tokens were issued under different settings',
  'session.staleFields': 'Changed since the launch: {fields}.',
  'session.staleConfig':
    'The authorization configuration has changed since these tokens were issued.',
  'session.staleNote': 'The tokens are still shown, but no longer match the Configuration page.',
  'session.secretWithheld':
    'Refresh and Revoke will not send the configured client secret: it belongs to another authorization server or client.',
  'session.none': 'No active session',
  'session.noToken': 'No access token yet.',
  'session.otherSlotHolds': 'Another launch type holds tokens for this environment; pick it above.',
  'session.startLaunch': 'Start a launch',
  'session.checkConfig': 'Check the configuration first',
  'session.lifetime': 'Access token lifetime',
  'session.working': 'Working…',
  'session.refreshNow': 'Refresh now',
  'session.revoke': 'Revoke',
  'session.discarded': 'Local tokens discarded.',
  'session.discard': 'Discard locally',
  'session.narrowScope': 'Request a narrower scope on refresh',
  'session.narrowScopeHelp':
    'Checks that the server narrows the scope instead of re-issuing everything.',
  'session.noRefreshToken':
    'No refresh token, so “Refresh now” will fail. It needs the `offline_access` scope and the Refresh Token flow enabled for your client.',
  'session.logOut': 'Log out at the identity provider',
  'context.title': 'Launch context',
  'context.subtitle': 'Where each value came from.',
  'context.none': 'No launch context returned. Expected unless you requested a `launch` scope.',
  'context.fhirUser': 'fhirUser resolves to',
  'context.fhirUserType':
    '`{type}` is outside the resource types SMART permits for fhirUser (Patient, Practitioner, PractitionerRole, RelatedPerson, Person).',
  'context.fhirUserOrigin':
    'Points at another origin than your FHIR base, so fetching it is likely CORS-blocked.',
  'context.extras': 'Additional parameters returned by your server',
  'scopes.title': 'Granted vs Requested Scopes',
  'scopes.subtitle': 'What you actually hold.',
  'tokens.title': 'Tokens',
  'glossary.title': 'Glossary',
  'tokens.access': 'Access token',
  'tokens.id': 'ID token',
  'tokens.refresh': 'Refresh token',
  'tokens.accessJwt':
    'A JWT, so its claims are shown. Clients should treat access tokens as opaque, so do not rely on them.',
  'tokens.accessOpaque': 'Opaque, as the specification expects. Nothing to decode.',
  'tokens.refreshNote': 'Long-lived and sensitive: it mints new access tokens without the user.',
  'session.effectiveConfig': 'Effective configuration',
  'session.effectiveConfigNote': 'What a launch would use right now.',
  'session.edit': 'Edit',
  'common.redirectUri': 'Redirect URI',
  'session.derived': 'derived',
  'session.scopes': 'Scopes',
  'session.overridden': {
    one: '{count} setting overridden in this browser.',
    other: '{count} settings overridden in this browser.'
  },
  'context.conflict': 'Conflicting value `{value}` {source}. Two sources disagree: a server bug.',
  'idToken.none': 'No ID token was issued. That needs the openid scope.',
  'idToken.unchecked':
    'This token was not checked at sign-in (it predates that check). Its claims are shown as sent, not as trusted.',
  'idToken.verifiedAtSignIn':
    'Signature, issuer, audience, expiry and nonce were checked at sign-in and held up.',
  'idToken.verifiedAtRefresh':
    'Signature, issuer, audience, expiry and subject were checked at the last refresh and held up.',
  'idToken.otherKeySet':
    'The keys came from {keySet}; the preferred jwks_uri ({skipped}) did not answer.',
  'idToken.failedAtSignIn':
    'Checked at sign-in and NOT verified: {findings} The claims below are shown as sent, not as trusted.',
  'idToken.failedAtRefresh':
    'Checked at the last refresh and NOT verified: {findings} The claims below are shown as sent, not as trusted.',
  'launchMode.ehr': 'EHR launch',
  'launchMode.backend': 'Backend services',
  'session.slots': 'Session shown',
  'session.slotHolds': '(holds tokens)',
  'session.slotEmpty': '(empty)',
  'tokens.notPresent': 'not present',
  'common.reveal': 'Reveal',
  'common.hide': 'Hide',
  'tokens.header': 'Header',
  'tokens.claims': 'Claims',
  'scopes.reduced': 'You hold fewer permissions than you asked for.',
  'scopes.grantedRewritten': 'Everything you asked for was granted, with some scopes rewritten.',
  'scopes.granted': 'Everything you asked for was granted.',
  'scopes.fromAccessToken':
    'The token response has no `scope`, so these are read from the access token’s own `scope` claim. SMART Backend Services requires `scope` in the response.',
  'scopes.implied':
    'Neither the token response nor the access token states a scope. RFC 6749 reads that as “granted exactly as requested”, shown here unconfirmed; a 403 from the FHIR server suggests otherwise.',
  'scopes.dropped': 'Not granted ({number})',
  'scopes.droppedNote': 'Not configured for this client, declined by the user, or not supported.',
  'scopes.narrowed': 'Narrowed ({number})',
  'scopes.narrowedNote': 'A real reduction in permission, not just a rewrite.',
  'scopes.covered': 'Granted by a broader scope ({number})',
  'scopes.coveredNote':
    'The server combined these into a wider grant. You hold at least what you asked for.',
  'scopes.rewritten': 'Rewritten ({number})',
  'scopes.rewrittenNote':
    'Same permission, different syntax: SMART 1.0 scopes normalised to 2.0. Not a reduction.',
  'scopes.added': 'Added by the server ({number})',
  'scopes.unchanged': 'Granted as requested ({number})',
  'glossary.claim': 'Claim',
  'glossary.headerParameter': 'Header parameter',
  'glossary.headerParameters': 'Header parameters',
  'glossary.intro':
    'What the claims and header parameters in a token mean, from the specifications that define them.',
  'common.close': 'Close',
  'glossary.custom':
    "Its meaning is whatever your server gives it; check your server's documentation.",
  'glossary.search': 'Search claims and header parameters',
  'glossary.searchPlaceholder': 'Search by name or meaning',
  'glossary.list': 'Claims and header parameters',
  'glossary.noMatch': 'No pre-defined claims or header parameters match “{query}”.',
  'glossary.notListed': "Anything that isn't listed here is shown as: {text}",
  'tree.copySubtree': 'Copy this subtree',
  'tree.empty': 'empty',
  'tree.copyElement': 'Copy this element',
  'tree.copy': 'copy',
  'tree.copied': 'copied',

  // Small pieces used in several places
  'source.runtime': 'from .env',
  'source.environment': 'from deployment',
  'source.override': 'edited here',
  'source.defaultTitle': 'Built-in default; neither .env nor a live edit set this.',
  'source.runtimeTitle': 'Supplied by the deployment, via .env -> static/swiss-env.json.',
  'source.environmentTitle':
    'Supplied by this environment in the deployment file, swiss-environments.json.',
  'source.overrideTitle':
    'Overridden live in this browser, stored in localStorage. Reset to fall back to the deployment value or the default.',
  'source.default': 'default',
  'common.clearSearch': 'Clear search',
  'common.switchTo': 'Switch to {name}',
  'common.showList': 'Show {list}',

  // Settings (config/fields.ts)
  'field.fhirBaseUrl.label': 'FHIR base URL',
  'field.fhirBaseUrl.help':
    'The FHIR server to query. Also sent as the SMART `aud` parameter on the authorize request.',
  'field.authIssuer.label': 'Authorization server (issuer)',
  'field.authIssuer.help':
    'Base URL of the OAuth2/OIDC server. Discovery reads /.well-known/openid-configuration from here.',
  'field.clientId.label': 'Client ID',
  'field.clientId.help': 'Must match the client registered with your authorization server.',
  'field.clientSecret.label': 'Client secret',
  'field.clientSecret.help':
    'Leave empty for a public client. Swiss always uses PKCE, so a browser app does not need a secret. A secret here is readable by anyone who opens devtools.',
  'field.scopes.label': 'Requested scopes',
  'field.scopes.help':
    'Space-delimited. SMART 1.0 (patient/*.read) and 2.0 (patient/*.rs) syntax are both accepted.',
  'field.clientAuthMethod.label': 'Client authentication',
  'field.clientAuthMethod.help':
    'How to present credentials at the token endpoint. Auto-selected from the server’s advertised methods; override to test a specific one.',
  'field.clientAuthMethod.none.label': 'Public (PKCE only)',
  'field.clientAuthMethod.none.help': 'Recommended for a browser app.',
  'field.clientAuthMethod.basic.label': 'HTTP Basic',
  'field.clientAuthMethod.basic.help': 'RFC 6749 preference for confidential clients.',
  'field.clientAuthMethod.body.label': 'Request body',
  'field.clientAuthMethod.body.help': 'client_secret as a form parameter, as Swiss 2.x did.',
  'field.clientAuthMethod.privateKeyJwt.label': 'Signed JWT (private_key_jwt)',
  'field.clientAuthMethod.privateKeyJwt.help':
    'A client assertion signed with this environment’s Backend Services key, which SMART calls a confidential asymmetric client. No secret.',
  'field.audMode.label': 'aud parameter',
  'field.audMode.help':
    'SMART requires `aud` to match the FHIR base, but servers disagree about trailing slashes and some reject an aud they do not recognise.',
  'field.audMode.exact.label': 'Exactly as configured',
  'field.audMode.trailingSlash.label': 'With a trailing slash',
  'field.audMode.noTrailingSlash.label': 'Without a trailing slash',
  'field.audMode.omit.label': 'Omit it entirely',
  'field.audMode.omit.help': 'Non-conformant; useful to confirm your server requires it.',
  'field.scopeSyntax.label': 'Scope syntax',
  'field.scopeSyntax.help':
    'Which SMART scope syntax the picker offers. Auto follows the server’s advertised permission-v1/permission-v2 capability.',
  'field.scopeSyntax.auto.label': 'Auto (from capabilities)',
  'field.scopeSyntax.v1.label': 'SMART 1.0 (.read / .write)',
  'field.scopeSyntax.v2.label': 'SMART 2.0 (.rs / .cruds)',
  'field.tokenStorage.label': 'Token storage',
  'field.tokenStorage.help':
    'Session storage survives reloads and the OAuth redirect but disappears when the tab is closed. Local storage survives a browser restart, leaving tokens on disk.',
  'field.tokenStorage.session.label': 'Session storage (recommended)',
  'field.tokenStorage.local.label': 'Local storage',
  'field.tokenStorage.local.help': 'Survives restarts; tokens persist on disk.',
  'field.tokenStorage.memory.label': 'Memory only',
  'field.tokenStorage.memory.help': 'Safest, but a reload loses the session.',
  'field.redactSecrets.label': 'Redact secrets in logs',
  'field.redactSecrets.help':
    'Masks the client secret, code verifier, refresh token and Authorization headers in the exchange log and diagnostics exports, so a report is safe to paste into an issue.',
  'field.defaultLaunchType.label': 'Default launch type',
  'field.defaultLaunchType.help':
    'Which launch the Launch page opens with for this environment, and which client settings show here. All three stay available on the Launch page.',
  'field.defaultLaunchType.standalone.label': 'Standalone launch',
  'field.defaultLaunchType.ehr.label': 'EHR launch',
  'field.defaultLaunchType.backendServices.label': 'Backend services',
  'field.backendClientId.label': 'Backend Services client ID',
  'field.backendClientId.help':
    'The client registered for Backend Services, often a different one from the sign-in client. Leave empty to use the sign-in client ID.',
  'field.backendScopes.label': 'Backend Services scopes',
  'field.backendScopes.help':
    'Space-delimited system scopes, such as system/Patient.rs. Leave empty to translate the sign-in scopes into system scopes.',

  // The Config page
  'config.invalid': 'Invalid value',
  'config.inAppOnly': 'in-app only',
  'config.authCriticalHint': 'Changing this invalidates an existing session.',
  'config.authCritical': '· auth-critical',
  'config.enabled': 'Enabled',
  'config.disabled': 'Disabled',
  'config.secretPlaceholder': 'empty = public client (recommended)',
  'config.remember': 'Remember on this browser',
  'config.rememberNote':
    '(otherwise the secret is kept only for this tab and cleared when it closes)',
  'config.resetToEnv': 'Reset to .env value',
  'config.resetToDeployment': 'Reset to deployment value',
  'config.resetToDefault': 'Reset to default',
  'config.resetCard': 'Reset All',
  'config.title': 'Configuration',
  'config.intro':
    'The Default environment starts from `.env`. Edits here are stored in this browser, over each environment’s own values; they never change `.env`.',
  'config.fileProblems': "The deployment's environments file has problems",
  'config.translationProblems': 'Some translations could not be used',
  'config.translationProblemsNote': 'Those messages are shown in English.',
  'config.translationProblemsMore': {
    one: '{count} more problem.',
    other: '{count} more problems.'
  },
  'config.filePlaintext': "The deployment's environments file is served in plaintext",
  'config.runtimeNotLoaded':
    "The Default environment's runtime configuration file could not be loaded",
  'config.runtimeNotLoadedNote':
    'Swiss is using its built-in defaults, not the deployment’s `.env`. You can still set everything below.',
  'config.launchOverride': 'FHIR base URL overridden by an EHR launch',
  'config.editing': 'Editing: {name}',
  'config.serversNote':
    'The servers this environment talks to, and which launch the Launch page opens with.',
  'config.resetServers': 'Reset all server settings',
  'config.resetServersTitle':
    'Return every server setting edited here to the environment’s own value',
  'config.signIn': 'User sign-in (standalone and EHR)',
  'config.signInNote':
    'The client a user signs in with. Client authentication and aud variants are under Testing options.',
  'config.resetSignIn': 'Reset all user sign-in settings',
  'config.resetSignInTitle':
    'Return every user sign-in setting edited here to the environment’s own value',
  'config.backend': 'Backend Services',
  'config.backendNote': 'Client credentials with a signed JWT assertion, no user.',
  'config.resetBackend': 'Reset all Backend Services settings',
  'config.resetBackendTitle':
    'Return every Backend Services setting edited here to the environment’s own value',
  'config.noKey': 'No signing key yet for this environment.',
  'config.manageKey': '[Manage it on the Launch page](launch).',
  'config.redirectNote': 'Derived from the current origin; not configurable.',
  'config.redirectHelp':
    'Register this exact string with your client. Callbacks to `/`, `/index.html` or any path carrying `code` are also handled.',
  'config.frames': 'Swiss FRAME_ANCESTOR Setting',
  'config.framesNote': 'Configured at deployment time. Cannot be set in the UI.',
  'config.framesUnknown': 'Unknown: `/swiss-env.json` could not be fetched.',
  'config.framesNone':
    'This server sends no `frame-ancestors`, so any site may show Swiss in a frame.',
  'config.framesDev': 'Expected from the development server. The container always sends one.',
  'config.framesNobody': 'No site may show Swiss in a frame, not even Swiss itself.',
  'config.framesSelf':
    'Only Swiss itself. An EHR that embeds apps is refused; a launch in a new tab still works.',
  'config.framesHelp': 'To change it, see the [Container documentation](docs).',
  'config.testing': 'Testing options',
  'config.testingNote': 'In-app only. Per-experiment, not per-deployment.',
  'config.resetTesting': 'Reset all testing options',
  'config.resetTestingTitle': 'Return every testing option changed here to its default',
  'config.warnings': 'Heads Up on your Setup',
  'config.warningsNote': "Swiss will still run, here's a couple things to keep in mind",
  'config.ignored': 'Ignored settings',
  'config.ignoredNote': 'Recognised and not used. Your .env does not need changing.',
  'config.fingerprint': 'Session fingerprint',
  'config.fingerprintNote': 'Identifies the auth-critical settings in effect.',
  'config.fingerprintHelp':
    'Stored with a session, so Swiss can warn when tokens were issued under different settings. The client secret counts only as set or not set.',
  'config.fileCarriesSecrets':
    'It carries client secrets, and `/swiss-environments.json` is readable by anyone who can reach this Swiss. Only ship these on a network you control.',
  'config.fileCarriesKeys':
    'It carries private keys, and `/swiss-environments.json` is readable by anyone who can reach this Swiss. Only ship these on a network you control.',
  'config.fileCarriesBoth':
    'It carries client secrets and private keys, and `/swiss-environments.json` is readable by anyone who can reach this Swiss. Only ship these on a network you control.',
  'config.launchOverrideNote': 'Using `{used}` from the EHR’s `iss`. Not saved.',
  'config.launchOverrideInstead':
    'Using `{used}` from the EHR’s `iss` instead of `{configured}`. Not saved.',
  'config.keyGenerated': 'Signing key: {alg}, generated {date}.',
  'config.keyImported': 'Signing key: {alg}, imported {date}.',
  'config.keyFromDeployment': 'Signing key: {alg}, from the deployment {date}.',
  'config.framesListed':
    'The sites listed may show Swiss in a frame, as an EHR that embeds apps does.',
  'config.framesSelfAndListed':
    'Swiss itself and the sites listed may show Swiss in a frame, as an EHR that embeds apps does.',

  // Environments, export and import
  'environments.fromFile': 'from the deployment file',
  'environments.fromBrowser': 'this browser',
  'environments.defaultName': 'New environment',
  'environments.made': 'Made and switched to “{name}”. Its settings are below.',
  'environments.copied':
    'Copied “{from}” to “{to}”. The client secret was copied for this tab only; sessions and keys were not copied.',
  'environments.deleted': 'Deleted “{name}”.',
  'environments.subtitle':
    "Each is a complete setup: server, clients, secret, scopes, options and sessions. This tab's environment is edited below.",
  'environments.name': 'Name',
  'environments.namePlaceholder': 'Staging',
  'environments.startFromCopy': 'Start from a copy of “{name}” instead of the built-in defaults',
  'environments.create': 'Create and switch',
  'common.cancel': 'Cancel',
  'environments.newName': 'New name',
  'environments.active': 'active in this tab',
  'environments.switch': 'Switch',
  'environments.rename': 'Rename',
  'environments.duplicate': 'Duplicate',
  'environments.reset': '“{name}” is back to its own values.',
  'environments.resetEdits': 'Reset edits',
  'environments.delete': 'Delete',
  'environments.confirmDelete':
    'Delete “{name}”? Its settings, client secret, sessions, Backend Services key and saved headers are removed from this browser. Tokens are discarded, not revoked.',
  'environments.deleteIt': 'Delete it',
  'environments.keepIt': 'Keep it',
  'files.title': 'Export and import',
  'files.resetEdits': "Reset this environment's edits ({number})",
  'files.export': 'Export',
  'files.exportNote':
    'Download all configured environments in one file, including any public JWKS. The private key is not included.',
  'files.downloadJson': 'Download JSON',
  'files.downloadEnvTitle': 'A .env describes one server, so this is the environment in use only.',
  'files.downloadEnv': 'Download “{name}” as .env',
  'files.includeSecrets': 'Include client secrets',
  'files.secretsWarning': 'The download will contain live client secrets in plaintext.',
  'files.import': 'Import',
  'files.importNote':
    'An environments file, which may carry a Backend Services private key. A single 3.1-style configuration or a `.env` applies to “{name}”. Choose, drop or paste a `.json` or `.env` file.',
  'files.choose': 'Choose an environments file',
  'files.notLoaded': 'That file was not loaded',
  'files.preview': 'Preview',
  'files.cannotImport': 'This cannot be imported',
  'files.single': {
    one: 'A single configuration with {count} setting, for “{name}”.',
    other: 'A single configuration with {count} settings, for “{name}”.'
  },
  'files.apply': 'Apply to {name}',
  'files.allOrNothing': 'Nothing is applied until every setting parses.',
  'files.replaces': '— replaces the environment of that name',
  'files.willBeNamed': '— will be named “{name}”',
  'files.carriesKey': 'carries a Backend Services key',
  'files.nameUsed': 'When a name is already used',
  'files.asCopy': 'Import as a copy',
  'files.replace': 'Replace it',
  'files.unchanged': 'No settings changed',
  'files.allMatch': 'Every value in it already matches the one in effect.',
  'files.nothingToApply': 'It has no settings Swiss can apply.',
  'files.withoutKey': '“{name}” was imported without its key',
  'files.refused': '“{name}” was not imported',
  'files.importCount': { one: 'Import {count} environment', other: 'Import {count} environments' },
  'files.applied': {
    one: 'Applied {count} setting to “{name}”.',
    other: 'Applied {count} settings to “{name}”.'
  },
  'files.alreadySet': {
    one: '{count} more already had the value given.',
    other: '{count} more already had the value given.'
  },
  'files.imported': 'Imported {names}. Switch to one with the picker in the nav.',
  'files.importedName': '“{name}”',
  'files.importedWithKey': '“{name}” with its key',
  'files.replacedName': '“{name}” (replaced)',
  'files.replacedWithKey': '“{name}” (replaced) with its key',

  // The Launch page
  'launchMode.standalone': 'Standalone launch',
  'launch.standaloneHelp': 'Swiss starts the flow itself.',
  'launch.ehrHelp': 'The EHR opens this page with ?iss= and ?launch=.',
  'launch.backendHelp':
    'Client credentials with a signed JWT assertion. No user, no launch context.',
  'launch.failed': 'Could not start the launch.',
  'launch.title': 'Launch',
  'launch.intro': 'Start a SMART authorization flow and inspect every parameter before it is sent.',
  'launch.noPkce': 'PKCE cannot be used on this origin',
  'launch.noPkceWhy':
    '`{origin}` is not a secure context, so `crypto.subtle` cannot compute the S256 challenge.',
  'launch.noPkceFix':
    'Use `http://localhost:4200` or HTTPS. `http://<lan-ip>` is _not_ a secure context.',
  'launch.inProgress': 'An authorization flow is already in progress',
  'launch.inProgressNote': 'Finish it, or cancel to discard its PKCE verifier and start over.',
  'launch.cancelPending': 'Cancel the pending flow',
  'launch.hasSession': 'You already have an active session',
  'launch.hasSessionNote':
    'Starting a new launch will replace it. [View the current session](session).',
  'launch.otherEnvironment': "This launch names another environment's server",
  'launch.otherEnvironmentNote':
    '`{iss}` is the FHIR base of “{name}”. Switch to launch with its client and settings.',
  'launch.switchTo': 'Switch to {name}',
  'launch.detected': 'EHR launch detected',
  'launch.detectedNote': 'Parameters supplied by the launching system.',
  'launch.issLabel': 'iss (FHIR base)',
  'launch.notProvided': '— not provided',
  'launch.badIss': 'The iss parameter is not an http(s) URL',
  'launch.badIssNote':
    '`{iss}` was ignored. Swiss only discovers from, and sends tokens to, http(s) URLs.',
  'launch.noIss': 'No iss parameter',
  'launch.noIssNote': 'An EHR launch needs `iss`, the FHIR base of the launching system.',
  'launch.noLaunch': 'No launch parameter',
  'launch.noLaunchNote':
    '`iss` came without `launch`. You can continue as a standalone launch against that FHIR base.',
  'launch.baseOverridden': 'FHIR base overridden for this session',
  'launch.baseOverriddenNote':
    'Using `{used}` from the launch instead of `{configured}`. Not saved.',
  'launch.otherServer': 'This launch is for a different server than your session',
  'launch.otherServerNote':
    'You are signed in for `{session}`; this launch names `{iss}`. Your token is not sent there.',
  'launch.secretTravels': 'Your client secret will be sent to this server',
  'launch.secretTravelsNote':
    'With `{method}` client authentication, the secret goes to the token endpoint `{iss}` advertises. Continue only if you trust this launch.',
  'launch.mode': 'Launch mode',
  'launch.makeDefault': 'Make this the default',
  'launch.register': 'Register Swiss with the EHR',
  'launch.registerNote': 'An EHR launch starts in the EHR, so it needs to know where Swiss is.',
  'launch.url': 'Launch URL',
  'launch.copyUrl': 'Copy launch URL',
  'launch.urlHelp': 'Give this to the EHR as the app’s launch URL. It adds `iss` and `launch`.',
  'launch.copyRedirect': 'Copy redirect URI',
  'launch.redirectHelp': 'Register this on the client, with the `launch` scope.',
  'launch.summary': 'Request summary',
  'launch.summaryNote': 'What Swiss will send.',
  'launch.authorizationEndpoint': 'Authorization endpoint',
  'launch.discovering': 'discovering…',
  'launch.notDiscovered': 'not discovered',
  'launch.omitted': '(omitted)',
  'launch.scopeAdjustment': 'Scope adjustment',
  'launch.verbatim': 'Send my scopes verbatim instead (tests the non-conforming case)',
  'launch.reading': 'Reading the discovery documents…',
  'launch.serverNoEndpoint': "The launch's server published no authorization endpoint",
  'launch.serverNoEndpointNote':
    'None of the discovery documents at `{iss}` name one, so this launch cannot start. An EHR launch only uses its own server’s endpoints.',
  'launch.issuerNotAsked':
    'The configured authorization server, `{issuer}`, was not asked instead, because this launch did not name it.',
  'launch.seeLog':
    'The exchange log shows each response. An unreachable server is usually CORS or a network problem.',
  'common.tryAgain': 'Try again',
  'launch.noEndpoint': 'No authorization endpoint was discovered',
  'launch.noEndpointNote':
    'None of the discovery documents name one, so a launch cannot start. [Run diagnostics](diagnostics) to see which were reachable, or check the FHIR base and authorization server on [Config](config).',
  'launch.failedTitle': 'Could not start the launch',
  'launch.starting': 'Starting…',
  'launch.start': 'Start launch',
  'launch.preview': 'Preview the URL',
  'launch.authorizationUrl': 'Authorization URL',
  'launch.copyAuthorizationUrl': 'Copy URL',
  'launch.previewReal':
    'A real launch, saved in this tab: open it _in this tab_ within 10 minutes.',
  'launch.previewTab':
    'It will not complete in another tab or browser (the PKCE verifier is in this tab).',
  'launch.previewAgain': 'Previewing again, or starting the launch, makes a new one.',
  'launch.opensIn': '{name} opens in {mode}.',

  // Backend Services
  'backend.generated':
    'Generated a {alg} key pair. Register the public JWKS below with your authorization server.',
  'backend.hasKey':
    'This environment already has a key, which may be the one registered with your server. Tick the box to replace it.',
  'backend.imported': 'Imported a {alg} key (kid {kid}). Its public JWKS is below.',
  'backend.deleted': 'Key deleted. A new one will need registering again.',
  'backend.environmentChanged':
    'The environment changed while the token endpoint was being discovered, so no request was sent.',
  'backend.noEndpoint':
    'No token endpoint was discovered. Run Diagnostics to see whether discovery works.',
  'backend.incomplete': 'The request did not complete. The exchange log has the raw attempt.',
  'backend.obtained': 'Access token obtained. There is no launch context or ID token in this flow.',
  'backend.noKeys': 'Key generation is unavailable on this origin',
  'backend.noKeysNote':
    'Backend services needs `crypto.subtle`, which needs a secure context, and IndexedDB. Use `http://localhost:4200` or HTTPS.',
  'backend.failed': 'Backend services request failed',
  'backend.key': 'Signing key',
  'backend.keyNote': 'Used to sign the JWT client assertion.',
  'backend.algorithm': 'Algorithm',
  'backend.keyId': 'Key ID (kid)',
  'backend.created': 'Created',
  'backend.source': 'Source',
  'backend.sourceGenerated': 'generated in this browser',
  'backend.sourceImported': 'imported',
  'backend.sourceDeployment': 'shipped with the deployment',
  'backend.privateKey': 'Private key',
  'backend.extractable': 'extractable — readable by any script on this origin',
  'backend.nonExtractable': 'non-extractable — usable for signing, but cannot be read out',
  'backend.noBackup': 'This key cannot be backed up',
  'backend.noBackup1':
    'Non-extractable: a script on this origin can sign with it, but cannot copy it out.',
  'backend.noBackup2':
    'It cannot be exported. If you clear this browser’s storage, generate a new key and re-register the public JWKS.',
  'backend.noBackup3':
    'A browser is weaker than a server for signing keys: use it with servers you control.',
  'backend.deleteKey': 'Delete this key',
  'backend.noKey': 'No signing key yet.',
  'backend.signingAlgorithm': 'Signing algorithm',
  'backend.generating': 'Generating…',
  'backend.generate': 'Generate a key pair',
  'backend.algorithms':
    'SMART Backend Services allows RS384 and ES384. The private key is non-extractable and kept in IndexedDB.',
  'backend.import': 'Import a private key',
  'backend.importFormats': 'A private JWK or PKCS#8 PEM (`-----BEGIN PRIVATE KEY-----`)',
  'backend.importAlgorithms': 'RSA of 2048 bits or more signs RS384; EC P-384 signs ES384',
  'backend.importStored': 'Stored non-extractable; the pasted text is not kept',
  'backend.chooseKeyFile': 'Choose a private key file',
  'backend.replace':
    'Replace the key this environment holds ({kid}). If your server has that key registered, requests fail until you register the new one.',
  'backend.importKey': 'Import key',
  'backend.jwks': 'Public JWKS',
  'backend.jwksNote': 'Register this with your authorization server.',
  'backend.jwksHelp':
    'Paste it into your server. If it wants a URL, save this JSON as `static/.well-known/jwks.json` in the repository and use `{origin}/.well-known/jwks.json`.',
  'backend.request': 'Request a token',
  'backend.requestNote': 'grant_type=client_credentials with the signed assertion.',
  'backend.scopes': 'System scopes',
  'backend.scopesHelp':
    'Uses `system/` scopes; with no user, patient, user, OIDC and launch scopes do not apply. Pre-filled from your configured scopes.',
  'backend.tokenEndpoint': 'Token endpoint',
  'backend.notDiscovered': 'not discovered yet',
  'backend.notSet': '(not set)',
  'backend.ownClient': '(the Backend Services client)',
  'backend.linkServer':
    'A launch link named `{server}`, so your signed assertion would go to its token endpoint, not your configured one. Tick to send it there.',
  'backend.requesting': 'Requesting…',
  'backend.requestToken': 'Request access token',
  'backend.assertion': 'The assertion that was signed',
  'backend.copyJwt': 'Copy JWT',
  'backend.audNote':
    '`aud` is the token endpoint, not the FHIR server: a common cause of rejected assertions.',

  // The sign-in callback
  'callback.accessDenied':
    'The user or the server declined the request, often by cancelling the consent screen.',
  'callback.invalidScope':
    'The server rejected one or more scopes. Compare the scopes on Config with what the server advertises.',
  'callback.invalidRequest':
    'The server found the request malformed. If the description mentions aud, try the aud variants under Testing options.',
  'callback.invalidClient':
    'The server rejected the client credentials. Check the client ID, and the secret for a confidential client.',
  'callback.unauthorizedClient':
    'The client may not use this grant type. Check that the authorization code flow is enabled for it.',
  'callback.unsupportedResponseType':
    'The server does not accept response_type=code for this client. Check that the authorization code flow is enabled.',
  'callback.serverError': 'The server reported an internal error. Check its logs.',
  'callback.working': 'Completing sign-in…',
  'callback.exchanging': 'Exchanging the authorization code for tokens.',
  'callback.signedIn': 'Signed in',
  'callback.leaving': 'Taking you to the token inspector…',
  'callback.goNow': 'Go now',
  'callback.refused': 'The server refused the authorization',
  'callback.notOurs': 'This error did not come from a launch this tab started',
  'callback.notOursNote':
    'Its `state` matches no pending authorization in this tab, so it may be a stale link or come from another tab. It was not recorded against your session.',
  'callback.fragment': 'Non-conformant error delivery',
  'callback.fragmentNote':
    'The error arrived in the URL fragment; OAuth 2.0 puts it in the query string for the code flow. A stricter client would miss it.',
  'callback.back': 'Back to Launch',
  'callback.exchangeFailed': 'The token exchange failed',
  'callback.whatToCheck': 'What to check',
  'callback.checkGrant':
    '`invalid_grant`: the code expired or was already used, or `redirect_uri` did not exactly match the authorization request.',
  'callback.checkClient':
    '`invalid_client`: the client ID or secret was rejected. Try another client authentication method under Testing options.',
  'callback.checkNetwork':
    'Request never reached the server: the exchange log at the bottom has the raw attempt and a curl command.',
  'callback.runDiagnostics': 'Run diagnostics',
  'callback.notProcessed': 'This callback could not be processed',
  'callback.newLaunch': 'Start a new launch',
  'callback.unexpected': 'The callback failed unexpectedly',
  'callback.unexpectedTitle': "Swiss could not finish processing the server's response",
  'callback.unexpectedNote':
    'The code may already have been exchanged. The exchange log has the raw token response.',
  'callback.nothing': 'Nothing to complete',
  'callback.nothingNote':
    'This page handles the authorization server’s redirect, but the URL carried no authorization response.',
  'callback.goToLaunch': 'Go to Launch',
  'callback.moreDetail': 'More detail from the server:',

  // The FHIR API page
  'fhir.slotStandalone': 'standalone',
  'fhir.noMatch': 'No matches for “{query}”.',
  'fhir.matchOf': 'Match {position} of {total}. Enter for the next, Shift+Enter for the previous.',
  'fhir.title': 'FHIR API',
  'fhir.changeSession': '[Change it on the Session page](session).',
  'fhir.sessionBase': 'Using the FHIR base this session was issued for',
  'fhir.sessionBaseNote':
    'Requests go to `{base}`, where the token was issued. To query the configured base, `{configured}`, [start a launch](launch) against it or type an absolute URL.',
  'fhir.noToken': 'No access token',
  'fhir.noTokenNote':
    'Requests are sent unauthenticated. [Start a launch](launch) to test authenticated queries.',
  'fhir.expired': 'The access token has expired',
  'fhir.expiredNote': 'Requests will probably be rejected. [Refresh it](session) first.',
  'fhir.method': 'HTTP method',
  'fhir.query': 'FHIR query',
  'fhir.send': 'Send',
  'fhir.attachToken': 'Attach the bearer token',
  'fhir.ownAuthorization': '— your own Authorization header takes precedence over this',
  'fhir.otherOrigin':
    '**{origin}** is not the FHIR base. Tick to send it the bearer token and your credential headers.',
  'fhir.tokenWithheld': 'The bearer token was not sent: `{origin}` is not the FHIR base.',
  'fhir.cleartext':
    '`{origin}` is plain http, so the bearer token and credential headers can be read on the network.',
  'fhir.enableWrites': 'Enable write operations against {base}',
  'fhir.writesNote': '{method} can create, change or remove data on the server.',
  'fhir.bodyFormat': 'Body format',
  'fhir.looksLike': 'This looks like {actual}, not {expected}.',
  'fhir.invalidBody': 'Invalid {format}: {problem}',
  'fhir.ownContentType': 'Your own Content-Type header is sent, not `{type}`.',
  'fhir.emptyQuery':
    'Leave the query empty to send a transaction or batch `Bundle` to the FHIR base.',
  'fhir.quick': 'Quick queries',
  'fhir.quickNote': 'Common requests, sent with one click.',
  'fhir.quickPatient': 'Patient queries use `{patient}` from the launch context.',
  'fhir.quickNoPatient':
    'Patient queries need a patient in the launch context: launch with the `launch/patient` scope.',
  'fhir.response': 'Response',
  'fhir.sendingRequest': 'Sending the request',
  'fhir.tree': 'Tree',
  'fhir.raw': 'Raw',
  'fhir.collapse': 'Collapse all',
  'fhir.expand': 'Expand all',
  'fhir.nextPage': 'Next page',
  'fhir.responseFormat': 'Response format',
  'fhir.search': 'Search the response',
  'fhir.ownAccept': 'Your own Accept header is sent, so the JSON / XML switch has no effect.',
  'fhir.sending': 'Sending…',
  'fhir.notBuilt': 'The request could not be built',
  'fhir.cancelled':
    'Cancelled before a response arrived. The exchange log records it as cancelled.',
  'fhir.nothingSent': 'No request sent yet. Type a query above, or use a quick query.',
  'fhir.baseChanged':
    'The FHIR base URL changed after this result was fetched, so it came from `{base}`.',
  'fhir.incomplete': 'The request did not complete',
  'fhir.runDiagnostics': '[Run diagnostics](diagnostics) for a targeted check.',
  'fhir.compareScopes': '[Compare what was requested with what was granted](session).',
  'fhir.at': 'at {path}',
  'fhir.scopesTitle': 'This may be your granted scopes, not a server fault',
  'fhir.scopesNote':
    'A security or forbidden code usually means the token lacks the permission. [Check what you were granted](session).',
  'fhir.notJson': 'The server did not return JSON. Showing the raw body.',
  'fhir.corsHint':
    'A failure with no detail is usually a CORS or preflight problem rather than a FHIR error. Every request carrying an Authorization header is preflighted, so the server must answer OPTIONS without authentication and list `authorization` in Access-Control-Allow-Headers. Run Diagnostics for a targeted check.',
  'fhir.matches': {
    one: '{count} match. Enter steps through them.',
    other: '{count} matches. Enter steps through them.'
  },
  'fhir.intro':
    'Send requests to `{base}`. Relative paths resolve against the base; an absolute URL is used as-is.',
  'fhir.noBase': '(no FHIR base configured)',
  'fhir.usingToken': 'Using the {session} session’s token.',
  'fhir.request': 'Request',
  'fhir.requestTo': 'Request to server: {server}',
  'fhir.credentialsWithheld': {
    one: 'Not sent: your `{headers}` header, because `{origin}` is not the FHIR base.',
    other: 'Not sent: your `{headers}` headers, because `{origin}` is not the FHIR base.'
  },
  'fhir.formatMismatch':
    'Asked for {asked}; the server answered with {received}. It may not support {asked}.',
  'fhir.formatMismatchType':
    'Asked for {asked}; the server answered with {received} (Content-Type: {contentType}). It may not support {asked}.',
  'fhir.formatNext':
    '{format} applies from the next request. The last one was a {method}, which is not sent again: it could change data on the server.',

  // Request headers and tabs
  'header.accept': 'The formats you will take the response in.',
  'header.valueFhirJson': 'FHIR JSON',
  'header.valueFhirXml': 'FHIR XML',
  'header.valueFhirVersion': 'FHIR JSON, asking for a specific FHIR version',
  'header.valueJson': 'Plain JSON',
  'header.acceptLanguage': 'The languages you prefer for human-readable text.',
  'header.authorization':
    'Credentials for the server. Replaces the session’s bearer token on this request.',
  'header.cacheControl': 'Asks caches between you and the server not to answer from a stored copy.',
  'header.noCache': 'Revalidate with the server before using a stored copy',
  'header.noStore': 'Do not store the request or the response',
  'header.contentType': 'The format of the request body.',
  'header.valueJsonPatch': 'JSON Patch, for PATCH',
  'header.ifMatch': 'Only update or delete if the resource is still at this version.',
  'header.ifModifiedSince': 'Only return the resource if it changed after this time.',
  'header.ifNoneExist': 'Conditional create: only create if this search finds nothing.',
  'header.ifNoneMatch':
    'Only return the resource if its version differs; * makes a PUT create-only.',
  'header.valueAny': 'Any version: the request fails if it exists',
  'header.prefer': 'How you would like the server to respond or to handle the request.',
  'header.returnMinimal': 'No body after a create or update',
  'header.returnRepresentation': 'The stored resource after a create or update',
  'header.returnOperationOutcome': 'An OperationOutcome after a create or update',
  'header.handlingStrict': 'Reject unknown or unsupported search parameters',
  'header.handlingLenient': 'Ignore unknown or unsupported search parameters',
  'header.respondAsync': 'Asynchronous request pattern, as bulk export uses',
  'header.xRequestId': 'An identifier for this request, to find it in the server’s logs.',
  'headers.noName': 'No header name yet, so this value is not sent.',
  'headers.noCredentials': 'No credentials yet, so this header is not sent.',
  'headers.noValue': 'No value yet, so this header is not sent.',
  'headers.title': 'Headers',
  'headers.add': 'Add a header',
  'headers.name': 'Header name',
  'headers.known': 'known headers',
  'headers.scheme': 'Authorization scheme',
  'headers.username': 'Username',
  'headers.password': 'Password',
  'headers.token': 'Token',
  'headers.schemeAndCredentials': 'Scheme and credentials',
  'headers.valueLabel': 'Header value',
  'headers.suggested': 'suggested values',
  'headers.value': 'Value',
  'headers.pickDateFor': 'Pick a date for {name}',
  'headers.pickDate': 'Pick a date',
  'headers.generate': 'Generate',
  'headers.remove': 'Remove this header',
  'headers.notSent': '{problem} This header will not be sent.',
  'headers.sentAsIs': '{hint} It will be sent as it is.',
  'headers.showEncoded': 'Show the encoded value',
  'headers.duplicate': {
    one: 'Duplicate header name: {names}. Only the last will be sent.',
    other: 'Duplicate header names: {names}. Only the last will be sent.'
  },
  'headers.store': 'Store these headers in this browser',
  'headers.storeNote': '(they persist after you log out of Swiss)',
  'headers.wipe':
    'Credentials (Authorization, and headers named like a key, token, secret or password) are stored for an hour after you last change them, then wiped. Wiped in `{time}`.',
  'headers.wiped':
    'Stored credentials were wiped after an hour. Enter them again to send those headers.',
  'requestTabs.label': 'Requests',
  'requestTabs.rename': 'Name this tab',
  'requestTabs.hint':
    '{title}. Move: drag or Shift+arrow. Rename: double-click or F2. Close: Delete or middle-click.',
  'requestTabs.sending': '(sending)',
  'requestTabs.full': 'Max {max} tabs. Close one to open another.',
  'requestTabs.untitled': 'New request',
  'requestTabs.toBase': '{method} (FHIR base)',
  'requestTabs.new': '+ New tab',

  // The Diagnostics page: controls and group names. Findings are not translated
  'checks.environment.title': 'Environment',
  'checks.environment.blurb':
    'No network needed. Rules the browser will apply regardless of your server.',
  'checks.discovery.title': 'Discovery',
  'checks.discovery.blurb': 'Can Swiss reach and parse the documents that describe your server?',
  'checks.capabilities.title': 'Capabilities',
  'checks.capabilities.blurb': 'Does the server support what Swiss is configured to ask for?',
  'checks.cors.title': 'Cross-origin access',
  'checks.cors.blurb': 'Can this page actually talk to the endpoints a launch depends on?',
  'checks.flow.title': 'Live flow',
  'checks.flow.blurb': 'Requires an active session.',
  'checks.permissions.title': 'Permission enforcement',
  'checks.permissions.blurb': 'Requires an active session.',
  'checks.passed': 'Passed',
  'checks.warnings': 'Warnings',
  'checks.failed': 'Failed',
  'checks.skipped': 'Skipped',
  'checks.manual': 'Manual',
  'checks.allStatuses': 'All statuses',
  'checks.allCount': 'All statuses ({number})',
  'checks.statusCount': '{status} ({number})',
  'checks.filter': 'Filter {group} checks by status',
  'checks.title': 'Diagnostics',
  'checks.running': 'Running checks',
  'checks.intro':
    'Checks your configuration against the server, in order, with the raw traffic for each result. No login needed.',
  'checks.stop': 'Stop',
  'checks.again': 'Run again',
  'checks.run': 'Run checks',
  'checks.report': 'Download report',
  'checks.onDefaults': 'Running against built-in defaults',
  'checks.onDefaultsNote':
    'The runtime configuration file could not be loaded, so these checks test the default localhost settings.',
  'checks.stale': 'Configuration changed since this run',
  'checks.staleNote': 'These results used different settings. Run again to check the current ones.',
  'checks.stopped': 'Stopped',
  'checks.stoppedEarly': 'The run was stopped before any check finished.',
  'checks.cancelled': 'Requests still waiting were cancelled.',
  'checks.readOnly':
    'Every request is read-only. One probe sends an invalid authorization code to the token endpoint to tell CORS from client registration problems; the `400` it causes in your server logs is expected.',
  'checks.summary': 'Summary',
  'checks.passedCount': { one: '{count} passed', other: '{count} passed' },
  'checks.warningsCount': { one: '{count} warning', other: '{count} warnings' },
  'checks.failedCount': { one: '{count} failed', other: '{count} failed' },
  'checks.skippedCount': { one: '{count} skipped', other: '{count} skipped' },
  'checks.manualCount': { one: '{count} manual', other: '{count} manual' },
  'checks.manualNote':
    '“Manual” checks cannot run in a browser; each row says what to do instead. A clean run does not mean everything was verified.',
  'checks.runningNow': 'Running checks…',
  'checks.endpoints': 'Resolved endpoints',
  'checks.endpointsNote': 'Which document supplied each value.',
  'checks.conflicts': {
    one: '{count} endpoint differs between documents',
    other: '{count} endpoints differ between documents'
  },
  'checks.conflictsNote':
    'Swiss uses the higher-precedence source: SMART configuration outranks OpenID configuration.',
  'checks.stoppedAfter': {
    one: 'The run was stopped after {count} check; the rest did not run.',
    other: 'The run was stopped after {count} checks; the rest did not run.'
  },
  'checks.nothingRun': 'Nothing has been run yet. Swiss will probe `{base}` and `{issuer}`.',
  'checks.noBase': '(no FHIR base set)',
  'checks.noIssuer': '(no issuer set)',
  'checks.noneShown': {
    one: 'The {count} check in this group is not **{status}**.',
    other: 'None of the {count} checks in this group are **{status}**.'
  },
  'checks.substantive': 'substantive',
  'checks.cosmetic': 'cosmetic only',
  'checks.using': 'using, from {source}:',
  'checks.ignoring': 'ignoring, from {source}:',
  'check.pass': 'Pass',
  'check.warning': 'Warning',
  'check.fail': 'Fail',
  'check.running': 'Running',
  'check.standaloneAndEhr': 'Standalone and EHR',
  'check.done': 'Done',
  'check.notHttp': 'Rejected: not an http(s) URL',
  'check.rejected': 'Rejected: {reason}',
  'error.unknown': 'Something went wrong.',
  'error.back': 'Back to Session',
  'error.redirecting': 'Redirecting…'
} as const satisfies Record<string, Message>;
