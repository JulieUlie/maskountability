import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const SITE = 'https://maskountability.julietous.workers.dev';
const PAGES = ['/', '/case', '/submit', '/help'];

async function expectNoViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([]);
}

test.describe('Head of every page', () => {
  for (const path of PAGES) {
    test(`${path}: canonical, description, share picture, theme colour and icon`, async ({ page, request }) => {
      await page.goto(path);

      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', SITE + path);
      expect((await page.locator('meta[name="description"]').getAttribute('content'))!.length).toBeGreaterThan(70);
      await expect(page.locator('meta[property="og:image:alt"]')).toHaveAttribute('content', /.+/);
      await expect(page.locator('meta[name="theme-color"]')).toHaveCount(2); // light and dark
      const icon = await page.locator('link[rel="apple-touch-icon"]').getAttribute('href');
      const res = await request.get(icon!); // the whole folder is the site: make sure it is really published
      expect(res.status()).toBe(200);
      expect(res.headers()['content-type']).toBe('image/png');
    });
  }

  test('the browser bar follows a chosen theme', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/');
    await page.keyboard.press('l');
    for (const m of await page.locator('meta[name="theme-color"]').all()) await expect(m).toHaveAttribute('content', '#1f1e1c');

    await page.goto('/help');
    for (const m of await page.locator('meta[name="theme-color"]').all()) await expect(m).toHaveAttribute('content', '#1f1e1c');
  });
});

test.describe('Unknown addresses', () => {
  for (const colorScheme of ['light', 'dark'] as const) {
    test(`get the 404 page in the ${colorScheme} theme, and its links work @mobile`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      const res = await page.goto('/no/such-page');

      expect(res!.status()).toBe(404);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page not found');
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
      await expectNoViolations(page);

      await page.getByRole('link', { name: 'See the published claims' }).click(); // from a deeper address, so relative links would break
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Company claims, checked against the evidence');
    });
  }

  test('a case that does not exist still has one page heading', async ({ page }) => {
    await page.goto('/case?id=does-not-exist');

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Case not found or not yet published.');
    await expectNoViolations(page);
  });
});

for (const path of ['/', '/submit', '/help']) {
  test(`${path} passes axe with best practices @mobile`, async ({ page }) => {
    await page.goto(path);
    await expectNoViolations(page);
  });
}

test('responses carry the basic security headers', async ({ request }) => {
  const headers = (await request.get('/')).headers();
  expect(headers['x-content-type-options']).toBe('nosniff');
  expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
});
