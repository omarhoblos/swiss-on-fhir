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

<script lang="ts" generics="K extends PlainMessageKey | ParamMessageKey">
  import { template } from './i18n.svelte.ts';
  import RichText from './RichText.svelte';
  import type { MessageArgs, MessageParams, ParamMessageKey, PlainMessageKey } from './types.ts';

  /**
   * A message whose sentence holds `code`, **strong**, _em_ or a link, kept
   * whole so a translation can order it freely. A link is written
   * `[its text](name)`, and `links` says where each name goes.
   */
  let {
    key,
    params,
    links
  }: {
    key: K;
    links?: Record<string, string>;
  } & (MessageArgs<K> extends [infer P] ? { params: P } : { params?: undefined }) = $props();

  const values = $derived((params ?? {}) as MessageParams);
</script>

<RichText template={template(key, values)} {values} {links} />
