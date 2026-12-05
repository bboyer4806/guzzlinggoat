import { expect, test, type Page } from '@playwright/test';
import { analyticsEvents, emailsFrom, gotoOnSite, uniqueEmail } from './helpers';

// The Wholesale page (GGW-7): GGW-2's approved mockup, with an inquiry form that
// emails through GGW-9's path, which playwright.config.ts points at the Resend stub.

const COPY = [
	"Serve coffee that's roasted where it's grown.",
	'Most coffee is shipped green and roasted in the United States. Guzzling Goat is 100% Arabica, grown and roasted in Ethiopia, the homeland of coffee, and hand selected by a local expert. Your customers get a full-bodied mocha flavor with a story worth telling.',
	'Who we work with',
	'Cafes and coffee shops',
	'Restaurants',
	'Offices',
	'Retailers',
	"Let's talk",
	"Tell us about your business and what you're looking for. We'll reply by email with options and pricing."
];

/** What a business would get, from Brian (GGW-20), each as its heading and what it says. */
const TERMS = [
	{
		heading: 'Flexible to work with',
		text: "Every business is different. Tell us what yours needs, and we'll work out what fits."
	},
	{
		heading: 'Fresh from Ethiopia',
		text: 'Our roasted coffee is air-shipped straight from Ethiopia, which keeps it fresh.'
	},
	{
		heading: 'Ships anywhere in the US',
		text: 'Because it comes by air, it ships anywhere in the United States. Outside the US? Ask us about international orders.'
	},
	{
		heading: 'Samples available',
		text: 'Want to taste it first? Ask for samples in your inquiry.'
	}
];

/** Business type's choices, after the dropdown's prompt (GGW-20). */
const BUSINESS_TYPES = ['Cafes and coffee shops', 'Restaurants', 'Offices', 'Retailers', 'Other'];

// The heading and line of the thank-you panel that takes the form's place once it sends.
const THANKS = 'Thanks! Your inquiry is on its way.';
const IN_TOUCH = "We'll be in touch soon.";
const NOT_SENT = "Sorry, your inquiry didn't send. Please try again.";
const INVALID_EMAIL = 'Enter a valid email address, like name@example.com';

/** Each field's message when it's left empty, by label. */
const EMPTY_ERRORS = {
	Name: 'Enter your name',
	'Business name': 'Enter your business name',
	'Business type': 'Choose your business type',
	Email: 'Enter your email address',
	Message: 'Enter a message'
};

/** An inquiry as a visitor would fill it in, by label. */
function inquiry(email: string) {
	return {
		Name: 'Jane Doe',
		'Business name': 'Goat Hill Cafe',
		'Business type': 'Cafes and coffee shops',
		Email: email,
		Message: 'We pour about 200 cups a day.\nWhich sizes do you sell?'
	};
}

/** Business type is a dropdown, and the other fields are text boxes. */
function field(page: Page, label: string) {
	const role = label === 'Business type' ? 'combobox' : 'textbox';
	return page.getByRole(role, { name: label, exact: true });
}

/** Fills in each field, choosing Business type's value from its dropdown. */
async function fill(page: Page, fields: Record<string, string>) {
	for (const [label, value] of Object.entries(fields)) {
		if (label === 'Business type') await field(page, label).selectOption(value);
		else await field(page, label).fill(value);
	}
}

/** Fills in the form and sends it. */
async function send(page: Page, fields: Record<string, string>) {
	await fill(page, fields);
	await page.getByRole('button', { name: 'Send inquiry' }).click();
}

/** The thank-you panel, which its heading names. */
function thanks(page: Page) {
	return page.getByRole('region', { name: THANKS, exact: true });
}

/** Checks that the thank-you panel has taken the form's place. */
async function expectThanks(page: Page) {
	await expect(thanks(page).getByRole('heading')).toHaveText(THANKS);
	await expect(thanks(page).getByRole('paragraph')).toHaveText(IN_TOUCH);
	await expect(page.locator('form')).toHaveCount(0);
}

test('/wholesale shows the wholesale copy', async ({ page }) => {
	await page.goto('/wholesale');
	for (const text of COPY) await expect(page.getByRole('main')).toContainText(text);
});

test('/wholesale says what a business would get, above the inquiry form', async ({ page }) => {
	await page.goto('/wholesale');
	await expect(
		page.getByRole('heading', { level: 2, name: 'What you can expect', exact: true })
	).toBeVisible();
	const form = (await page.locator('form').boundingBox())!;
	for (const { heading, text } of TERMS) {
		const term = page.getByRole('listitem').filter({ hasText: heading });
		await expect(term.getByRole('heading', { level: 3 })).toHaveText(heading);
		await expect(term.getByRole('paragraph')).toHaveText(text);
		const box = (await term.boundingBox())!;
		expect(box.y + box.height, heading).toBeLessThan(form.y);
	}
});

// Brian keeps what the page says about wholesale general (GGW-20).
test('/wholesale names no bag sizes, minimum orders, lead times or prices', async ({ page }) => {
	await page.goto('/wholesale');
	const text = await page.locator('body').innerText();
	expect(text, 'bag size').not.toMatch(/\d\s*(lbs?|pounds?|oz|ounces?|kg|grams?)\b/i);
	expect(text, 'minimum order').not.toMatch(/minimum/i);
	expect(text, 'lead time').not.toMatch(/lead time|\d\s*(business\s+)?(days?|weeks?|months?)\b/i);
	expect(text, 'price').not.toMatch(/\$/);
});

test('Business type is a choice of the businesses the page lists, or Other', async ({ page }) => {
	await page.goto('/wholesale');
	await expect(field(page, 'Business type').locator('option')).toHaveText([
		'Choose one',
		...BUSINESS_TYPES
	]);
});

test('a business type the dropdown does not offer says to choose one and sends nothing', async ({
	page
}) => {
	await page.goto('/wholesale');
	// Only a bot or an altered page sends a choice the dropdown doesn't offer, so the test adds one.
	await field(page, 'Business type').evaluate((select: HTMLSelectElement) =>
		select.add(new Option('Hotels'))
	);
	const email = uniqueEmail();
	await send(page, { ...inquiry(email), 'Business type': 'Hotels' });
	await expect(field(page, 'Business type')).toHaveAccessibleDescription(
		EMPTY_ERRORS['Business type']
	);
	expect(await emailsFrom(email)).toEqual([]);
});

test('a valid inquiry sends one email with all five fields, then thanks the visitor', async ({
	page
}) => {
	await page.goto('/wholesale');
	const email = uniqueEmail();
	await send(page, inquiry(email));
	await expectThanks(page);
	expect(await emailsFrom(email)).toEqual([
		{
			from: 'forms@guzzlinggoat.com',
			to: 'bboyer@webpyro.com',
			reply_to: email,
			subject: `Wholesale inquiry from ${email}`,
			text: `Name: Jane Doe\n\nBusiness name: Goat Hill Cafe\n\nBusiness type: Cafes and coffee shops\n\nEmail: ${email}\n\nMessage: We pour about 200 cups a day.\nWhich sizes do you sell?`
		}
	]);
});

test.describe('on a 375x667 phone', () => {
	test.use({ viewport: { width: 375, height: 667 } });

	test('right after sending, the thank-you is in view and has the focus', async ({ page }) => {
		// The page's JavaScript moves the focus, so this waits for it to load.
		await page.goto('/wholesale', { waitUntil: 'networkidle' });
		await send(page, inquiry(uniqueEmail()));
		await expect(thanks(page)).toBeFocused();
		// Its words are in view. The browser scrolls by whole pixels, which can leave a sliver of the
		// panel's padding past the window's edge.
		await expect(thanks(page).getByRole('heading')).toBeInViewport({ ratio: 1 });
		await expect(thanks(page).getByRole('paragraph')).toBeInViewport({ ratio: 1 });
		// The panel's name is its heading, which a screen reader reads as the focus lands on it.
		await expect(thanks(page).getByRole('heading')).toHaveText(THANKS);
	});
});

for (const [label, error] of Object.entries(EMPTY_ERRORS)) {
	test(`leaving ${label} empty says to fill it in, keeps the rest and sends nothing`, async ({
		page
	}) => {
		await page.goto('/wholesale');
		const fields = { ...inquiry(uniqueEmail()), [label]: '' };
		await send(page, fields);
		await expect(field(page, label)).toHaveAccessibleDescription(error);
		await expect(field(page, label)).toHaveAttribute('aria-invalid', 'true');
		for (const [other, value] of Object.entries(fields)) {
			if (other === label) continue;
			await expect(field(page, other)).not.toHaveAttribute('aria-invalid');
			await expect(field(page, other)).toHaveValue(value);
		}
		// An email would reply to what's in the Email field, even when that's empty.
		expect(await emailsFrom(fields.Email)).toEqual([]);
	});
}

test('an invalid email says to fix it and sends nothing', async ({ page }) => {
	await page.goto('/wholesale');
	const email = uniqueEmail().replace('@', '.');
	await send(page, inquiry(email));
	await expect(field(page, 'Email')).toHaveAccessibleDescription(INVALID_EMAIL);
	await expect(field(page, 'Email')).toHaveAttribute('aria-invalid', 'true');
	expect(await emailsFrom(email)).toEqual([]);
});

test('after a field error, the first field to fix has focus', async ({ page }) => {
	// The page's JavaScript moves the focus, so this waits for it to load.
	await page.goto('/wholesale', { waitUntil: 'networkidle' });
	await send(page, { ...inquiry(uniqueEmail()), 'Business name': '', Message: '' });
	await expect(field(page, 'Business name')).toBeFocused();
});

test("what a visitor types while the page's JavaScript loads stays in the form", async ({
	page
}) => {
	// Holds back the JavaScript until the form is filled in, then lets it load and take over the page.
	let release = () => {};
	const held = new Promise<void>((resolve) => (release = resolve));
	await page.route('**/_app/immutable/entry/start.*.js', async (route) => {
		await held;
		await route.continue();
	});
	await page.goto('/wholesale', { waitUntil: 'domcontentloaded' });
	const fields = inquiry(uniqueEmail());
	await fill(page, fields);
	release();
	await page.waitForLoadState('networkidle');
	for (const [label, value] of Object.entries(fields)) {
		await expect(field(page, label)).toHaveValue(value);
	}
});

test("when the email doesn't send, the page says so and keeps what the visitor typed", async ({
	page
}) => {
	await page.goto('/wholesale');
	// The stub refuses email that replies to this address.
	const fields = inquiry('rejected@example.com');
	await send(page, fields);
	await expect(page.getByRole('alert')).toHaveText(NOT_SENT);
	for (const [label, value] of Object.entries(fields)) {
		await expect(field(page, label)).toHaveValue(value);
	}
});

test('only an inquiry that sends counts in Google Analytics, as wholesale_inquiry (GGW-11)', async ({
	page
}) => {
	await gotoOnSite(page, '/wholesale');
	await send(page, inquiry('rejected.example.com'));
	await expect(field(page, 'Email')).toHaveAccessibleDescription(INVALID_EMAIL);
	// The stub refuses email that replies to this address.
	await send(page, { Email: 'rejected@example.com' });
	await expect(page.getByRole('alert')).toHaveText(NOT_SENT);
	expect(await analyticsEvents(page)).toEqual([]);

	await send(page, { Email: uniqueEmail() });
	await expectThanks(page);
	expect(await analyticsEvents(page)).toEqual(['wholesale_inquiry']);
});

// A visitor who sends the form before the page's JavaScript loads gets a new page from the server,
// which thanks them, or fills the form back in.
test.describe('without JavaScript', () => {
	test.use({ javaScriptEnabled: false });

	test('a field error and a failed send both keep what the visitor typed', async ({ page }) => {
		await page.goto('/wholesale');
		const fields = inquiry('rejected.example.com');
		await send(page, fields);
		await expect(field(page, 'Email')).toHaveAccessibleDescription(INVALID_EMAIL);
		for (const [label, value] of Object.entries(fields)) {
			await expect(field(page, label)).toHaveValue(value);
		}

		// The stub refuses email that replies to this address.
		await send(page, { Email: 'rejected@example.com' });
		await expect(page.getByRole('alert')).toHaveText(NOT_SENT);
		for (const [label, value] of Object.entries({ ...fields, Email: 'rejected@example.com' })) {
			await expect(field(page, label)).toHaveValue(value);
		}
	});

	test('a valid inquiry shows the thank-you instead of the form', async ({ page }) => {
		await page.goto('/wholesale');
		await send(page, inquiry(uniqueEmail()));
		await expectThanks(page);
	});
});

test('an inquiry with the hidden honeypot field filled in sends nothing, but still thanks', async ({
	page
}) => {
	await page.goto('/wholesale');
	const honeypot = page.locator('form input[name="website"]');
	await expect(honeypot).toBeHidden();
	// Only a bot fills in a field nobody can see, so the test sets it directly.
	await honeypot.evaluate((input: HTMLInputElement) => (input.value = 'https://spam.example'));
	const email = uniqueEmail();
	await send(page, inquiry(email));
	await expectThanks(page);
	expect(await emailsFrom(email)).toEqual([]);
});
