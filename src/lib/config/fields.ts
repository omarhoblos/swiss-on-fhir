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

import { coerceBoolean, coerceEnum, coerceScopes, coerceString, coerceUrl } from './coerce';
import type { PlainMessageKey } from '#lib/i18n/types.ts';
import type { AppConfig, Result } from './types';

/**
 * The field-spec table: one entry per config field, and the single source of
 * truth for coercion, validation, the /config form, and the README table.
 *
 * This is deliberately hand-rolled rather than a zod/valibot schema. A schema
 * gives us only the parsing; the form still needs a label, help text, an
 * input kind, and the auth-critical/secret flags, so a schema would mean
 * maintaining a parallel metadata table anyway. One table is less total code.
 */

export type FieldKind = 'url' | 'text' | 'boolean' | 'scopes' | 'secret' | 'enum';

export interface FieldSpec<K extends keyof AppConfig = keyof AppConfig> {
  key: K;
  /** The `.env` variable name, or `null` for in-app-only settings. */
  envKey: string | null;
  /** The text is in the message catalog; these are its keys. */
  label: PlainMessageKey;
  help: PlainMessageKey;
  kind: FieldKind;
  /** Options, for `kind: 'enum'`. */
  options?: { value: string; label: PlainMessageKey; help?: PlainMessageKey }[];
  /**
   * Changing this invalidates an existing session, because tokens minted
   * under the old value are no longer the thing being tested.
   */
  authCritical: boolean;
  /**
   * Whether an empty string from the runtime file means "not provided"
   * (fall through to the default) or "explicitly empty" (stop here).
   *
   * This distinction is what makes removing a client secret actually work:
   * the config rendering step writes an unset variable as "", and for a URL
   * that means "unset, use the default", but for the secret it must mean "no
   * secret".
   */
  emptyMeansUnset: boolean;
  parse(input: unknown): Result<AppConfig[K]>;
}

/**
 * Keys that were plumbed all the way from .env into environment.ts in v2 and
 * then read by absolutely nothing. Removed in 3.0. We still recognise them so
 * an existing .env produces one clear "safe to delete" note instead of an
 * "unknown key" warning, and never a failure -- every existing deployment has
 * these in its .env.
 */
export const REMOVED_KEYS: Record<string, string> = {
  redirectUri:
    'Removed in 3.0 -- the redirect URI is now derived as <origin>/callback and shown below. Safe to delete from your .env (REDIRECT_URI).',
  redirectUrl: 'Removed in 3.0 -- see redirectUri.',
  logoutUri:
    'Removed in 3.0 -- logout now uses end_session_endpoint and revocation_endpoint from discovery. Safe to delete from your .env (LOGOUT_URI).',
  requireHttps:
    'Removed in 3.0 -- plaintext http endpoints are now always flagged, so no toggle is needed. Safe to delete from your .env (ENABLE_HTTPS).',
  skipIssuerCheck:
    'Removed in 3.0 -- it only disabled a check in the Angular sign-in library, and Swiss 3 runs its own flow, which a mismatched issuer does not block. Diagnostics still reports the mismatch. Safe to delete from your .env (SKIP_ISSUER_CHECK).',
  strictDiscoveryDocumentValidation:
    'Removed in 2.0 and never reinstated. Safe to delete from your .env (STRICT_DISCOVERY_DOCUMENT_VALIDATION).',
  // The v2 runtime file used these names for what are now fhirBaseUrl and
  // authIssuer; accepted as aliases in runtime.ts, listed here for the docs.
  fhirEndpointUri: 'Renamed to fhirBaseUrl in 3.0; the FHIRENDPOINT_URI env var is unchanged.',
  issuer: 'Renamed to authIssuer in 3.0; the ISSUER_URI env var is unchanged.'
};

export const FIELDS: readonly FieldSpec[] = [
  {
    key: 'fhirBaseUrl',
    envKey: 'FHIRENDPOINT_URI',
    label: 'field.fhirBaseUrl.label',
    help: 'field.fhirBaseUrl.help',
    kind: 'url',
    authCritical: false,
    emptyMeansUnset: true,
    parse: coerceUrl
  },
  {
    key: 'authIssuer',
    envKey: 'ISSUER_URI',
    label: 'field.authIssuer.label',
    help: 'field.authIssuer.help',
    kind: 'url',
    authCritical: true,
    emptyMeansUnset: true,
    parse: coerceUrl
  },
  {
    key: 'clientId',
    envKey: 'CLIENT_ID',
    label: 'field.clientId.label',
    help: 'field.clientId.help',
    kind: 'text',
    authCritical: true,
    emptyMeansUnset: true,
    parse: coerceString
  },
  {
    key: 'clientSecret',
    envKey: 'CLIENT_SECRET',
    label: 'field.clientSecret.label',
    help: 'field.clientSecret.help',
    kind: 'secret',
    authCritical: true,
    // An empty secret means "public client", not "use the default".
    emptyMeansUnset: false,
    parse: coerceString
  },
  {
    key: 'scopes',
    envKey: 'SCOPES',
    label: 'field.scopes.label',
    help: 'field.scopes.help',
    kind: 'scopes',
    authCritical: true,
    emptyMeansUnset: true,
    parse: coerceScopes
  },
  {
    key: 'clientAuthMethod',
    envKey: null,
    label: 'field.clientAuthMethod.label',
    help: 'field.clientAuthMethod.help',
    kind: 'enum',
    options: [
      {
        value: 'none',
        label: 'field.clientAuthMethod.none.label',
        help: 'field.clientAuthMethod.none.help'
      },
      {
        value: 'basic',
        label: 'field.clientAuthMethod.basic.label',
        help: 'field.clientAuthMethod.basic.help'
      },
      {
        value: 'body',
        label: 'field.clientAuthMethod.body.label',
        help: 'field.clientAuthMethod.body.help'
      },
      {
        value: 'private_key_jwt',
        label: 'field.clientAuthMethod.privateKeyJwt.label',
        help: 'field.clientAuthMethod.privateKeyJwt.help'
      }
    ],
    authCritical: true,
    emptyMeansUnset: true,
    parse: coerceEnum(['none', 'basic', 'body', 'private_key_jwt'] as const)
  },
  {
    key: 'audMode',
    envKey: null,
    label: 'field.audMode.label',
    help: 'field.audMode.help',
    kind: 'enum',
    options: [
      { value: 'exact', label: 'field.audMode.exact.label' },
      { value: 'trailing-slash', label: 'field.audMode.trailingSlash.label' },
      { value: 'no-trailing-slash', label: 'field.audMode.noTrailingSlash.label' },
      {
        value: 'omit',
        label: 'field.audMode.omit.label',
        help: 'field.audMode.omit.help'
      }
    ],
    authCritical: false,
    emptyMeansUnset: true,
    parse: coerceEnum(['exact', 'trailing-slash', 'no-trailing-slash', 'omit'] as const)
  },
  {
    key: 'scopeSyntax',
    envKey: null,
    label: 'field.scopeSyntax.label',
    help: 'field.scopeSyntax.help',
    kind: 'enum',
    options: [
      { value: 'auto', label: 'field.scopeSyntax.auto.label' },
      { value: 'v1', label: 'field.scopeSyntax.v1.label' },
      { value: 'v2', label: 'field.scopeSyntax.v2.label' }
    ],
    authCritical: false,
    emptyMeansUnset: true,
    parse: coerceEnum(['auto', 'v1', 'v2'] as const)
  },
  {
    key: 'tokenStorage',
    envKey: null,
    label: 'field.tokenStorage.label',
    help: 'field.tokenStorage.help',
    kind: 'enum',
    options: [
      { value: 'session', label: 'field.tokenStorage.session.label' },
      {
        value: 'local',
        label: 'field.tokenStorage.local.label',
        help: 'field.tokenStorage.local.help'
      },
      {
        value: 'memory',
        label: 'field.tokenStorage.memory.label',
        help: 'field.tokenStorage.memory.help'
      }
    ],
    authCritical: false,
    emptyMeansUnset: true,
    parse: coerceEnum(['session', 'local', 'memory'] as const)
  },
  {
    key: 'redactSecrets',
    envKey: null,
    label: 'field.redactSecrets.label',
    help: 'field.redactSecrets.help',
    kind: 'boolean',
    authCritical: false,
    emptyMeansUnset: true,
    parse: coerceBoolean
  },
  {
    key: 'defaultLaunchType',
    envKey: null,
    label: 'field.defaultLaunchType.label',
    help: 'field.defaultLaunchType.help',
    kind: 'enum',
    options: [
      { value: 'standalone', label: 'field.defaultLaunchType.standalone.label' },
      { value: 'ehr', label: 'field.defaultLaunchType.ehr.label' },
      { value: 'backend-services', label: 'field.defaultLaunchType.backendServices.label' }
    ],
    authCritical: false,
    emptyMeansUnset: true,
    parse: coerceEnum(['standalone', 'ehr', 'backend-services'] as const)
  },
  {
    key: 'backendClientId',
    envKey: null,
    label: 'field.backendClientId.label',
    help: 'field.backendClientId.help',
    kind: 'text',
    // Not auth-critical: changing it must not mark a standalone or EHR
    // session as issued under different settings.
    authCritical: false,
    emptyMeansUnset: false,
    parse: coerceString
  },
  {
    key: 'backendScopes',
    envKey: null,
    label: 'field.backendScopes.label',
    help: 'field.backendScopes.help',
    kind: 'scopes',
    authCritical: false,
    emptyMeansUnset: false,
    parse: coerceScopes
  }
] as const;

export const FIELDS_BY_KEY = new Map<keyof AppConfig, FieldSpec>(FIELDS.map((f) => [f.key, f]));

/** Fields whose change invalidates an existing session. */
export const AUTH_CRITICAL_KEYS: readonly (keyof AppConfig)[] = FIELDS.filter(
  (f) => f.authCritical
).map((f) => f.key);

/** Fields that come from `.env` (and so appear in the runtime config file). */
export const ENV_BACKED_FIELDS: readonly FieldSpec[] = FIELDS.filter((f) => f.envKey !== null);

export function fieldSpec(key: keyof AppConfig): FieldSpec {
  const spec = FIELDS_BY_KEY.get(key);
  if (!spec) throw new Error(`No field spec for config key "${key}"`);
  return spec;
}
