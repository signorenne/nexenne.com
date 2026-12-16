import { describe, expect, it } from 'vitest';
import { coverImages, srcset } from '#lib/srcset.ts';

describe('srcset', () => {
	it('lists each image as its URL and width, in the order given', () => {
		const images = [
			{ src: '/a.webp', width: 560 },
			{ src: '/a@2x.webp', width: 1120 },
			{ src: '/cover.webp', width: 1600 }
		];
		expect(srcset(images, (s) => `/base${s}`)).toBe(
			'/base/a.webp 560w, /base/a@2x.webp 1120w, /base/cover.webp 1600w'
		);
	});

	it('keeps only the first of two images with the same width', () => {
		const images = [
			{ src: '/a.webp', width: 560 },
			{ src: '/a@2x.webp', width: 626 },
			{ src: '/cover.webp', width: 626 }
		];
		expect(srcset(images)).toBe('/a.webp 560w, /a@2x.webp 626w');
	});

	it('drops a repeated width that is not next to the first one', () => {
		const images = [
			{ src: '/a.webp', width: 560 },
			{ src: '/a@2x.webp', width: 1120 },
			{ src: '/cover.webp', width: 560 }
		];
		expect(srcset(images)).toBe('/a.webp 560w, /a@2x.webp 1120w');
	});

	it('leaves out an image of unknown width', () => {
		const images = [
			{ src: '/a.webp', width: 560 },
			{ src: '/cover.webp', width: 0 }
		];
		expect(srcset(images)).toBe('/a.webp 560w');
	});

	it('gives an empty string for no images', () => {
		expect(srcset([])).toBe('');
	});
});

describe('coverImages', () => {
	it('lists the cover first, then its smaller copies', () => {
		const post = {
			image: '/c.webp',
			imageWidth: 1600,
			thumbs: [
				{ src: '/t.webp', width: 560 },
				{ src: '/t@2x.webp', width: 1120 }
			]
		};
		expect(srcset(coverImages(post))).toBe('/c.webp 1600w, /t.webp 560w, /t@2x.webp 1120w');
	});

	it('serves the cover itself, not a copy of the same width', () => {
		const post = {
			image: '/c.webp',
			imageWidth: 626,
			thumbs: [
				{ src: '/t.webp', width: 560 },
				{ src: '/t@2x.webp', width: 626 }
			]
		};
		expect(srcset(coverImages(post))).toBe('/c.webp 626w, /t.webp 560w');
	});

	it('leaves the cover out when its width is unknown', () => {
		const post = { image: '/c.webp', imageWidth: null, thumbs: [{ src: '/t.webp', width: 560 }] };
		expect(srcset(coverImages(post))).toBe('/t.webp 560w');
	});
});
