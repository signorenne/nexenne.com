import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { get } from 'svelte/store';
import { DICT } from '#lib/i18n/dict.ts';

describe('root layout load', () => {
	it("registers only the URL's language before render and returns no data", async () => {
		vi.resetModules();
		const i18n = await import('#lib/i18n.ts');
		const { load } = await import('./+layout.ts');
		const result = await load({ url: new URL('http://localhost/it/about/'), data: null } as never);
		expect(result).toBeUndefined();
		i18n.lang.set('it');
		expect(get(i18n.t)('sidemap.about')).toBe(DICT.it['sidemap.about']);
		i18n.lang.set('en');
		expect(get(i18n.t)('sidemap.about')).toBe('sidemap.about');
	});
});

describe('root layout mount', () => {
	const layout = readFileSync('src/routes/+layout.svelte', 'utf8');

	it('marks the app hydrated, so later article loads fetch their body file', () => {
		const start = layout.indexOf('onMount(() => {');
		const mount = layout.slice(start, layout.indexOf('\n\t});', start));
		expect(start).toBeGreaterThan(-1);
		expect(mount).toContain('markHydrated();');
	});
});

describe('root layout head URLs', () => {
	const layout = readFileSync('src/routes/+layout.svelte', 'utf8');

	it('builds absolute URLs from the site root with the base path, or from the page URL', () => {
		const uses = layout
			.split('\n')
			.map((line) => line.trim())
			.filter((line) => line.includes('SITE_URL') && line !== 'SITE_URL,');
		expect(uses).toEqual([
			'const siteRoot = `${SITE_URL}${BASE_PATH}`;',
			'let canonicalUrl = $derived(`${SITE_URL}${page.url.pathname}`);'
		]);
	});
});
