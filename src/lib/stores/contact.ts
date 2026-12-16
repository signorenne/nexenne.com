import { derived, writable } from 'svelte/store';
import { lang } from '#lib/i18n.ts';
import { contactDetails, type ContactDetails } from '#lib/contact.ts';

const revealed = writable(false);

export const contact = derived<[typeof revealed, typeof lang], ContactDetails | null>(
	[revealed, lang],
	([$revealed, $lang]) => ($revealed ? contactDetails($lang) : null)
);

const REVEAL_EVENTS = ['pointermove', 'pointerdown', 'touchstart', 'keydown'] as const;

/**
 * Reveal the details at the first trusted pointer, touch or key event.
 *
 * @param target The window to listen on.
 * @return A function that stops listening.
 */
export function armReveal(target: Window): () => void {
	const onEvent = (event: Event) => {
		if (!event.isTrusted) return;
		disarm();
		revealed.set(true);
	};
	function disarm() {
		for (const type of REVEAL_EVENTS) target.removeEventListener(type, onEvent, true);
	}
	for (const type of REVEAL_EVENTS) {
		target.addEventListener(type, onEvent, { capture: true, passive: true });
	}
	return disarm;
}
