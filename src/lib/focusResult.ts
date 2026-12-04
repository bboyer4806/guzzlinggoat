import { tick } from 'svelte';
import type { SubmitFunction } from '$app/forms';
import { THANKS_ID } from '#lib/Thanks.svelte';

/**
 * Enhances a form (`use:enhance={focusResult}`) to show its action's result, then focus it. Once the
 * form sends, its thank-you panel (#lib/Thanks.svelte) has taken its place, so this focuses the
 * panel, which scrolls it into view and has a screen reader read it. Otherwise it focuses the first
 * field to fix. The form leaves checking to its action (novalidate), so every message shows under
 * its field in the same words. The first field to fix may be above the button the visitor pressed,
 * so this takes them to it.
 */
export const focusResult: SubmitFunction =
	() =>
	async ({ formElement, result, update }) => {
		await update();
		await tick();
		if (result.type === 'success') {
			const thanks = document.getElementById(THANKS_ID);
			if (!thanks) throw new Error(`The form sent, but its page shows no #${THANKS_ID}`);
			thanks.focus();
		} else {
			formElement.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
		}
	};
