<script lang="ts">
	import '@fontsource-variable/rokkitt';
	import '@fontsource-variable/source-sans-3';
	import '../app.css';
	import { browser } from '$app/env';
	import { page } from '$app/state';
	import { GOOGLE_TAG_ID, startAnalytics } from '#lib/analytics.ts';
	import Pattern from '#lib/Pattern.svelte';
	import { onSiteHost, PAGES, SHARE_IMAGE, siteUrl } from '#lib/site.ts';

	let { children } = $props();

	// Wholesale comes last, as the header's button, since wholesale is the site's main goal.
	const links = [
		{ href: '/', label: 'Home' },
		{ href: '/about', label: 'About' },
		{ href: '/shop', label: 'Shop' },
		{ href: '/contact', label: 'Contact' },
		{ href: '/wholesale', label: 'Wholesale' }
	];

	// The site's pages take their head tags from src/lib/site.ts. The error page (+error.svelte) sets
	// its own title and gets none of them, not even a page's canonical link and link preview when the
	// error happened at that page's path.
	const current = $derived(
		page.error ? undefined : PAGES.find(({ path }) => path === page.url.pathname)
	);

	// Google Analytics counts visits to guzzlinggoat.com only, not test runs or local development
	// (GGW-11). The tag starts before any page's code runs, so a page can send an event as it loads.
	const analytics = onSiteHost(page.url);
	if (browser && analytics) startAnalytics();
</script>

<svelte:head>
	<!-- Verifies guzzlinggoat.com in Google Search Console (GGW-11). It does no harm on other hosts. -->
	<meta name="google-site-verification" content="STLk8opVWnLcUvyd6I9dGfWHBsf3cCIVS8uDzXmQbog" />
	{#if analytics}
		<script async src="https://www.googletagmanager.com/gtag/js?id={GOOGLE_TAG_ID}"></script>
	{/if}
	{#if current}
		<title>{current.title}</title>
		<meta name="description" content={current.description} />
		<link rel="canonical" href={siteUrl(current.path)} />
		<meta property="og:title" content={current.title} />
		<meta property="og:description" content={current.description} />
		<meta property="og:image" content={SHARE_IMAGE} />
	{/if}
</svelte:head>

<p class="announce">
	Grown and roasted in Ethiopia <span aria-hidden="true">·</span>
	<a href="/wholesale">Ask about wholesale</a>
</p>

<header>
	<div class="wrap">
		<a class="logo" href="/">
			<img src="/logo-badge.webp" alt="Guzzling Goat Coffee" width="259" height="314" />
		</a>
		<nav>
			<ul>
				{#each links as { href, label } (href)}
					<li>
						<a
							{href}
							class:cta={href === '/wholesale'}
							aria-current={page.url.pathname === href ? 'page' : undefined}>{label}</a
						>
					</li>
				{/each}
			</ul>
		</nav>
	</div>
</header>
<Pattern />

<main>
	{@render children()}
</main>

<footer>
	<Pattern />
	<div class="columns">
		<div class="wrap">
			<div>
				<p class="statement">Roasted where it's grown.</p>
				<p>100% Arabica coffee, grown and roasted in Ethiopia, the homeland of coffee.</p>
			</div>
			<div>
				<p class="eyebrow">Wholesale</p>
				<p>For cafes, restaurants, offices and retailers.</p>
				<a class="button" href="/wholesale">Wholesale inquiries</a>
			</div>
			<nav aria-label="Footer">
				<p class="eyebrow">Explore</p>
				<ul>
					{#each links as { href, label } (href)}
						<li><a {href}>{label}</a></li>
					{/each}
				</ul>
			</nav>
		</div>
	</div>
	<p class="copyright">
		© {new Date().getFullYear()} Guzzling Goat <span aria-hidden="true">·</span>
		<a href="/privacy">Privacy Policy</a>
	</p>
</footer>

<style>
	.announce {
		margin: 0;
		padding: 0.5rem var(--gutter);
		background: var(--espresso);
		color: var(--cream);
		font-size: 0.875rem;
		font-weight: 600;
		letter-spacing: 0.04em;
		text-align: center;
	}

	/* Gold, as in the footer: 4.8:1 on espresso. */
	.announce a {
		color: var(--brand);
	}

	/* Like a band, the header keeps its side padding outside the 80rem wrap, so the logo and nav line
	   up with the page content (GGW-13). The logo keeps GGW-1's white background. */
	header {
		padding: 0.75rem var(--gutter);
		background: var(--bg);
	}

	/* The nav sits beside the logo and wraps onto a second row on a phone, so every link stays on
	   screen without a menu or sideways scrolling. */
	header .wrap {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
	}

	/* Tall enough for the badge's lettering to stay readable on a phone. The file is 3x the tallest
	   it's shown, 104px, so it's sharp on a 3x screen (GGW-19). */
	.logo img {
		display: block;
		height: clamp(4.5rem, 3.5rem + 3vw, 6.5rem);
		width: auto;
	}

	header ul {
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: 0 0.25rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	/* At least 44px tall, so each link is easy to tap. */
	header nav a {
		display: flex;
		align-items: center;
		min-height: 44px;
		padding: 0 0.5rem;
		font-size: 0.9375rem;
		font-weight: 700;
		letter-spacing: 0.06em;
		text-decoration: none;
		text-transform: uppercase;
	}

	/* The links' text stays black, and gold marks the current page and the link under the pointer as
	   an underline (GGW-15). */
	header nav a:hover,
	header nav a[aria-current='page'] {
		text-decoration: underline;
		text-decoration-color: var(--brand);
		text-decoration-thickness: 2px;
		text-underline-offset: 0.35em;
	}

	/* The button's underline stays black, since gold wouldn't show on it. */
	header nav a.cta {
		padding: 0 0.875rem;
		border-radius: 0.25rem;
		background: var(--brand);
		color: var(--text);
		text-decoration-color: var(--text);
	}

	main {
		padding-inline: var(--gutter);
	}

	footer {
		background: var(--espresso);
		color: var(--bg);
	}

	/* As in the header, the side padding sits outside the 80rem wrap, so the columns line up with the
	   page content (GGW-13). The pattern strip and the copyright's border run edge to edge. */
	.columns {
		padding: clamp(3rem, 7vw, 5rem) var(--gutter) 2rem;
	}

	.columns .wrap {
		display: grid;
		gap: 2.5rem;
	}

	.statement {
		font: 800 clamp(2rem, 1.5rem + 2vw, 3rem) / 1.05 var(--font-heading);
	}

	footer ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	/* Gold is 4.8:1 on espresso. */
	footer nav a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		color: var(--brand);
		font-weight: 600;
	}

	.copyright {
		margin: 0;
		padding: 1.5rem var(--gutter);
		border-top: 1px solid var(--brand);
		font-size: 0.875rem;
		text-align: center;
	}

	/* Gold, as in the footer's nav: 4.8:1 on espresso. */
	.copyright a {
		color: var(--brand);
	}

	@media (min-width: 48rem) {
		.columns .wrap {
			grid-template-columns: 2fr 1fr 1fr;
		}
	}
</style>
