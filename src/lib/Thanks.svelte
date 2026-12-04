<script module lang="ts">
	/** The panel's id, by which focusResult (#lib/focusResult.ts) focuses it once the form sends. */
	export const THANKS_ID = 'thanks';
</script>

<script lang="ts">
	// Says what's on its way, such as "Thanks! Your inquiry is on its way."
	let { heading }: { heading: string } = $props();
</script>

<!-- Takes a form's place once it sends (GGW-14), so nobody wonders whether it went through or sends
     it twice. Its heading names it, so a screen reader reads the heading when it gets the focus. -->
<section id={THANKS_ID} tabindex="-1" aria-labelledby="{THANKS_ID}-heading">
	<h2 id="{THANKS_ID}-heading">{heading}</h2>
	<p>We'll be in touch soon.</p>
</section>

<style>
	/* The cream card the form sat on, below the page's intro, or beside it in a split from 48rem up,
	   as on Wholesale, where it lines up with the intro's top. */
	section {
		margin-top: 2rem;
		padding: clamp(1.5rem, 4vw, 2.5rem);
		border-radius: 0.25rem;
		background: var(--cream);
		color: var(--text);
	}

	p {
		margin: 0;
	}

	@media (min-width: 48rem) {
		:global(.split) > section {
			margin-top: 0;
		}
	}
</style>
