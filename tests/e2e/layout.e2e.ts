import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator } from '@playwright/test';
import { oldHostsRequested, sidewaysOverflow } from './helpers';

// Every page shows the header, nav and footer from src/routes/+layout.svelte (GGW-1).

// Each page's name in the nav, and its h1.
const PAGES = [
	{ path: '/', name: 'Home', heading: 'Experience Pure Ethiopian Coffee' },
	{ path: '/about', name: 'About', heading: 'About Us' },
	{
		path: '/shop',
		name: 'Shop',
		heading: 'Guzzling Goat Whole Bean Medium Roast Ethiopian Coffee'
	},
	{ path: '/wholesale', name: 'Wholesale', heading: 'Wholesale' },
	{ path: '/contact', name: 'Contact', heading: 'Contact Us' }
];

// The privacy policy (GGW-18), which the footer links to instead of the nav, and its h1.
const PRIVACY = { path: '/privacy', heading: 'Privacy Policy' };

// An address with no page, which shows the error page (GGW-16) in the same layout, and its h1.
const MISSING = { path: '/no-such-page', heading: 'This page has wandered off' };

for (const width of [375, 768, 1280]) {
	test.describe(`at ${width}px wide`, () => {
		test.use({ viewport: { width, height: 800 } });

		for (const { path, heading } of [...PAGES, PRIVACY, MISSING]) {
			test(`${path} shows the header, logo, nav, footer and its heading`, async ({ page }) => {
				await page.goto(path);
				const header = page.getByRole('banner');
				const logo = header.getByRole('link', { name: 'Guzzling Goat Coffee' }).getByRole('img');
				await expect(logo).toBeVisible();
				// The image loaded, rather than showing as broken.
				await expect
					.poll(() => logo.evaluate((img: HTMLImageElement) => img.naturalWidth))
					.toBeGreaterThan(0);
				const nav = header.getByRole('navigation');
				for (const link of PAGES) {
					await expect(nav.getByRole('link', { name: link.name, exact: true })).toBeVisible();
				}
				await expect(page.getByRole('contentinfo')).toBeVisible();
				await expect(
					page.getByRole('heading', { level: 1, name: heading, exact: true })
				).toBeVisible();
				expect(await sidewaysOverflow(page)).toBe(0);
			});
		}
	});
}

// Every page's footer links to the privacy policy (GGW-18).

for (const { path } of [...PAGES, PRIVACY, MISSING]) {
	test(`${path} links to the privacy policy from its footer`, async ({ page }) => {
		await page.goto(path);
		await page
			.getByRole('contentinfo')
			.getByRole('link', { name: 'Privacy Policy', exact: true })
			.click();
		await expect(page).toHaveURL('/privacy');
		await expect(
			page.getByRole('heading', { level: 1, name: 'Privacy Policy', exact: true })
		).toBeVisible();
	});
}

test('the logo goes to the home page', async ({ page }) => {
	await page.goto('/about');
	await page.getByRole('banner').getByRole('link', { name: 'Guzzling Goat Coffee' }).click();
	await expect(page).toHaveURL('/');
	await expect(
		page.getByRole('heading', { level: 1, name: 'Experience Pure Ethiopian Coffee', exact: true })
	).toBeVisible();
});

// The header logo's file is under 30 KB, with at least 3 pixels for each pixel it's shown at, so it
// looks sharp on a 3x phone screen and on desktop (GGW-19). The header shows it biggest on the
// widest windows, so a file sharp there is sharp on a phone too.

test.describe('at 2560px wide', () => {
	test.use({ viewport: { width: 2560, height: 800 } });

	test('the header logo is under 30 KB and sharp on a 3x screen', async ({ page, request }) => {
		await page.goto('/');
		const logo = page.getByRole('banner').getByRole('img', { name: 'Guzzling Goat Coffee' });
		const { src, natural, shown } = await logo.evaluate(async (img: HTMLImageElement) => {
			await img.decode();
			const { width, height } = img.getBoundingClientRect();
			return {
				src: img.currentSrc,
				natural: { width: img.naturalWidth, height: img.naturalHeight },
				shown: { width, height }
			};
		});
		expect((await (await request.get(src)).body()).length, 'file size').toBeLessThan(30_000);
		expect(natural.width, 'width').toBeGreaterThanOrEqual(3 * shown.width);
		expect(natural.height, 'height').toBeGreaterThanOrEqual(3 * shown.height);
	});
});

// The logo and nav, and the footer's columns, line up with the page content, a column at most
// 1,280px wide in the middle of the window (GGW-13).

for (const width of [375, 768, 1280, 1440, 1920, 2560]) {
	test.describe(`at ${width}px wide`, () => {
		test.use({ viewport: { width, height: 800 } });

		test('/ lines up the header and footer with the page content', async ({ page }) => {
			await page.goto('/');
			// The fonts set where the nav wraps, so measure after they've loaded.
			await page.evaluate(async () => {
				await document.fonts.ready;
			});
			const content = await edges(page.getByRole('main').locator('.wrap').first());
			const header = page.getByRole('banner');
			const logo = await edges(header.getByRole('img', { name: 'Guzzling Goat Coffee' }));
			const wholesale = await edges(header.getByRole('link', { name: 'Wholesale', exact: true }));
			const columns = page.getByRole('contentinfo').locator('.wrap > *');
			expect(logo.left, 'logo').toBe(content.left);
			expect(wholesale.right, 'Wholesale button').toBe(content.right);
			expect((await edges(columns.first())).left, 'first footer column').toBe(content.left);
			expect((await edges(columns.last())).right, 'last footer column').toBe(content.right);
			// The page content stays where it was before the header and footer moved to line up.
			if (width === 1920) expect(content).toEqual({ left: 320, right: 1600 });
		});
	});
}

// Every page links the favicon and apple-touch-icon from src/app.html, and loads nothing from the
// old WordPress site or its hosting (GGW-3).

for (const { path } of [...PAGES, PRIVACY, MISSING]) {
	test(`${path} links a favicon and apple-touch-icon that load`, async ({ page, request }) => {
		await page.goto(path);
		for (const rel of ['icon', 'apple-touch-icon']) {
			const link = page.locator(`head link[rel="${rel}"]`);
			const href = await link.evaluate((el: HTMLLinkElement) => el.href);
			expect((await request.get(href)).status(), rel).toBe(200);
		}
	});

	test(`${path} loads nothing from the old WordPress hosting`, async ({ page }) => {
		expect(await oldHostsRequested(page, path)).toEqual([]);
	});
}

// Every page's text, links included, passes axe's check for WCAG AA's color contrast (GGW-15).

for (const { path } of [...PAGES, PRIVACY, MISSING]) {
	test(`${path} passes axe's color contrast check`, async ({ page }) => {
		await page.goto(path);
		const { violations } = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
		expect(violations).toEqual([]);
	});
}

/** Where an element starts and ends, in pixels from the left edge of the window. */
async function edges(locator: Locator) {
	const box = (await locator.boundingBox())!;
	return { left: box.x, right: box.x + box.width };
}
