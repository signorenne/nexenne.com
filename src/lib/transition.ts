/** Timings of the page loader (PageTransition.svelte), in milliseconds. */

/** Wait after the destination has loaded before the overlay starts to leave. */
export const HOLD_MS = 60;
/** Delay and length of the scrim's fade-out; the overlay leaves when it ends. */
export const SCRIM_DELAY_MS = 40;
export const SCRIM_FADE_MS = 160;
/** Fade-out of the cube, readout and frame. */
export const CONTENT_OUT_MS = 160;
/** Removal when the scrim's fade never reports its end. */
export const FADE_OUT_FALLBACK_MS = 1000;
/** Fade-in of the cube, readout and frame (the scrim covers at once). */
export const FADE_IN_MS = 140;
/** Cover time before a language switch swaps the page underneath. */
export const LANG_COVER_MS = 160;
/** Removal when a navigation never completes. */
export const SAFETY_MS = 20000;

/** The overlay as the loader drives it. */
export interface LoaderView {
	/** Raise the overlay; it covers the page only when motion is on. */
	show(): void;
	/** Start the exit fade. */
	fadeOut(): void;
	/** Remove the overlay and give the page back. */
	hide(): void;
	motion(): boolean;
}

export interface Timers {
	set(callback: () => void, ms: number): number;
	clear(id: number): void;
}

export const browserTimers: Timers = {
	set: (callback, ms) => window.setTimeout(callback, ms),
	clear: (id) => window.clearTimeout(id)
};

export interface Loader {
	/** An in-app navigation has started. */
	navigate(): void;
	/** The destination has loaded. */
	arrived(): void;
	/** Cover the page, run midAction under it, then leave (language switch). */
	flash(midAction?: () => void): void;
	/** An animation on the scrim has ended. */
	animationEnded(name: string): void;
	/** Remove the overlay now (a page restored from the back/forward cache). */
	cancel(): void;
	isActive(): boolean;
}

/**
 * The page loader's state and timers: up at once when a navigation starts,
 * fading HOLD_MS after the destination loads, gone when the scrim's fade ends
 * (FADE_OUT_FALLBACK_MS at the latest), and never up after SAFETY_MS.
 */
export function createLoader(view: LoaderView, timers: Timers): Loader {
	let active = false;
	let outgoing = false;
	const pending = new Set<number>();

	const later = (callback: () => void, ms: number) => {
		const id = timers.set(() => {
			pending.delete(id);
			callback();
		}, ms);
		pending.add(id);
	};
	const clearAll = () => {
		for (const id of pending) timers.clear(id);
		pending.clear();
	};
	const hide = () => {
		clearAll();
		active = false;
		outgoing = false;
		view.hide();
	};
	const raise = () => {
		clearAll();
		active = true;
		outgoing = false;
		view.show();
	};
	const leave = () => {
		outgoing = true;
		view.fadeOut();
		later(hide, FADE_OUT_FALLBACK_MS);
	};

	return {
		navigate() {
			raise();
			later(hide, SAFETY_MS);
		},
		arrived() {
			if (!active) return;
			if (!view.motion()) {
				hide();
				return;
			}
			later(leave, HOLD_MS);
		},
		flash(midAction) {
			if (!view.motion()) {
				midAction?.();
				return;
			}
			raise();
			later(() => {
				midAction?.();
				later(leave, HOLD_MS);
			}, LANG_COVER_MS);
		},
		animationEnded(name) {
			if (name === 'pt-scrim-out' && outgoing) hide();
		},
		cancel: hide,
		isActive: () => active
	};
}
