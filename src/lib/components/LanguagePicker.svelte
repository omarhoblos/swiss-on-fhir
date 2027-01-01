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
  import { i18n, t } from '#lib/i18n/i18n.svelte.ts';
  import { LOCALES, PSEUDO_LOCALE, type Locale } from '#lib/i18n/locales.ts';
  import MenuButton from './ui/MenuButton.svelte';

  /**
   * Switches the interface language, in place. Each language is listed by its
   * own name, so it can be found by someone who cannot read the current one.
   */
  function progress(locale: Locale): string | undefined {
    if (locale === PSEUDO_LOCALE || i18n.isReady(locale)) return undefined;
    const percent = Math.floor(i18n.share(locale) * 100);
    return percent === 0 ? t('language.notReady') : t('language.partly', { percent });
  }

  const items = $derived(
    i18n.available.map((locale) => ({
      label: LOCALES[locale].name,
      lang: locale,
      checked: locale === i18n.locale,
      note: progress(locale),
      onselect: () => i18n.set(locale)
    }))
  );
</script>

<MenuButton
  label={i18n.locale.slice(0, 2).toUpperCase()}
  name={t('language.label', { name: LOCALES[i18n.locale].name })}
  {items}
  class="text-fg-muted hover:text-fg hover:bg-surface-2 rounded p-2 text-xs transition-colors"
/>
