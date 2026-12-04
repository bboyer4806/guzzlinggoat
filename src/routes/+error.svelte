<script lang="ts">
	import { page } from '$app/state';
	import CallsToAction from '#lib/CallsToAction.svelte';

	// An address with no page gets its own words (GGW-16). Any other error, such as a 500, shares the
	// rest of the page.
	const notFound = $derived(page.status === 404);
</script>

<!-- With no path in src/lib/site.ts, this page sets its own title, and the layout adds none. -->
<svelte:head>
	<title>{notFound ? 'Page Not Found' : 'Something Went Wrong'} | Guzzling Goat Coffee</title>
</svelte:head>

<section class="band cream error">
	<div class="wrap">
		<p class="eyebrow">Error {page.status}</p>
		{#if notFound}
			<h1>This page has wandered off</h1>
			<p class="lead">
				Like a goat that's strayed from the herd, the page you're looking for isn't here.
			</p>
		{:else}
			<h1>Sorry, something went wrong</h1>
			<p class="lead">Please try again in a moment, or find your way from here.</p>
		{/if}
		<CallsToAction centered>
			<a class="button secondary" href="/">Back to home</a>
		</CallsToAction>
	</div>
</section>

<style>
	/* A short message, centered, as on About's closing band. */
	.error {
		text-align: center;
	}

	.eyebrow {
		justify-content: center;
	}

	.lead {
		max-width: 40ch;
		margin: 0 auto 2.5rem;
	}
</style>
