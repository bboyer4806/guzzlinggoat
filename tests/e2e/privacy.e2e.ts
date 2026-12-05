import { expect, test } from '@playwright/test';

// The privacy policy (GGW-18), which Google's Analytics terms require. layout.e2e.ts checks that
// every page's footer links to it, and its header, footer, width and contrast, as it does for every
// page. seo.e2e.ts and analytics.e2e.ts check it with the site's other pages.

/** Google's page on how it uses data from sites that use Google Analytics, which the terms ask for. */
const GOOGLE_PAGE = {
	name: 'How Google uses information from sites or apps that use our services',
	href: 'https://policies.google.com/technologies/partner-sites'
};

/** The policy's headings, in order. */
const HEADINGS = [
	'Privacy Policy',
	'Google Analytics',
	'Cookies',
	'The Wholesale and Contact forms',
	'Questions'
];

/** The policy's paragraphs, in order, which the page keeps word for word. */
const COPY = [
	'Your privacy',
	'What this site collects about you, and why.',
	'We use Google Analytics to learn how people find and use this site, so we can make it better. It tells us which pages people visit, how they got here, roughly where they are, and what devices and browsers they use. It also counts clicks on Buy on Amazon. When you send the Wholesale or Contact form, it learns that a form was sent, but not what you wrote.',
	`Google explains how it collects and uses this information in ${GOOGLE_PAGE.name}.`,
	'Google Analytics stores small files called cookies in your browser. They let it tell one visitor from another and recognize a browser that comes back. They hold a random ID, not your name or email address.',
	"The Wholesale form asks for your name, your business's name and type, your email address and a message. The Contact form asks for your first name, your last name if you'd like to give it, your email address and a message.",
	'When you send a form, what you entered comes to us at Guzzling Goat as an email, sent through an email service called Resend. We use it to reply to you.',
	"To ask about this policy or what you've sent us, send us a message on our Contact page."
];

test('/privacy covers Google Analytics and its cookies, the forms, Resend and how to ask', async ({
	page
}) => {
	await page.goto('/privacy');
	const main = page.getByRole('main');
	await expect(main.getByRole('heading')).toHaveText(HEADINGS);
	await expect(main.getByRole('paragraph')).toHaveText(COPY);
});

test("/privacy links to Google's page on how it uses the data", async ({ page }) => {
	await page.goto('/privacy');
	const link = page.getByRole('main').getByRole('link', { name: GOOGLE_PAGE.name, exact: true });
	await expect(link).toHaveAttribute('href', GOOGLE_PAGE.href);
});

test('/privacy sends questions to the Contact page', async ({ page }) => {
	await page.goto('/privacy');
	await page.getByRole('main').getByRole('link', { name: 'Contact', exact: true }).click();
	await expect(page).toHaveURL('/contact');
	await expect(
		page.getByRole('heading', { level: 1, name: 'Contact Us', exact: true })
	).toBeVisible();
});
