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

import type { PlainMessageKey } from '#lib/i18n/types.ts';
import type { CheckGroup } from './types';

/**
 * What each check group is called and what it answers. Shared by the
 * Diagnostics page and the Swiss on FHIR Documentation page, so the two never describe
 * the same group differently. The text is in the message catalog; these are its keys.
 */
export const GROUP_LABELS: Record<CheckGroup, { title: PlainMessageKey; blurb: PlainMessageKey }> =
  {
    environment: {
      title: 'checks.environment.title',
      blurb: 'checks.environment.blurb'
    },
    discovery: {
      title: 'checks.discovery.title',
      blurb: 'checks.discovery.blurb'
    },
    capabilities: {
      title: 'checks.capabilities.title',
      blurb: 'checks.capabilities.blurb'
    },
    cors: {
      title: 'checks.cors.title',
      blurb: 'checks.cors.blurb'
    },
    flow: { title: 'checks.flow.title', blurb: 'checks.flow.blurb' },
    permissions: { title: 'checks.permissions.title', blurb: 'checks.permissions.blurb' }
  };
