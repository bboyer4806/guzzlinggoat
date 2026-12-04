<script lang="ts">
	import type { Snippet } from 'svelte';

	// Centered under centered text, as on About; otherwise from the left, as in the Home hero. Any
	// children follow the two buttons in their row, as the error page's link home does.
	let { centered = false, children }: { centered?: boolean; children?: Snippet } = $props();
</script>

<!-- The Wholesale and Buy calls to action. Wholesale comes first, as the filled button, since
     wholesale is the site's main goal. -->
<p class="actions" class:centered>
	<a class="button" href="/wholesale">Wholesale inquiries</a>
	<a class="button secondary" href="/shop">Buy a bag</a>
	{@render children?.()}
</p>

<style>
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
		margin: 0;
	}

	.centered {
		justify-content: center;
	}
</style>
