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

import type { en } from './messages/en';

/** Text by plural category. `other` is the one every language has. */
export type PluralForms = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };
export type Message = string | PluralForms;

type Messages = typeof en;
export type MessageKey = keyof Messages;

/** A language's text: any subset of the English messages, each of the same kind. */
export type Catalog = {
  [K in MessageKey]?: Messages[K] extends string ? string : PluralForms;
};

type Names<S> = S extends `${string}{${infer Name}}${infer Rest}` ? Name | Names<Rest> : never;
type ParamNames<M> = M extends string
  ? Names<M>
  : M extends { other: infer Text }
    ? Names<Text> | 'count'
    : never;

/**
 * What `t()` takes after the key: nothing for a fixed message, otherwise one
 * object with every placeholder. Read from the English text, so a missing or
 * misspelled parameter is a type error.
 */
export type MessageArgs<K extends MessageKey> = [ParamNames<Messages[K]>] extends [never]
  ? []
  : [params: { [P in ParamNames<Messages[K]>]: P extends 'count' ? number : string | number }];

export type MessageParams = Readonly<Record<string, string | number>>;

/** Keys of messages that take no parameters: what a table of labels can hold. */
export type PlainMessageKey = {
  [K in MessageKey]: MessageArgs<K> extends [] ? K : never;
}[MessageKey];
export type ParamMessageKey = Exclude<MessageKey, PlainMessageKey>;
