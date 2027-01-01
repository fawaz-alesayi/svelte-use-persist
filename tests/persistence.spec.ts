import { expect, test } from '@playwright/test';

test('the form in the root route "/" should be saved in localStorage and persisted on refresh', async ({
	page
}) => {
	const form = {
		title: 'Test Title',
		content: 'Test Content',
		date: '2021-01-01',
		phone: '1234567890',
		email: 'johndoe@example.com',
		url: 'https://example.com',
		number: '123',
		range: '50',
		color: '#ff0000',
		checkbox: 'on',
		selection: ['option1', 'option2'],
		radio: 'option2',
		password: 'password'
	} as const;

	await page.goto('/');

	await expect(page.getByTestId('my-form')).toBeVisible();

	await page.getByTestId('email').fill(form.email);
	await page.getByTestId('title').fill(form.title);
	await page.getByTestId('content').fill(form.content);
	await page.getByTestId('date').fill(form.date);
	await page.getByTestId('phone').fill(form.phone);
	await page.getByTestId('url').fill(form.url);
	await page.getByTestId('number').fill(form.number);
	await page.getByTestId('range').fill(form.range);
	await page.getByTestId('color').fill(form.color);
	await page.getByTestId('checkbox').check();
	await page.getByTestId('selection-option1').check();
	await page.getByTestId('selection-option2').check();
	await page.getByTestId('radio-option2').check();
	await page.getByTestId('password').fill(form.password);

	const _localStorage: Storage = await page.evaluate(() => {
		return localStorage;
	});

	expect(_localStorage['form-test']).toBeTruthy();

	const saved_form = JSON.parse(_localStorage['form-test']);

	expect(saved_form['password']).toBeUndefined();

	expect(saved_form).toEqual({
		...form,
		password: undefined
	});

	await page.reload();

	expect(await page.getByTestId('email').inputValue()).toStrictEqual(form.email);
	expect(await page.getByTestId('title').inputValue()).toStrictEqual(form.title);
	expect(await page.getByTestId('content').inputValue()).toStrictEqual(form.content);
	expect(await page.getByTestId('date').inputValue()).toStrictEqual(form.date);
	expect(await page.getByTestId('phone').inputValue()).toStrictEqual(form.phone);
	expect(await page.getByTestId('url').inputValue()).toStrictEqual(form.url);
	expect(await page.getByTestId('number').inputValue()).toStrictEqual(form.number);
	expect(await page.getByTestId('range').inputValue()).toStrictEqual(form.range);
	expect(await page.getByTestId('color').inputValue()).toStrictEqual(form.color);
	expect(await page.getByTestId('checkbox').isChecked()).toEqual(true);
	expect(await page.getByTestId('selection-option1').isChecked()).toEqual(true);
	expect(await page.getByTestId('selection-option2').isChecked()).toEqual(true);
	expect(await page.getByTestId('radio-option2').isChecked()).toEqual(true);
	// Shouldn't save password to localStorage by default
	expect(await page.getByTestId('password').inputValue()).toEqual('');
});

test('individually mounted checkboxes share all selections, including none', async ({ page }) => {
	await page.goto('/');
	const boxes = page.locator('[name=choices]');
	await boxes.first().check();
	await boxes.last().check();
	expect(await page.evaluate(() => JSON.parse(localStorage.choices))).toEqual({
		choices: ['one', 'two']
	});
	await page.reload();
	await expect(boxes.first()).toBeChecked();
	await expect(boxes.last()).toBeChecked();
	await boxes.first().uncheck();
	await boxes.last().uncheck();
	expect(await page.evaluate(() => JSON.parse(localStorage.choices))).toEqual({ choices: [] });
	await page.reload();
	await expect(page.locator('[name=choices]:checked')).toHaveCount(0);
});

test('restores the rune binding and clears selections on reset', async ({ page }) => {
	await page.goto('/');
	await page.getByTestId('selection-option1').check();
	await page.getByTestId('selection-option2').check();
	await page.reload();
	await expect(page.getByTestId('bound')).toHaveText('option1,option2');
	await page.getByTestId('reset').click();
	await page.reload();
	await expect(page.getByTestId('bound')).toBeEmpty();
	await expect(page.locator('[name=selection]:checked')).toHaveCount(0);
});

test('editing after external removal does not resurrect stale fields', async ({ page }) => {
	await page.goto('/');
	await page.getByTestId('selection-option1').check();
	await page.evaluate(() => localStorage.removeItem('form-test'));
	await page.getByTestId('title').fill('fresh');
	expect(await page.evaluate(() => JSON.parse(localStorage['form-test']))).toEqual({
		title: 'fresh'
	});
});

test('ignores cached passwords and selector-like field names', async ({ page }) => {
	await page.goto('/');
	await page.evaluate(() =>
		localStorage.setItem(
			'form-test',
			JSON.stringify({ password: 'old', '"]': 'invalid', title: 'valid' })
		)
	);
	await page.reload();
	await expect(page.getByTestId('password')).toHaveValue('');
	await expect(page.getByTestId('title')).toHaveValue('valid');
});

test('multiple selects save all values, then an empty array', async ({ page }) => {
	await page.goto('/');
	const select = page.getByTestId('select');
	await select.evaluate((node) => node.setAttribute('multiple', ''));
	await select.selectOption(['1', '3']);
	expect(await page.evaluate(() => JSON.parse(localStorage['form-test']).select)).toEqual([
		'1',
		'3'
	]);
	await select.selectOption([]);
	expect(await page.evaluate(() => JSON.parse(localStorage['form-test']).select)).toEqual([]);
});

test('legacy action restores standalone values even after malformed JSON', async ({ page }) => {
	await page.goto('/');
	await page.evaluate(() => localStorage.setItem('standalone', '{'));
	await page.reload();
	await page.getByTestId('discrete').fill('draft');
	await page.reload();
	await expect(page.getByTestId('discrete')).toHaveValue('draft');
});

test('reactive changes without input events restore in the same tab, then expire', async ({
	page
}) => {
	await page.clock.install();
	await page.goto('/');
	await page.getByText('Add one').click();
	await expect(page.getByTestId('count')).toHaveText('1');
	expect(await page.evaluate(() => localStorage.getItem('demo-count'))).toBeNull();
	await page.reload();
	await expect(page.getByTestId('count')).toHaveText('1');
	await page.clock.fastForward(61000);
	await page.reload();
	await expect(page.getByTestId('count')).toHaveText('0');
	await page.getByText('Add one').click();
	await expect(page.getByTestId('count')).toHaveText('1');
	await page.getByText('Forget saved count').click();
	await page.reload();
	await expect(page.getByTestId('count')).toHaveText('0');
});

test('controller saves silent changes, filters, restores, expires and clears', async ({ page }) => {
	await page.clock.install();
	await page.goto('/');
	const note = page.locator('#note');
	await note.fill('first');
	await page.locator('#private').fill('never persisted');
	await note.evaluate((el) => ((el as HTMLInputElement).value = 'manual'));
	await page.getByRole('button', { name: 'Save', exact: true }).click();
	expect(await page.evaluate(() => JSON.parse(localStorage['demo-note'])[1])).toEqual({
		note: 'manual'
	});
	await note.evaluate((el) => ((el as HTMLInputElement).value = 'unsaved'));
	await page.getByRole('button', { name: 'Restore', exact: true }).click();
	await expect(note).toHaveValue('manual');
	await page.clock.fastForward(61000);
	await page.reload();
	await expect(note).toHaveValue('');
	await note.fill('delete me');
	await page.getByRole('button', { name: 'Forget', exact: true }).click();
	await expect(note).toHaveValue('delete me');
	expect(await page.evaluate(() => localStorage.getItem('demo-note'))).toBeNull();
});
