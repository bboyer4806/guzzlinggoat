# Guzzling Goat

The Guzzling Goat website, a SvelteKit 3 app (Svelte 5, TypeScript) with no database. It runs at
https://guzzlinggoat.com, where it replaced the WordPress site, and www.guzzlinggoat.com redirects
there.

## Development

Use Node 24, matching CI and Docker; `package.json` declares a minimum of 22.17.

```sh
npm ci --ignore-scripts   # install
npm run dev               # dev server at http://localhost:5173
npm run stub              # the Resend stub that npm run dev sends form email to (see Email)
npm run build             # production build
```

## Checks before pushing

Run the checks from `.github/workflows/deploy.yml`:

```sh
npm run check      # types
npm run test:e2e   # Playwright tests, including a production build
```

Fix regressions caused by your change; report unrelated baseline failures and blocked checks.
Install browser-test Chromium with `npx playwright install chromium`, or set `PW_CHROMIUM_PATH`
to an existing compatible Chromium (see `playwright.config.ts`).

## Code

- `src/routes/+layout.svelte` holds what every page shares: the announcement bar, the header (the
  logo, and the nav with Wholesale as its button), the badge pattern (`src/lib/Pattern.svelte`) and
  the footer. Each page is its own route.
- `src/routes/+error.svelte` is the page for an address with no page, which answers 404, and for any
  other error, such as a 500. It sits in the same layout, with words that fit the status and links
  back into the site.
- `src/routes/privacy/+page.svelte` is the privacy policy that Google's Analytics terms require, and
  every page's footer links to it. It says what the site collects and why: Google Analytics and its
  cookies, what the forms collect, and that they're emailed through Resend. A change to what the site
  collects, such as a new form field, analytics event or cookie, updates it.
- A section or copy that more than one page shows is a component in `src/lib/`, such as
  `CallsToAction.svelte`, the Wholesale and Buy buttons, and `Legend.svelte`, the goat legend.
- `src/app.css` holds the palette (the brand colors plus espresso, cream, red and teal) and the two
  fonts as CSS custom properties, and the button, form and page layout styles every page shares.
  Use the custom properties rather than color values or font names. A page is a stack of `band`s,
  each running edge to edge, with its content in a `wrap`. The header and footer put their content
  in a `wrap` too, so it lines up with the page's.
- Text meets WCAG AA's color contrast, which `tests/e2e/layout.e2e.ts` checks on every page with
  axe. Gold text is under 4.5:1 on white and cream, so a link takes the color of the text around it,
  with a gold underline. The announcement bar's and footer's links stay gold, 4.8:1 on espresso.
- The fonts are self-hosted: `src/routes/+layout.svelte` imports their `@fontsource-variable`
  packages.
- Static files, such as the logo, go in `static/`. `src/app.html` links the favicon and
  apple-touch-icon, both made from the logo badge.
- The header logo is `static/logo-badge.webp`: WebP, 3x the largest size the header shows it
  (86x104 px), so it's sharp on a 3x screen, and under 30 KB.
- Site photos are in `static/photos/`: WebP, at most 1600 px wide and under 300 KB, named by number
  and description (for example `25-bag-on-burlap.webp`). Pages pick from them. 25 and 27 also have
  `-large` versions made from their originals (wider than 1600 px, under 1 MB) for full-width
  photos on wide screens. Pages offer them through `srcset`, so phones load the smaller files.
- Pages load nothing from the old WordPress site or its hosting (guzzlinggoat.com, mybluehost.me,
  wp.com).
- `/healthz` answers 200 for Dokku's health check and the deploy's.

## Search engines

Only guzzlinggoat.com is indexed.

- `src/lib/site.ts` holds each page's path, title and description. `src/routes/+layout.svelte`
  gives the page its title, description, canonical link and link preview (`og:*`, with photo 25)
  from there, and `/sitemap.xml` lists those pages, all at their guzzlinggoat.com addresses. A new
  page adds a line there instead of setting its own title. The error page has no path, so it sets
  its own title, and the layout leaves out those head tags while it shows an error, even at a
  page's path.
- On any host but guzzlinggoat.com, such as localhost, `/robots.txt` disallows everything and
  `src/hooks.server.ts` sends `X-Robots-Tag: noindex`. Both check the request's host with
  `onSiteHost` from `src/lib/site.ts`. Tests ask for guzzlinggoat.com and www.guzzlinggoat.com with
  a `Host` header, which `vite.config.ts` lets the preview server answer.
- `src/hooks.server.ts` redirects www.guzzlinggoat.com to the same path on guzzlinggoat.com (301).
- `src/hooks.server.ts` redirects old WordPress URLs to their new pages (301). An old URL that only
  adds a slash, such as `/about/`, needs no line: SvelteKit redirects it (308).
- `src/routes/+layout.svelte` has Google Search Console's `google-site-verification` meta tag, on
  every host.

## Analytics

Google Analytics runs through the Google tag `GT-P8QDNSQT`, carried over from the WordPress site's
Site Kit setup.

- `src/routes/+layout.svelte` loads and starts the tag on guzzlinggoat.com only, by `onSiteHost`, so
  test runs and local development don't count.
- Pages send events with `sendEvent` from `src/lib/analytics.ts`, which does nothing where the tag
  isn't loaded: `amazon_click` when Buy on `/shop` is clicked, and `wholesale_inquiry` and
  `contact_message` when those forms send. A new event adds its name to the type there.
- The Content Security Policy in `vite.config.ts` allows the Google hosts the tag loads from and
  sends to.
- Tests open a page as guzzlinggoat.com with `gotoOnSite` from `tests/e2e/helpers.ts`, which answers
  the tag's script with an empty one, so nothing reaches Google. They read what the page gave the
  tag with `tagCommands` and `analyticsEvents`.

## Forms

A form posts to the action in its page's `+page.server.ts`. The action checks the fields with a zod
schema through `parseForm` from `src/lib/server/forms.ts`, whose `required` and `email` rules hold
the messages that say what to fix, then emails them (see Email) and returns `sent`. The form has
`novalidate`, so those messages are the only ones visitors see, and each field is a
`src/lib/Field.svelte`, which shows its message under it. Given `options`, a field is a dropdown of
them, such as Wholesale's Business type, which the action checks with `z.enum`. Once the form has
sent, the page shows `src/lib/Thanks.svelte`, a thank-you panel, in its place, with or without
JavaScript.
`use:enhance={focusResult}` (`src/lib/focusResult.ts`) then moves the focus to the panel, or to the
first field to fix.

## Email

Forms email their submissions with `sendSubmission` from `src/lib/server/email.ts`: one email to
bboyer@webpyro.com from forms@guzzlinggoat.com through [Resend](https://resend.com), with reply-to
set to the submitter.

- A form includes `src/lib/Honeypot.svelte` and passes the value of its `HONEYPOT_FIELD`. A
  submission with it filled in sends nothing but still succeeds.
- `sendSubmission` throws if Resend refuses the email. Log the error and tell the visitor.
- The Dockerfile sets `RESEND_BASE_URL` to Resend's API, and `RESEND_API_KEY` is set on the server
  (`sudo dokku config:set guzzlinggoat RESEND_API_KEY=...`). The built app won't start without them.
- Tests and local development never send real email: they send to `scripts/resend-stub.mjs`.
  Playwright starts it. For `npm run dev`, run `npm run stub` alongside it, and it prints each
  email. Tests read what it accepted from `GET /emails`. It refuses email whose reply-to is
  `rejected@example.com`, to test a failed send.

## Tests

Tests are `tests/e2e/*.e2e.ts`, run by Playwright: browser tests, plus `email.e2e.ts`, which calls
the email path directly. Helpers they share are in `tests/e2e/helpers.ts`.

## Workflow

A push to `main` deploys, including documentation-only changes. Pull requests run checks only.
Update this file alongside changes to the commands or conventions it describes. `CLAUDE.md`
imports this shared guidance.
