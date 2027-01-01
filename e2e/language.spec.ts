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

import type { Page } from '@playwright/test';
import { en } from '../src/lib/i18n/messages/en';
import enDocs from '../static/locales/en-docs.json' with { type: 'json' };
import { expect, seedSession, stubDiscovery, test } from './fixtures';

/**
 * Most of this runs in the pseudo-language, accented English made from the
 * catalog, so switching is proven without depending on any translation.
 */
async function startIn(page: Page, locale: string) {
  // Only when nothing is saved, so a choice made in the test survives a reload.
  await page.addInitScript((value) => {
    if (!localStorage.getItem('swiss.language.v1')) {
      localStorage.setItem('swiss.language.v1', value);
    }
  }, locale);
}

const nav = (page: Page) => page.locator('nav').first();
const languageButton = (page: Page) =>
  nav(page).getByRole('button', { name: /: (English|Français|Pseudo)/ });

test.describe('language', () => {
  test('switches in place, keeping the page and what was typed', async ({ page }) => {
    await stubDiscovery(page);
    await startIn(page, 'en-XA');
    await page.goto('/fhir');
    const link = nav(page).locator('a[href="/fhir"]').first();
    await expect(link).not.toHaveText('FHIR API');

    // Both would be lost by a reload.
    await page.evaluate(() => Object.assign(window, { notReloaded: true }));
    const typed = page.locator('#request-panel input[type="text"]').first();
    await typed.fill('typed-before-switching');

    await languageButton(page).click();
    await page.getByRole('menuitemradio', { name: 'English' }).click();

    await expect(link).toHaveText('FHIR API');
    await expect(page.getByRole('button', { name: 'Language: English' })).toBeVisible();
    await expect(typed).toHaveValue('typed-before-switching');
    expect(await page.evaluate(() => 'notReloaded' in window)).toBe(true);

    await page.reload();
    await expect(link).toHaveText('FHIR API');
  });

  test('offers French, and says it is not translated yet', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Language: English' }).click();
    const french = page.getByRole('menuitemradio', { name: /Français/ });
    await expect(french).toContainText('not translated yet');
    await expect(page.getByRole('menuitemradio', { name: 'English' })).toBeFocused();
    await expect(page.getByRole('menuitemradio', { name: /Pseudo/ })).toHaveCount(0);
    await french.click();

    await expect(page.getByRole('button', { name: 'Language: Français' })).toBeVisible();
    // The text is still English, so the page must not claim to be French.
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(nav(page).getByRole('link', { name: 'Diagnostics' })).toBeVisible();

    await page.reload();
    await expect(page.getByRole('button', { name: 'Language: Français' })).toBeVisible();
  });

  test('everything shared by all pages comes from the catalog', async ({ page }) => {
    await stubDiscovery(page);
    await seedSession(page);
    await startIn(page, 'en-XA');
    await page.goto('/');
    await page.locator('aside button[aria-expanded]').first().click();
    await nav(page).getByTestId('environment-picker').click();
    await expect(page.getByRole('menu')).toBeVisible();

    // The pseudo-language accents every vowel, so a word of plain letters
    // with a vowel in it was written in the markup. Names are not translated.
    const names = ['Swiss', 'on', 'FHIR', 'EN', 'Default', 'Omar', 'Hoblos'];
    const leaks = await page.evaluate(
      (allowed) => {
        const found: string[] = [];
        for (const root of document.querySelectorAll('nav, footer, aside')) {
          const texts = [root.textContent ?? ''];
          for (const el of [root, ...root.querySelectorAll('*')]) {
            for (const name of ['aria-label', 'title', 'placeholder']) {
              texts.push(el.getAttribute(name) ?? '');
            }
          }
          for (const word of texts.join(' ').split(/[^\p{L}]+/u)) {
            if (/^[a-z]+$/i.test(word) && /[aeiou]/i.test(word) && !allowed.includes(word)) {
              found.push(word);
            }
          }
        }
        return found;
      },
      [...names, 'GitHub', 'LinkedIn', 'Pseudo']
    );
    expect(leaks).toEqual([]);
  });

  for (const width of [402, 768]) {
    test(`every page is in the chosen language and fits at ${width}px`, async ({ page }) => {
      await stubDiscovery(page);
      await seedSession(page);
      await startIn(page, 'en-XA');
      await page.setViewportSize({ width, height: 800 });
      for (const path of [
        '/',
        '/config',
        '/diagnostics',
        '/launch',
        '/fhir',
        '/callback',
        '/how-it-works'
      ]) {
        await page.goto(path);
        await expect(page.locator('main h1'), path).toHaveText(/^\[.*\]$/);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth
        );
        expect(overflow, path).toBe(0);
      }
    });
  }

  for (const width of [402, 768, 1280]) {
    test(`longer text does not push the page sideways at ${width}px`, async ({ page }) => {
      await stubDiscovery(page);
      await seedSession(page);
      await startIn(page, 'en-XA');
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/how-it-works');
      // On a phone the language is in the menu.
      if (width < 768) await nav(page).locator('[aria-controls="main-menu"]').click();
      await expect(languageButton(page)).toBeInViewport({ ratio: 1 });
      await expect(nav(page).getByTestId('environment-picker')).toBeInViewport({ ratio: 1 });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth
      );
      expect(overflow).toBe(0);
    });
  }
});

test.describe('served translations', () => {
  const serve = (page: Page, file: string, messages: object) =>
    page.route(`**/locales/${file}.json`, (route) =>
      route.fulfill({ contentType: 'application/json', body: JSON.stringify(messages) })
    );
  const choose = async (page: Page, name: RegExp) => {
    await languageButton(page).click();
    await page.getByRole('menuitemradio', { name }).click();
  };

  test('an edited file shows after a refresh', async ({ page }) => {
    await serve(page, 'fr', { 'nav.config': 'Réglages' });
    await page.goto('/');
    await choose(page, /Français/);
    const link = nav(page).locator('a[href="/config"]').first();
    await expect(link).toHaveText('Réglages');
    // The rest is still English, so the page is not announced as French.
    await expect(nav(page).getByRole('link', { name: 'Diagnostics' })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');

    await serve(page, 'fr', { 'nav.config': 'Configuration' });
    await page.reload();
    await expect(link).toHaveText('Configuration');
  });

  test('en.json rewords the built-in English', async ({ page }) => {
    await serve(page, 'en', { 'nav.launch': 'Sign in' });
    await page.goto('/');
    await expect(nav(page).locator('a[href="/launch"]').first()).toHaveText('Sign in');
    await expect(nav(page).getByRole('link', { name: 'Diagnostics' })).toBeVisible();
  });

  test('a message that cannot be used is shown in English and reported on Config', async ({
    page
  }) => {
    await serve(page, 'fr', { 'environment.button': 'Env : {nom}', 'nav.launch': 'Lancer' });
    await page.goto('/config');
    await choose(page, /Français/);
    await expect(nav(page).locator('a[href="/launch"]').first()).toHaveText('Lancer');
    await expect(page.getByRole('button', { name: 'Environment: Default' })).toBeVisible();
    await expect(
      page.getByText(/fr\.json: "environment\.button" has an unknown \{nom\}/)
    ).toBeVisible();
  });

  test('markup in a translation is shown, never run', async ({ page }) => {
    const text = '<img src=x onerror="window.ran = true">';
    await serve(page, 'en', { 'config.title': text, 'config.framesDev': text });
    await page.goto('/config');
    await expect(page.locator('main h1')).toHaveText(text);
    expect(await page.evaluate(() => 'ran' in window)).toBe(false);
  });

  test('missing files leave the built-in English', async ({ page }) => {
    await page.route('**/locales/*.json', (route) => route.fulfill({ status: 404 }));
    for (const [path, heading] of [
      ['/config', 'Configuration'],
      ['/how-it-works', 'Swiss on FHIR Documentation']
    ] as const) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
      await expect(page.getByText('Some translations could not be used')).toHaveCount(0);
    }
  });

  test('the documentation has files of its own, loaded only for its page', async ({ page }) => {
    const asked: string[] = [];
    page.on('request', (request) => {
      if (request.url().includes('-docs.json')) asked.push(request.url());
    });
    await serve(page, 'fr-docs', {
      ...enDocs,
      'page.title': 'Documentation de Swiss',
      'shape.clientSideSPAServedBy': 'Application xylophone, servie par nginx'
    });
    await page.goto('/');
    await choose(page, /Français/);
    expect(asked).toEqual([]);

    await page.locator('footer a[href="/how-it-works"]').click();
    await expect(page.locator('main h1')).toHaveText('Documentation de Swiss');
    await expect(page.locator('article')).toHaveAttribute('lang', 'fr');

    // The search follows the language, there and back.
    const search = page.getByRole('searchbox');
    const links = page.locator('main nav').getByRole('link');
    await search.fill('xylophone');
    await expect(links).toHaveCount(1);
    await choose(page, /English/);
    await expect(page.locator('main h1')).toHaveText('Swiss on FHIR Documentation');
    await expect(links).toHaveCount(0);
  });

  test('en-docs.json rewords the documentation, and its mistakes are listed there', async ({
    page
  }) => {
    await serve(page, 'en-docs', { 'page.title': 'Our notes', 'page.openFile': 'Open it' });
    await page.goto('/how-it-works');
    await expect(page.locator('main h1')).toHaveText('Our notes');
    await expect(
      page.getByText(/en-docs\.json: "page\.openFile" is missing \{path\}/)
    ).toBeVisible();
    await expect(page.getByRole('heading', { name: 'The container' })).toBeVisible();
  });

  test.describe('in a French browser', () => {
    test.use({ locale: 'fr-CA' });

    test('a finished translation is used without being picked', async ({ page }) => {
      await serve(page, 'fr', en);
      await page.goto('/');
      await expect(page.getByRole('button', { name: 'Language: Français' })).toBeVisible();
      await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
    });

    test('an unfinished one is not', async ({ page }) => {
      await serve(page, 'fr', { 'nav.config': 'Réglages' });
      await page.goto('/');
      await expect(page.getByRole('button', { name: 'Language: English' })).toBeVisible();
    });
  });
});
