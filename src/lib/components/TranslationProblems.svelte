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
  import Alert from './ui/Alert.svelte';

  /** What could not be used in the served translation files. Nothing when all is well. */
  let { problems }: { problems: readonly string[] } = $props();

  /** A file for another version of Swiss could be wrong in every line. */
  const MAX_SHOWN = 20;
</script>

{#if problems.length > 0}
  <Alert severity="warning" title={t('config.translationProblems')}>
    <p>{t('config.translationProblemsNote')}</p>
    <ul class="mt-2 list-inside list-disc space-y-0.5">
      {#each problems.slice(0, MAX_SHOWN) as problem, i (i)}
        <li class="wrap-anywhere">{problem}</li>
      {/each}
    </ul>
    {#if problems.length > MAX_SHOWN}
      <p class="mt-2">
        {t('config.translationProblemsMore', { count: problems.length - MAX_SHOWN })}
      </p>
    {/if}
  </Alert>
{/if}
