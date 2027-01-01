import { test, expect } from '@playwright/test';
import { build } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

let code: string;
test.beforeAll(async () => {
	const bundles = await build({
		configFile: false,
		plugins: [svelte()],
		logLevel: 'error',
		build: {
			write: false,
			lib: { entry: 'tests/fixture-entry.js', formats: ['iife'], name: 'Fixture' }
		}
	});
	const bundle = Array.isArray(bundles) ? bundles[0] : bundles;
	if (!('output' in bundle)) throw new Error('Expected a single fixture bundle');
	code = bundle.output[0].code;
});
test.beforeEach(async ({ page }) => {
	await page.route('**/fixture', (route) =>
		route.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' })
	);
	await page.goto('/fixture');
	await page.addScriptTag({ content: code });
});
test('manual snapshots, stale radio defaults and nullable state on teardown', async ({ page }) => {
	await expect(page.locator('[name=qty]')).toHaveValue('5');
	await expect(page.locator('[value=default]')).toBeChecked();
	await page.locator('[value=other]').check();
	await page.locator('[value=other]').evaluate((el) => ((el as HTMLInputElement).checked = false));
	await page.getByText('Snapshot').click();
	await expect(page.locator('pre')).toHaveText('{"qty":"5"}');
	await page.getByText('Read', { exact: true }).click();
	await expect(page.locator('[name=intent]').first()).toHaveValue('Save draft');
	await page.evaluate(() => {
		document.querySelector('button')?.click();
		document.dispatchEvent(new Event('dispose'));
	});
	await page.reload();
	await page.addScriptTag({ content: code });
	await expect(page.locator('output')).toHaveText('selected');
});

test('a standalone radio snapshot preserves its selected sibling', async ({ page }) => {
	await page.locator('[value=b]').check();
	await page.getByText('Save radios').click();
	expect(await page.evaluate(() => JSON.parse(localStorage.radio))).toEqual({ solo: 'b' });
});

for (const action of ['clear', 'save', 'edit']) {
	test('parent removes child during ' + action, async ({ page }) => {
		await page.evaluate(() => {
			localStorage.text = JSON.stringify({ value: 'old' });
			localStorage.object = JSON.stringify({ value: { text: 'old' } });
		});
		await page.reload();
		await page.addScriptTag({ content: code });
		const button = page.getByRole('button', { name: action, exact: true });
		await button.click();
		await expect(button).toHaveCount(0);
		const stored = await page.evaluate(() => [
			localStorage.getItem('text'),
			localStorage.getItem('object')
		]);
		expect(stored).toEqual(
			action === 'clear'
				? [null, null]
				: [JSON.stringify({ value: 'new' }), JSON.stringify({ value: { text: 'new' } })]
		);
	});
}
