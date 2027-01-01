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
  import type { PlainMessageKey } from '#lib/i18n/types.ts';
  import type { ConfigSource } from '#lib/config/types.ts';

  let { source }: { source: ConfigSource } = $props();

  // The most useful thing the config page can tell you: is this value coming
  // from my .env, or from something I typed in this browser weeks ago?
  //
  // No badge for 'launch': an EHR launch's iss is applied only while the
  // Launch page is open, and that page shows no badges, so one could never
  // be seen.
  const meta: Record<
    Exclude<ConfigSource, 'launch'>,
    { label: PlainMessageKey; class: string; title: PlainMessageKey }
  > = {
    default: {
      label: 'source.default',
      class: 'border-border text-fg-muted',
      title: 'source.defaultTitle'
    },
    runtime: {
      label: 'source.runtime',
      class: 'border-info/50 text-info',
      title: 'source.runtimeTitle'
    },
    environment: {
      label: 'source.environment',
      class: 'border-info/50 text-info',
      title: 'source.environmentTitle'
    },
    override: {
      label: 'source.override',
      class: 'border-warning/50 text-warning',
      title: 'source.overrideTitle'
    }
  };
  const shown = $derived(source === 'launch' ? null : meta[source]);
</script>

{#if shown}
  <span
    class="rounded border px-1.5 py-0.5 font-mono text-[10px] tracking-tight {shown.class}"
    title={t(shown.title)}
  >
    {t(shown.label)}
  </span>
{/if}
