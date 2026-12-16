import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
	CONTENT_OUT_MS,
	createLoader,
	FADE_IN_MS,
	FADE_OUT_FALLBACK_MS,
	HOLD_MS,
	LANG_COVER_MS,
	SAFETY_MS,
	SCRIM_DELAY_MS,
	SCRIM_FADE_MS
} from '#lib/transition.ts';

/** A CSS animation starts on the next frame or so after its class lands. */
const TWO_FRAMES_MS = 33;

describe('page loader timings', () => {
	// The owner chose a loader on every navigation, gone about 0.3 s after the
	// destination is ready: docs/components.org, PageTransition.
	it('leaves the screen at most 300 ms after the destination has loaded', () => {
		expect(HOLD_MS + SCRIM_DELAY_MS + SCRIM_FADE_MS + TWO_FRAMES_MS).toBeLessThanOrEqual(300);
	});

	it('clears the cube and readout before the scrim is gone', () => {
		expect(CONTENT_OUT_MS).toBeLessThanOrEqual(SCRIM_DELAY_MS + SCRIM_FADE_MS);
	});

	it('falls back to a timed removal only well after a normal fade', () => {
		expect(FADE_OUT_FALLBACK_MS).toBeGreaterThanOrEqual(2 * (SCRIM_DELAY_MS + SCRIM_FADE_MS));
	});

	it('lets the loader fade in before a language switch swaps the page', () => {
		expect(LANG_COVER_MS).toBeGreaterThanOrEqual(FADE_IN_MS);
	});
});

describe('createLoader', () => {
	function setup(motion = true) {
		let now = 0;
		let next = 0;
		const queue = new Map<number, { at: number; run: () => void }>();
		const log: string[] = [];
		const view = {
			motion: () => motion,
			show: () => log.push('show'),
			fadeOut: () => log.push('fadeOut'),
			hide: () => log.push('hide')
		};
		const loader = createLoader(view, {
			set: (run, ms) => {
				next += 1;
				queue.set(next, { at: now + ms, run });
				return next;
			},
			clear: (id) => queue.delete(id)
		});
		const advance = (ms: number) => {
			const end = now + ms;
			for (;;) {
				const due = [...queue.entries()]
					.filter(([, t]) => t.at <= end)
					.sort((a, b) => a[1].at - b[1].at)[0];
				if (!due) break;
				queue.delete(due[0]);
				now = due[1].at;
				due[1].run();
			}
			now = end;
		};
		return { loader, log, advance, pending: () => queue.size };
	}

	it('starts the fade after the hold and leaves when the scrim fade ends', () => {
		const { loader, log, advance, pending } = setup();
		loader.navigate();
		loader.arrived();
		advance(HOLD_MS - 1);
		expect(log).toEqual(['show']);
		advance(1);
		expect(log).toEqual(['show', 'fadeOut']);
		loader.animationEnded('pt-scrim-out');
		expect(log).toEqual(['show', 'fadeOut', 'hide']);
		expect(loader.isActive()).toBe(false);
		expect(pending()).toBe(0);
	});

	it('ignores the end of any other animation', () => {
		const { loader, log, advance } = setup();
		loader.navigate();
		loader.arrived();
		advance(HOLD_MS);
		loader.animationEnded('pt-content-out');
		expect(log).toEqual(['show', 'fadeOut']);
	});

	it('ignores a fade end left over from an earlier navigation', () => {
		const { loader, log, advance } = setup();
		loader.navigate();
		loader.arrived();
		advance(HOLD_MS);
		loader.navigate();
		loader.animationEnded('pt-scrim-out');
		expect(log).toEqual(['show', 'fadeOut', 'show']);
		expect(loader.isActive()).toBe(true);
	});

	it('removes the overlay after the fallback when the fade never reports its end', () => {
		const { loader, log, advance } = setup();
		loader.navigate();
		loader.arrived();
		advance(HOLD_MS + FADE_OUT_FALLBACK_MS - 1);
		expect(log).toEqual(['show', 'fadeOut']);
		advance(1);
		expect(log).toEqual(['show', 'fadeOut', 'hide']);
	});

	it('gives the page back as soon as the destination loads when motion is off', () => {
		const { loader, log, pending } = setup(false);
		loader.navigate();
		loader.arrived();
		expect(log).toEqual(['show', 'hide']);
		expect(pending()).toBe(0);
	});

	it('swaps the page under the cover on a language switch, then leaves', () => {
		const { loader, log, advance } = setup();
		let swapped = 0;
		loader.flash(() => (swapped += 1));
		advance(LANG_COVER_MS - 1);
		expect([log, swapped]).toEqual([['show'], 0]);
		advance(1);
		expect(swapped).toBe(1);
		advance(HOLD_MS);
		expect(log).toEqual(['show', 'fadeOut']);
		loader.animationEnded('pt-scrim-out');
		expect(log).toEqual(['show', 'fadeOut', 'hide']);
	});

	it('runs a language swap at once, uncovered, when motion is off', () => {
		const { loader, log } = setup(false);
		let swapped = 0;
		loader.flash(() => (swapped += 1));
		expect([log, swapped]).toEqual([[], 1]);
	});

	it('never stays up when a navigation does not complete', () => {
		const { loader, log, advance } = setup();
		loader.navigate();
		advance(SAFETY_MS - 1);
		expect(log).toEqual(['show']);
		advance(1);
		expect(log).toEqual(['show', 'hide']);
	});

	it('removes the overlay at once on cancel', () => {
		const { loader, log, pending } = setup();
		loader.navigate();
		loader.cancel();
		expect(log).toEqual(['show', 'hide']);
		expect(pending()).toBe(0);
	});
});

describe('page loader wiring', () => {
	const source = readFileSync('src/lib/components/PageTransition.svelte', 'utf8');
	const css = source.match(/<style>([\s\S]*?)<\/style>/)?.[1] ?? '';
	const svelte = source.replace(/<style>[\s\S]*?<\/style>/, '');

	it('hands every timing to the CSS that animates with it', () => {
		for (const name of ['--pt-in', '--pt-out', '--pt-scrim', '--pt-scrim-delay']) {
			expect(svelte, name).toContain(`${name}:`);
			expect(css, name).toContain(`var(${name})`);
		}
	});

	it('leaves the timing to createLoader and reports the scrim animation ends to it', () => {
		expect(svelte).not.toContain('setTimeout');
		expect(svelte).toMatch(/class="pt-scrim"[^>]*onanimationend=\{[^}]*animationEnded/);
		expect(css).toMatch(/\.is-out \.pt-scrim \{\s*animation: pt-scrim-out /);
	});

	// The loader hides when the animation named pt-scrim-out ends. Svelte renames
	// a keyframe a component defines unless it is marked global, and the event
	// would then carry the new name: the loader would stay up until SAFETY_MS.
	it('keeps the name of the scrim keyframe that the loader waits for', () => {
		expect(readFileSync('src/lib/transition.ts', 'utf8')).toContain("name === 'pt-scrim-out'");
		expect(css).toMatch(/@keyframes -global-pt-scrim-out \{/);
	});

	it('releases the page entrance when the overlay starts to fade out', () => {
		expect(svelte).toMatch(/fadeOut\(\) \{[^}]*classList\.remove\('is-transitioning'\)/);
	});

	// The owner, 2026-12-09: the loader always follows the current accent. The
	// theme's second colour is another hue for every accent.
	it('draws the loader with the current accent only', () => {
		const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([, selector]) =>
			/\.pt-|\.page-transition/.test(selector)
		);
		expect(rules.length).toBeGreaterThan(20);
		const offenders = rules
			.filter(([, , body]) => body.includes('--accent-2'))
			.map(([, selector]) => selector.trim());
		expect(offenders).toEqual([]);
	});
});
