import { expect, test, type Page } from '@playwright/test';

// The error page (GGW-16): an address with no page answers 404 with an on-brand message and links
// back into the site, and any other error shows the same page with its own words. layout.e2e.ts
// checks its header, footer, width and contrast along with the site's pages.

// A made-up address, and an old WordPress URL that the redirects in src/hooks.server.ts miss.
for (const path of ['/no-such-page', '/product-category/coffee/']) {
	test(`${path} answers 404 with the page-not-found message and links back`, async ({ page }) => {
		const response = await page.goto(path);
		expect(response?.status()).toBe(404);
		await expectTitle(page, 'Page Not Found | Guzzling Goat Coffee');
		const main = page.getByRole('main');
		await expect(main.getByText('Error 404', { exact: true })).toBeVisible();
		await expect(
			main.getByRole('heading', { level: 1, name: 'This page has wandered off', exact: true })
		).toBeVisible();
		await expect(
			main.getByText(
				"Like a goat that's strayed from the herd, the page you're looking for isn't here.",
				{ exact: true }
			)
		).toBeVisible();
		await expectLinksBack(page);
	});
}

test('other errors, such as a 405, show the same page with their own message', async ({ page }) => {
	// The home page takes no form posts, so SvelteKit answers one with 405 Method Not Allowed and
	// shows the error page. The form is on the site, so SvelteKit's cross-site check lets it through.
	await page.goto('/');
	await page.evaluate(() => {
		const form = '<form method="post"><button>Post</button></form>';
		document.body.insertAdjacentHTML('beforeend', form);
	});
	const posted = page.waitForResponse((response) => response.request().method() === 'POST');
	await page.getByRole('button', { name: 'Post', exact: true }).click();
	expect((await posted).status()).toBe(405);
	// The error page's title, not the home page's, and none of the home page's other head tags.
	await expectTitle(page, 'Something Went Wrong | Guzzling Goat Coffee');
	await expect(page.locator('head link[rel="canonical"]')).toHaveCount(0);
	const main = page.getByRole('main');
	await expect(main.getByText('Error 405', { exact: true })).toBeVisible();
	await expect(
		main.getByRole('heading', { level: 1, name: 'Sorry, something went wrong', exact: true })
	).toBeVisible();
	await expect(
		main.getByText('Please try again in a moment, or find your way from here.', { exact: true })
	).toBeVisible();
	await expectLinksBack(page);
});

test('the error page leads back into the site, which then has its own title', async ({ page }) => {
	await page.goto('/no-such-page');
	await page.getByRole('main').getByRole('link', { name: 'Back to home', exact: true }).click();
	await expect(page).toHaveURL('/');
	await expect(
		page.getByRole('heading', { level: 1, name: 'Experience Pure Ethiopian Coffee', exact: true })
	).toBeVisible();
	await expectTitle(page, 'Guzzling Goat Coffee | Grown and Roasted in Ethiopia');
});

/** The page has this title, and only this one: the layout's and the error page's never add up. */
async function expectTitle(page: Page, title: string) {
	await expect(page).toHaveTitle(title);
	await expect(page.locator('head title')).toHaveCount(1);
}

/** The error page's links to Home, Shop and Wholesale, after the message. */
async function expectLinksBack(page: Page) {
	const links = { 'Wholesale inquiries': '/wholesale', 'Buy a bag': '/shop', 'Back to home': '/' };
	const main = page.getByRole('main');
	await expect(main.getByRole('link')).toHaveText(Object.keys(links));
	for (const [name, href] of Object.entries(links)) {
		const link = main.getByRole('link', { name, exact: true });
		await expect(link).toBeVisible();
		await expect(link).toHaveAttribute('href', href);
	}
}
