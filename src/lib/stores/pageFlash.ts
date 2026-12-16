import { writable } from 'svelte/store';
import { goto } from '$app/navigation';
import type { ResolvedPathname } from '$app/types';
import { langFromPath, mirrorPath } from '#lib/paths.ts';
import { loadLang, translate } from '#lib/i18n.ts';
import { showToast } from '#lib/stores/toast.ts';

export interface FlashRequest {
	id: number;
	// Optional callback to run while the overlay fully covers the screen, for
	// example to swap the language without a visible flash.
	midAction?: () => void;
}

export const pageFlash = writable<FlashRequest | null>(null);

/**
 * Whether the transition overlay is on screen and covering the page.
 *
 * The overlay swallows pointer input on its own, by being a full-viewport layer
 * above everything. The keyboard is not stopped by a layer, so the layout reads
 * this to mark the app inert while the overlay is up: without it a visitor can
 * still tab into the covered page and activate a link they cannot see.
 *
 * It is false whenever motion is off, because the overlay is not rendered then
 * and marking the app inert would take the site away with nothing to show for
 * it. PageTransition.svelte owns every write.
 */
export const transitionVisible = writable(false);

let counter = 0;

/**
 * Show the page-transition loader briefly, running the optional callback while
 * it fully covers the screen.
 *
 * @param midAction Optional callback to run while the overlay is opaque.
 */
export function flashTransition(midAction?: () => void) {
	counter += 1;
	pageFlash.set({ id: counter, midAction });
}

/**
 * Switch language by navigating to the same page in the other language (English
 * at the root, Italian under /it/), hidden behind the loader overlay. Also shows
 * a confirmation toast with an Undo action.
 */
export function switchLanguage() {
	// A deliberate choice, so silence the auto language-suggestion banner for good.
	try {
		localStorage.setItem('nexenne.langPrompt', '1');
	} catch {
		// ignore (private mode)
	}
	const from = window.location.pathname as ResolvedPathname;
	const target = mirrorPath(from);
	const newLang = langFromPath(target);
	flashTransition(() => {
		void goto(target)
			.then(() => loadLang(newLang))
			.then(() => {
				// Confirm in the new language, with a quick Undo back to where they were.
				showToast(translate(newLang, 'toast.switched'), {
					tone: 'success',
					ms: 5000,
					action: { label: translate(newLang, 'toast.undo'), run: () => void goto(from) }
				});
			});
	});
}
