/**
 * The modifier key shown next to keyboard shortcuts.
 *
 * Apple keyboards use the command key, everything else Ctrl. The handlers accept
 * both; this only decides the label.
 */
import { readable } from 'svelte/store';
import { browser } from '$app/env';

/**
 * Pick the modifier label for a platform string.
 *
 * @param platform navigator.userAgentData.platform, navigator.platform or the
 *   user agent string.
 * @return The command key symbol on Apple systems, Ctrl elsewhere.
 */
export function modKeyFor(platform: string): string {
	return /mac|iphone|ipad|ipod/i.test(platform) ? '⌘' : 'Ctrl';
}

/** The label for this visitor. Prerendered pages carry the command key. */
export const modKey = readable('⌘', (set) => {
	if (!browser) return;
	const data = (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData;
	set(modKeyFor(data?.platform || navigator.platform || navigator.userAgent));
});
