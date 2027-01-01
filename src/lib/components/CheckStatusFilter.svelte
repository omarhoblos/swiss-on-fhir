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
  import {
    FILTERABLE_STATUSES,
    STATUS_FILTER_LABELS,
    type FilterableStatus,
    type StatusFilter
  } from '#lib/diagnostics/filter.ts';

  /**
   * Status filter for one diagnostics group, shown in its card header.
   *
   * A native <select> on purpose: it is a real dropdown with keyboard and
   * screen-reader behaviour already correct, needs no click-outside or focus
   * trapping, and renders above the card without any stacking-context work.
   *
   * `onChange` rather than `$bindable`, matching HeaderEditor -- binding into
   * an object held in the parent's $state trips no-useless-assignment.
   */
  let {
    value,
    counts,
    label,
    onChange
  }: {
    value: StatusFilter;
    counts: Record<FilterableStatus, number>;
    /** The group title, used to name the control for screen readers. */
    label: string;
    onChange: (next: StatusFilter) => void;
  } = $props();

  const total = $derived(FILTERABLE_STATUSES.reduce((sum, status) => sum + counts[status], 0));
</script>

<select
  class="border-border-control bg-bg text-fg-muted rounded-md border py-1 pr-7 pl-2 text-xs"
  aria-label={t('checks.filter', { group: label })}
  data-status-filter={label}
  {value}
  onchange={(event) => onChange(event.currentTarget.value as StatusFilter)}
>
  <option value="all">{t('checks.allCount', { number: total })}</option>
  {#each FILTERABLE_STATUSES as status (status)}
    <option value={status}>
      {t('checks.statusCount', { status: t(STATUS_FILTER_LABELS[status]), number: counts[status] })}
    </option>
  {/each}
</select>
