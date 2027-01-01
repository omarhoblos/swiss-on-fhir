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
  import { session } from '#lib/auth/session.svelte.ts';
  import { formatDuration, formatAbsolute } from '#lib/time.ts';
  import Message from '#lib/i18n/Message.svelte';

  /**
   * Ticks. The Angular version computed its remaining time once, against a
   * `CURRENT_DATE` captured at component construction, so the banner was
   * frozen at whatever it read when the page loaded. Here the value derives
   * from the shared clock signal that the root layout advances every second.
   */
  const remaining = $derived(session.secondsRemaining);
  const expiresAt = $derived(session.current?.expiresAt ?? null);

  const tone = $derived(
    remaining === null
      ? 'text-fg-muted'
      : remaining < 0
        ? 'text-error'
        : remaining < 300
          ? 'text-warning'
          : 'text-fg-muted'
  );
</script>

<div class="flex flex-wrap items-baseline gap-2 text-sm">
  {#if remaining === null}
    <span class="text-fg-muted">
      <Message key="session.lifetimeUnknown" />
    </span>
  {:else}
    <span class={tone}>
      <Message
        key={remaining < 0 ? 'session.expiredAgo' : 'session.expiresIn'}
        params={{ time: formatDuration(remaining) }}
      />
    </span>
    {#if expiresAt}
      <span class="text-fg-muted text-xs">({formatAbsolute(new Date(expiresAt))})</span>
    {/if}
  {/if}

  {#if session.hasClockSkew}
    <span class="text-warning text-xs">
      <Message key="session.clockSkew" params={{ seconds: session.clockSkewSeconds ?? 0 }} />
    </span>
  {/if}
</div>
