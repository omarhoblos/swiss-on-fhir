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
  import { copyToClipboard } from '#lib/clipboard.ts';

  /**
   * The one copy button, so every card header carries the same control.
   *
   * `value` may be a function for anything costly or sensitive to compute, so
   * it is only built when someone actually clicks.
   */
  let { value, label }: { value: string | (() => string); label?: string } = $props();

  let copied = $state(false);
  let timer: ReturnType<typeof setTimeout> | undefined;

  async function copy(event: MouseEvent) {
    // These sit inside <summary> headers: without this, copying would also
    // open or close the section.
    event.preventDefault();
    event.stopPropagation();
    copied = await copyToClipboard(typeof value === 'function' ? value() : value);
    clearTimeout(timer);
    timer = setTimeout(() => (copied = false), 1600);
  }
</script>

<button
  type="button"
  class="bg-primary text-on-primary shrink-0 rounded px-2 py-1 font-sans text-xs font-medium"
  onclick={copy}
>
  {copied ? t('copy.done') : (label ?? t('copy.copy'))}
</button>
