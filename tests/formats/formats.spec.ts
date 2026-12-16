// Every page fits the most used phones, tablets and desktop screens (see formats.ts).
// The register is empty in real life, so it is shown both empty and with one fictional case (served by page.route).
import { test, expect, type Page } from '@playwright/test';
import { FORMATS, expectFits, watchErrors } from './formats';

const CASE = {
  id: 'northwind-belgium',
  status: 'published',
  subject: { name: 'Northwind Outdoor Supplies', type: 'limited_company', registry: { country: 'BE', number: '0123.456.789', retrieved: '2026-11-01' } },
  claim: { text: 'Based in Belgium and guiding trips here year-round.', source_url: 'https://example.com/post/1', date_seen: '2026-10-20', archived_copy: 'https://archive.example/abc' },
  period: { claim_made: '2026-10-18', evidence_covers: { from: '2026-01-01', to: '2026-10-31' } },
  evidence: [
    { direction: 'contradicts_claim', description: 'Registry lists a seat abroad since 2024.', method: 'registry_lookup', date: '2026-11-01', source: 'Company registry' },
    { direction: 'supports_claim', description: 'Two trips in Belgium in July.', method: 'public_listing', source: 'Booking page', notes: 'Only summer dates checked.' },
  ],
  verdict: { result: 'not_supported', reasoning: 'The company is not based in Belgium.', reviewer: 'J. T.', decided: '2026-11-05' },
  log: [{ at: '2026-11-05', change: 'Published' }],
};
async function withCase(page: Page) {
  await page.route('**/cases/index.json', r => r.fulfill({ json: [CASE.id] }));
  await page.route(`**/cases/${CASE.id}.json`, r => r.fulfill({ json: CASE }));
}

for (const f of FORMATS) {
  test.describe(f.name, () => {
    test.use(f.use);

    test('register, case, submit form and help fit the screen', async ({ page }) => {
      const errors = watchErrors(page);
      await page.goto('/');
      await expect(page.getByText('No published claims yet')).toBeVisible();
      await expectFits(page, f.touch, '/ (empty)');

      await withCase(page);
      await page.goto('/');
      await expect(page.locator('#list article')).toHaveCount(1);
      await expectFits(page, f.touch, '/ (one case)');

      await page.getByRole('link', { name: /Northwind Outdoor Supplies/ }).click();
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Northwind Outdoor Supplies');
      await expectFits(page, f.touch, '/case');

      for (const path of ['/submit.html', '/help.html']) {
        await page.goto(path);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        await expectFits(page, f.touch, path);
      }
      expect(errors).toEqual([]);
    });
  });
}
