import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { isSameDocumentUpdate, snapToTarget } from '#lib/navigation.ts';

describe('isSameDocumentUpdate', () => {
	it('is true for a shallow goto (tag filter, table of contents fragment)', () => {
		expect(isSameDocumentUpdate({ type: 'goto', shallow: true })).toBe(true);
	});

	it('is false for Back or Forward to an entry a shallow goto wrote, which loads a page', () => {
		expect(isSameDocumentUpdate({ type: 'popstate', shallow: true })).toBe(false);
	});

	it('is false for every navigation that is not shallow', () => {
		for (const type of ['goto', 'link', 'popstate', 'form', 'leave', 'enter'] as const) {
			expect(isSameDocumentUpdate({ type, shallow: false }), type).toBe(false);
		}
	});
});

describe('snapToTarget', () => {
	function page(ids: string[] = []) {
		const seen: string[] = [];
		const into: string[] = [];
		const scrolls: Array<[number, number]> = [];
		const style = { scrollBehavior: 'smooth' };
		const behaviorDuringScroll: string[] = [];
		const doc = {
			getElementById(id: string) {
				seen.push(id);
				return ids.includes(id)
					? {
							scrollIntoView() {
								into.push(id);
								behaviorDuringScroll.push(style.scrollBehavior);
							}
						}
					: null;
			},
			documentElement: { style },
			defaultView: {
				scrollTo(x: number, y: number) {
					scrolls.push([x, y]);
					behaviorDuringScroll.push(style.scrollBehavior);
				}
			}
		};
		return { doc, seen, into, scrolls, style, behaviorDuringScroll };
	}

	it("scrolls the fragment's target into view instead of going to the top", () => {
		const p = page(['what-is-an-encoder']);
		snapToTarget('#what-is-an-encoder', p.doc);
		expect(p.into).toEqual(['what-is-an-encoder']);
		expect(p.scrolls).toEqual([]);
	});

	it('goes to the top without a fragment, or when no element has its id', () => {
		for (const hash of ['', '#', '#missing']) {
			const p = page(['intro']);
			snapToTarget(hash, p.doc);
			expect(p.scrolls, hash).toEqual([[0, 0]]);
			expect(p.into, hash).toEqual([]);
		}
	});

	it('decodes an escaped fragment, and looks up a malformed one as it is', () => {
		const escaped = page(['café']);
		snapToTarget('#caf%C3%A9', escaped.doc);
		expect(escaped.into).toEqual(['café']);
		const malformed = page(['50%']);
		snapToTarget('#50%', malformed.doc);
		expect(malformed.into).toEqual(['50%']);
	});

	it('jumps without the smooth scroll, then restores it', () => {
		const p = page(['intro']);
		snapToTarget('#intro', p.doc);
		expect(p.behaviorDuringScroll).toEqual(['auto']);
		expect(p.style.scrollBehavior).toBe('smooth');
	});

	it("is how the page transition places an arrived page, with the URL's fragment", () => {
		const source = readFileSync('src/lib/components/PageTransition.svelte', 'utf8');
		expect(source).toMatch(/import \{[^}]*\bsnapToTarget\b[^}]*\} from '#lib\/navigation\.ts'/);
		expect(source).toContain('snapToTarget(nav.to?.url.hash');
		expect(source).not.toMatch(/function snapTo/);
	});
});
