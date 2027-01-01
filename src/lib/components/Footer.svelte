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
  // Version comes from version.name in vite.config.ts, which reads
  // package.json at build time. Replaces the old deep relative import of
  // package.json (and the resolveJsonModule flag it required).
  import { version } from '$app/env';
  import { t } from '#lib/i18n/i18n.svelte.ts';
  import Heart from '#lib/icons/Heart.svelte';
  import Github from '#lib/icons/Github.svelte';
  import Linkedin from '#lib/icons/Linkedin.svelte';
</script>

<footer class="border-border text-fg-muted mt-16 border-t py-10 text-center text-sm">
  <p class="flex items-center justify-center gap-1.5">
    <span>{t('footer.madeWith')}</span>
    <Heart class="text-error h-4 w-4" />
    <span>{t('footer.by', { name: 'Omar Hoblos' })}</span>
  </p>
  <div class="mt-3 flex items-center justify-center gap-4">
    <a
      href="https://github.com/omarhoblos"
      target="_blank"
      rel="noopener noreferrer"
      class="hover:text-fg transition-colors"
      aria-label="GitHub"
    >
      <Github />
    </a>
    <a
      href="https://www.linkedin.com/in/omar-hoblos-5a7aa653/"
      target="_blank"
      rel="noopener noreferrer"
      class="hover:text-fg transition-colors"
      aria-label="LinkedIn"
    >
      <Linkedin />
    </a>
  </div>
  <p class="mt-3">
    <a href="/how-it-works" class="text-primary hover:underline">{t('footer.documentation')}</a>
  </p>
  <p class="mt-3 font-mono text-xs">{t('footer.version', { version })}</p>
</footer>
