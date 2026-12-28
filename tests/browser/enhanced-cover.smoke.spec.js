const { expect, test } = require('@playwright/test');

const fixtureUrl = process.env.RAN_ENHANCED_COVER_E2E_URL;
const staticFixtureUrl = process.env.RAN_ENHANCED_COVER_STATIC_E2E_URL;
const surfaceFixtureUrl = process.env.RAN_ENHANCED_COVER_SURFACE_E2E_URL;
const nestedFixtureUrl = process.env.RAN_ENHANCED_COVER_NESTED_E2E_URL;

test('a reduced-motion visitor receives a paused, labelled video control', async ({
	page,
}) => {
	test.skip(
		!fixtureUrl,
		'Set RAN_ENHANCED_COVER_E2E_URL to a published post containing a video Enhanced Cover block.'
	);

	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto(fixtureUrl);

	const cover = page.locator('.wp-block-ran-enhanced-cover').first();
	const video = cover.locator('video.ran-enhanced-cover__media');
	const control = cover.getByRole('button', { name: 'Play' });

	await expect(cover).toHaveClass(/is-paused/);
	await expect(video).not.toHaveAttribute('autoplay', '');
	await expect(video).toHaveAttribute('aria-hidden', 'true');
	await expect(control).toBeVisible();
	await control.focus();
	await expect(control).toBeFocused();
	expect(await video.evaluate((element) => element.paused)).toBe(true);
});

test('a reduced-motion visitor keeps the poster when the script runs late', async ({
	page,
}) => {
	test.skip(
		!fixtureUrl,
		'Set RAN_ENHANCED_COVER_E2E_URL to a published post containing a video Enhanced Cover block.'
	);

	// Seeking a video that has loaded replaces its poster with the first frame.
	await page.addInitScript(() => {
		window.ranVideoSeeks = 0;
		document.addEventListener(
			'seeking',
			() => {
				window.ranVideoSeeks++;
			},
			true
		);
	});
	await page.route(
		/\/build\/blocks\/enhanced-cover\/view\.js(?:\?|$)/,
		async (route) => {
			await new Promise((resolve) => setTimeout(resolve, 1000));
			await route.continue();
		}
	);
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto(fixtureUrl);

	const cover = page.locator('.wp-block-ran-enhanced-cover').first();

	await expect(cover).toHaveClass(/is-paused/);
	expect(await page.evaluate(() => window.ranVideoSeeks)).toBe(0);
});

test('pause reaches every tab, but play stays in its own', async ({
	context,
}) => {
	test.skip(
		!fixtureUrl,
		'Set RAN_ENHANCED_COVER_E2E_URL to a published post containing a video Enhanced Cover block.'
	);

	/**
	 * Open the video fixture in a new tab.
	 *
	 * @param {'reduce'|'no-preference'} reducedMotion Motion preference to emulate.
	 * @return {Promise<import('@playwright/test').Page>} Loaded tab.
	 */
	async function openTab(reducedMotion) {
		const tab = await context.newPage();

		await tab.emulateMedia({ reducedMotion });
		await tab.goto(fixtureUrl);

		return tab;
	}

	/**
	 * Find the first cover in a tab.
	 *
	 * @param {import('@playwright/test').Page} tab Loaded tab.
	 * @return {import('@playwright/test').Locator} Block wrapper.
	 */
	function coverIn(tab) {
		return tab.locator('.wp-block-ran-enhanced-cover').first();
	}

	const pressed = await openTab('no-preference');
	const following = await openTab('no-preference');
	const reduced = await openTab('reduce');

	await expect(coverIn(following)).not.toHaveClass(/is-paused/);
	await expect(coverIn(reduced)).toHaveClass(/is-paused/);

	// Pressing play in the reduced-motion tab is a choice, so it plays there.
	await coverIn(reduced).getByRole('button', { name: 'Play' }).click();
	await expect(coverIn(reduced)).not.toHaveClass(/is-paused/);

	// Pause reaches every tab.
	await coverIn(pressed).getByRole('button', { name: 'Pause' }).click();
	await expect(coverIn(following)).toHaveClass(/is-paused/);
	await expect(coverIn(reduced)).toHaveClass(/is-paused/);

	// Play starts only the video the visitor chose.
	await coverIn(pressed).getByRole('button', { name: 'Play' }).click();
	await expect(coverIn(pressed)).not.toHaveClass(/is-paused/);
	await expect(coverIn(following)).toHaveClass(/is-paused/);
	await expect(coverIn(reduced)).toHaveClass(/is-paused/);
	expect(
		await coverIn(reduced)
			.locator('video.ran-enhanced-cover__media')
			.evaluate((element) => element.paused)
	).toBe(true);
});

test('turning on reduced motion pauses a playing video', async ({ page }) => {
	test.skip(
		!fixtureUrl,
		'Set RAN_ENHANCED_COVER_E2E_URL to a published post containing a video Enhanced Cover block.'
	);

	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await page.goto(fixtureUrl);

	const cover = page.locator('.wp-block-ran-enhanced-cover').first();
	const video = cover.locator('video.ran-enhanced-cover__media');

	/**
	 * Read whether the video itself is paused.
	 *
	 * @return {Promise<boolean>} Whether playback is paused.
	 */
	function isVideoPaused() {
		return video.evaluate((element) => element.paused);
	}

	await expect(cover.getByRole('button', { name: 'Pause' })).toBeVisible();
	await expect.poll(isVideoPaused).toBe(false);

	await page.emulateMedia({ reducedMotion: 'reduce' });
	await expect(cover.getByRole('button', { name: 'Play' })).toBeVisible();
	expect(await isVideoPaused()).toBe(true);

	// The browser setting is not the visitor's saved choice for this site.
	expect(
		await page.evaluate(() =>
			window.localStorage.getItem('ranEnhancedCoverPaused')
		)
	).toBeNull();

	// Turning it off again does not start the video, but the button still does.
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await page.waitForFunction(
		() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches
	);
	await expect(cover).toHaveClass(/is-paused/);
	expect(await isVideoPaused()).toBe(true);
	await cover.getByRole('button', { name: 'Play' }).click();
	await expect.poll(isVideoPaused).toBe(false);
});

test('the no-JavaScript response remains understandable and paused', async ({
	browser,
}) => {
	test.skip(
		!fixtureUrl,
		'Set RAN_ENHANCED_COVER_E2E_URL to a published post containing a video Enhanced Cover block.'
	);

	const context = await browser.newContext({ javaScriptEnabled: false });
	const page = await context.newPage();

	await page.goto(fixtureUrl);

	const cover = page.locator('.wp-block-ran-enhanced-cover').first();
	const video = cover.locator('video.ran-enhanced-cover__media');

	await expect(cover).toHaveClass(/is-paused/);
	await expect(video).not.toHaveAttribute('autoplay', '');
	await expect(cover.locator('.ran-enhanced-cover__toggle')).toBeHidden();
	await expect(video).toHaveAttribute('tabindex', '-1');

	await context.close();
});

test('nested covers each keep their own button, and play starts only one', async ({
	page,
}) => {
	test.skip(
		!nestedFixtureUrl,
		'Set RAN_ENHANCED_COVER_NESTED_E2E_URL to a published post with one video Enhanced Cover inside another.'
	);

	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto(nestedFixtureUrl);

	const outer = page.locator('.wp-block-ran-enhanced-cover').first();
	const inner = outer.locator('.wp-block-ran-enhanced-cover').first();
	const outerControl = outer.locator('> .ran-enhanced-cover__toggle');
	const innerControl = inner.locator('> .ran-enhanced-cover__toggle');

	await expect(outerControl).toBeVisible();
	await expect(innerControl).toBeVisible();

	await outerControl.click();
	await expect(outerControl).toHaveAccessibleName('Pause');
	await expect(innerControl).toHaveAccessibleName('Play');
	expect(
		await inner
			.locator('> video.ran-enhanced-cover__media')
			.evaluate((element) => element.paused)
	).toBe(true);

	/**
	 * Read whether the site remembers that the visitor paused video.
	 *
	 * @return {Promise<string|null>} Saved value.
	 */
	function savedPause() {
		return page.evaluate(() =>
			window.localStorage.getItem('ranEnhancedCoverPaused')
		);
	}

	// A saved pause lasts until no video is left waiting.
	await outerControl.click();
	expect(await savedPause()).toBe('true');
	await outerControl.click();
	await expect(outerControl).toHaveAccessibleName('Pause');
	expect(await savedPause()).toBe('true');

	await innerControl.click();
	await expect(innerControl).toHaveAccessibleName('Pause');
	expect(await savedPause()).toBeNull();

	// Pause stops both.
	await outerControl.click();
	await expect(outerControl).toHaveAccessibleName('Play');
	await expect(innerControl).toHaveAccessibleName('Play');

	// It also reaches another tab when an earlier pause is still saved.
	const otherTab = await page.context().newPage();

	await otherTab.emulateMedia({ reducedMotion: 'reduce' });
	await otherTab.goto(nestedFixtureUrl);

	const otherControl = otherTab
		.locator('.wp-block-ran-enhanced-cover')
		.first()
		.locator('> .ran-enhanced-cover__toggle');

	await otherControl.click();
	await outerControl.click();
	await expect(otherControl).toHaveAccessibleName('Pause');
	expect(await savedPause()).toBe('true');
	await outerControl.click();
	await expect(otherControl).toHaveAccessibleName('Play');
});

test('long text stays readable and clear of the button', async ({ page }) => {
	test.skip(
		!fixtureUrl,
		'Set RAN_ENHANCED_COVER_E2E_URL to a published post containing a video Enhanced Cover block.'
	);

	await page.setViewportSize({ width: 320, height: 256 });
	await page.goto(fixtureUrl);

	// Stands in for a theme that gives buttons dark text.
	await page.addStyleTag({
		content:
			'.wp-block-button__link.wp-block-button__link { color: rgb(0, 0, 0); }',
	});

	const cover = page.locator('.wp-block-ran-enhanced-cover').first();

	await expect(cover.locator('> .ran-enhanced-cover__toggle')).toBeVisible();

	const result = await cover.evaluate((root) => {
		const content = root.querySelector('.ran-enhanced-cover__content');
		const button = root.querySelector('.ran-enhanced-cover__toggle');

		content.innerHTML = `<h2>Heading</h2><a class="wp-block-button__link" href="#y" style="background: #fff">Old button</a><p>${'Long words '.repeat(60)}<a href="#x">Link</a></p>`;

		const textBottom = content
			.querySelector('p')
			.getBoundingClientRect().bottom;

		return {
			colors: ['h2', 'p', 'p a'].map(
				(name) =>
					window.getComputedStyle(content.querySelector(name)).color
			),
			buttonColor: window.getComputedStyle(button).color,
			gap: button.getBoundingClientRect().top - textBottom,
		};
	});

	expect(new Set(result.colors)).toEqual(new Set(['rgb(255, 255, 255)']));
	expect(result.gap).toBeGreaterThanOrEqual(0);

	// Some themes give buttons their own light color, which is as easy to read.
	expect(
		Math.min(...result.buttonColor.match(/\d+/g).slice(0, 3).map(Number))
	).toBeGreaterThanOrEqual(200);

	// Themes often change a link again when it's pointed at or focused.
	const link = cover.getByRole('link', { name: 'Link' });

	await link.focus();
	await expect(link).toHaveCSS('color', 'rgb(255, 255, 255)');
	await expect(link).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
	await link.hover();
	await expect(link).toHaveCSS('color', 'rgb(255, 255, 255)');

	// Buttons from older content keep their own text color and background.
	const oldButton = cover.getByRole('link', { name: 'Old button' });

	await expect(oldButton).toHaveCSS('color', 'rgb(0, 0, 0)');

	await oldButton.focus();
	await expect(oldButton).toHaveCSS('background-color', 'rgb(255, 255, 255)');
});

test('a cover with a video requests the player runtime', async ({ page }) => {
	test.skip(
		!fixtureUrl,
		'Set RAN_ENHANCED_COVER_E2E_URL to a published post containing a video Enhanced Cover block.'
	);

	const runtimeRequests = [];
	page.on('request', (request) => {
		if (
			/\/build\/blocks\/enhanced-cover\/view\.js(?:\?|$)/.test(
				request.url()
			)
		) {
			runtimeRequests.push(request.url());
		}
	});

	await page.goto(fixtureUrl, { waitUntil: 'load' });

	await expect(
		page
			.locator(
				'.wp-block-ran-enhanced-cover video.ran-enhanced-cover__media'
			)
			.first()
	).toBeVisible();
	expect(runtimeRequests).toHaveLength(1);
});

test('a poster-only or empty cover omits player controls and runtime', async ({
	page,
}) => {
	test.skip(
		!staticFixtureUrl,
		'Set RAN_ENHANCED_COVER_STATIC_E2E_URL to a published post containing a poster-only or empty Enhanced Cover block.'
	);

	const runtimeRequests = [];
	page.on('request', (request) => {
		if (
			/\/build\/blocks\/enhanced-cover\/view\.js(?:\?|$)/.test(
				request.url()
			)
		) {
			runtimeRequests.push(request.url());
		}
	});

	await page.goto(staticFixtureUrl, { waitUntil: 'load' });

	const cover = page.locator('.wp-block-ran-enhanced-cover').first();
	await expect(cover.locator('video.ran-enhanced-cover__media')).toHaveCount(
		0
	);
	await expect(cover.locator('.ran-enhanced-cover__toggle')).toHaveCount(0);
	expect(runtimeRequests).toEqual([]);
});

test('a transparent-media cover retains its independent brand-purple surface', async ({
	page,
}) => {
	test.skip(
		!surfaceFixtureUrl,
		'Set RAN_ENHANCED_COVER_SURFACE_E2E_URL to a transparent-media Enhanced Cover with the brand-purple background colour.'
	);

	await page.goto(surfaceFixtureUrl, { waitUntil: 'load' });

	const cover = page.locator('.wp-block-ran-enhanced-cover').first();
	const style = await cover.getAttribute('style');

	expect(style).toContain(
		'--ran-enhanced-cover-background:var(--wp--preset--color--brand-purple, transparent)'
	);
	await expect(cover.locator('.ran-enhanced-cover__wash')).toHaveCount(1);
});
