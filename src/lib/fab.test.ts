import { describe, expect, it } from 'vitest';
import { nextFab, type FabScroll } from '#lib/fab.ts';

const shown: FabScroll = { hidden: false, lastY: 0, peakY: 0 };
const page = { maxY: 3000, open: false, focused: false, held: false };

/** Feed scroll positions one after another and return the last state. */
function scroll(start: FabScroll, ys: number[], over: Partial<typeof page> = {}): FabScroll {
	return ys.reduce((state, y) => nextFab(state, { ...page, ...over, y }), start);
}

describe('the settings button on scroll', () => {
	it('goes away while the page scrolls down past 120 px', () => {
		expect(scroll(shown, [100, 400, 600]).hidden).toBe(true);
		expect(scroll(shown, [100, 120]).hidden).toBe(true);
	});

	it('stays within the first 120 px, also going down', () => {
		expect(scroll(shown, [40, 80, 119]).hidden).toBe(false);
	});

	it('comes back after scrolling up 50 px, in small steps too', () => {
		const away = scroll(shown, [400, 600]);
		expect(away.hidden).toBe(true);
		expect(scroll(away, [590, 580, 570, 560, 550]).hidden).toBe(false);
	});

	it('stays away for an upward move under 24 px and comes back at 24', () => {
		const away = scroll(shown, [400, 600]);
		expect(away.hidden).toBe(true);
		expect(scroll(away, [577]).hidden).toBe(true);
		expect(scroll(away, [576]).hidden).toBe(false);
	});

	it('stays away through the bounce past the end of the page (iOS)', () => {
		const away = scroll(shown, [400, 2900, 3000]);
		expect(scroll(away, [3060, 3030, 3000]).hidden).toBe(true);
	});

	it('comes back near the top while away', () => {
		const away = scroll(shown, [400, 600]);
		expect(scroll(away, [100]).hidden).toBe(false);
	});

	it('stays while its panel is open or it has keyboard focus', () => {
		expect(scroll(shown, [400, 600], { open: true }).hidden).toBe(false);
		expect(scroll(shown, [400, 600], { focused: true }).hidden).toBe(false);
	});

	it('comes back when keyboard focus reaches it while away', () => {
		const away = scroll(shown, [400, 600]);
		expect(nextFab(away, { ...page, y: 600, focused: true }).hidden).toBe(false);
	});
});

describe('the settings button under a resting pointer', () => {
	it('stays away through an upward scroll and the top zone, and comes back on release', () => {
		const away = scroll(shown, [400, 600]);
		const held = scroll(away, [550, 100], { held: true });
		expect(held.hidden).toBe(true);
		expect(nextFab(held, { ...page, y: 100 }).hidden).toBe(false);
	});

	it('counts the deepest point reached while held when it is released', () => {
		const away = scroll(shown, [400, 600]);
		const held = scroll(away, [900, 860], { held: true });
		expect(held.hidden).toBe(true);
		expect(nextFab(held, { ...page, y: 860 }).hidden).toBe(false);
	});

	it('stays shown through a downward scroll and leaves at the next one after release', () => {
		const held = scroll(shown, [400, 600], { held: true });
		expect(held.hidden).toBe(false);
		expect(scroll(held, [600, 650]).hidden).toBe(true);
	});

	it('is not sent away on release when the last move while held was up', () => {
		const back = scroll(shown, [400, 600, 550]);
		expect(back.hidden).toBe(false);
		const held = scroll(back, [700, 650], { held: true });
		expect(nextFab(held, { ...page, y: 650 }).hidden).toBe(false);
	});

	it('still comes back for its open panel or keyboard focus', () => {
		const away = scroll(shown, [400, 600]);
		expect(nextFab(away, { ...page, y: 600, held: true, open: true }).hidden).toBe(false);
		expect(nextFab(away, { ...page, y: 600, held: true, focused: true }).hidden).toBe(false);
	});
});
