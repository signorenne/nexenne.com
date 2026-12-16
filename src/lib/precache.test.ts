import { describe, expect, it } from 'vitest';
import { offlineFallbacks, shellFiles } from '#lib/precache.ts';

describe('shellFiles', () => {
	it.each([
		'/fonts/inter-tight.woff2',
		'/fonts/jetbrains-mono-700.woff2',
		'/favicon.svg',
		'/favicon-96.png',
		'/apple-touch-icon.png',
		'/icon-192.png',
		'/icon-512.png',
		'/site.webmanifest',
		'/og-default.png',
		'/masks/radial-fade.png'
	])('stores %s up front', (path) => {
		expect(shellFiles([path], '')).toEqual([path]);
	});

	it.each([
		'/blog/images/can_protocol/can-arbitration.svg',
		'/blog/covers/can_protocol.webp',
		'/work/codex-micro/product.webp',
		'/work/trackomatic/home_screen.webp',
		'/profile.webp',
		'/card-front.png',
		'/card-back.png',
		'/nicolo.vcf',
		'/robots.txt',
		'/logo_letter.svg',
		'/site.webmanifest.bak',
		'/fonts-backup/old.woff2',
		'/blog/fonts/inter-tight.woff2'
	])('leaves %s to be stored on first use', (path) => {
		expect(shellFiles([path], '')).toEqual([]);
	});

	it('reads the paths under the base the site is served from', () => {
		expect(
			shellFiles(
				[
					'/site/fonts/inter-tight.woff2',
					'/site/blog/covers/can_protocol.webp',
					'/site/favicon.svg'
				],
				'/site'
			)
		).toEqual(['/site/fonts/inter-tight.woff2', '/site/favicon.svg']);
	});
});

describe('offlineFallbacks', () => {
	it('tries the English home first for an English page', () => {
		expect(offlineFallbacks('/blog/can_protocol/', '')).toEqual(['/', '/it/']);
		expect(offlineFallbacks('/', '')).toEqual(['/', '/it/']);
	});

	it('tries the Italian home first for an Italian page', () => {
		expect(offlineFallbacks('/it/blog/can_protocol/', '')).toEqual(['/it/', '/']);
		expect(offlineFallbacks('/it', '')).toEqual(['/it/', '/']);
	});

	it('does not take a path that merely starts with "it" for Italian', () => {
		expect(offlineFallbacks('/items/', '')).toEqual(['/', '/it/']);
	});

	it('keeps the base the site is served from', () => {
		expect(offlineFallbacks('/site/it/about/', '/site')).toEqual(['/site/it/', '/site/']);
		expect(offlineFallbacks('/site/about/', '/site')).toEqual(['/site/', '/site/it/']);
	});
});
