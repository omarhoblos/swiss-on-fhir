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

import { i18n, t } from '#lib/i18n/i18n.svelte.ts';

/**
 * Small time helpers, replacing dayjs.
 *
 * dayjs was pulled in for exactly two things: dayjs.unix(exp) and
 * .diff(now, 'minute'). It also required an allowedCommonJsDependencies
 * entry in angular.json, and the old code read `expirationDate['$d']` --
 * a dayjs private field, which is the kind of thing that breaks on a minor
 * version bump.
 *
 * Both formatters follow the interface language, so call them where the text
 * is rendered.
 */

/** Epoch SECONDS (as JWT `exp` uses) to a Date. */
export function fromEpochSeconds(seconds: number): Date {
  return new Date(seconds * 1000);
}

export function formatAbsolute(date: Date): string {
  return new Intl.DateTimeFormat(i18n.formattingTag, {
    dateStyle: 'medium',
    timeStyle: 'long'
  }).format(date);
}

/** A length of time in its two largest units, without a sign. */
export function formatDuration(seconds: number): string {
  const total = Math.abs(Math.floor(seconds));

  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = total % 60;

  if (days > 0) return t('duration.days', { days, hours });
  if (hours > 0) return t('duration.hours', { hours, minutes });
  if (minutes > 0) return t('duration.minutes', { minutes, seconds: secs });
  return t('duration.seconds', { seconds: secs });
}

/** Seconds of clock disagreement worth surfacing as skew. */
export const CLOCK_SKEW_THRESHOLD_SECONDS = 30;
