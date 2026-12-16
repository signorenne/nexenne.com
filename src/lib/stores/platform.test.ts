import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { get } from 'svelte/store';
import { modKey, modKeyFor } from '#lib/stores/platform.ts';

describe('modKeyFor', () => {
	it.each([
		'macOS',
		'MacIntel',
		'iPhone',
		'iPad',
		'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:133.0) Gecko/20100101 Firefox/133.0'
	])('gives the command key on %s', (platform) => {
		expect(modKeyFor(platform)).toBe('⌘');
	});

	it.each([
		'Windows',
		'Win32',
		'Linux',
		'Linux x86_64',
		'Android',
		'Chrome OS',
		'Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0',
		'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
		''
	])('gives Ctrl on %s', (platform) => {
		expect(modKeyFor(platform)).toBe('Ctrl');
	});
});

describe('modKey', () => {
	afterEach(() => {
		vi.unstubAllGlobals();
		vi.doUnmock('$app/env');
		vi.resetModules();
	});

	async function inBrowser(navigator: object): Promise<string> {
		vi.resetModules();
		vi.doMock('$app/env', () => ({ browser: true }));
		vi.stubGlobal('navigator', navigator);
		const platform = await import('#lib/stores/platform.ts');
		return get(platform.modKey);
	}

	it('holds the command key while prerendering', () => {
		expect(get(modKey)).toBe('⌘');
	});

	it('resolves to Ctrl for a visitor on Windows', async () => {
		expect(await inBrowser({ platform: 'Win32', userAgent: 'Mozilla/5.0 (Windows NT 10.0)' })).toBe(
			'Ctrl'
		);
	});

	it('reads userAgentData before the older platform field', async () => {
		expect(
			await inBrowser({
				userAgentData: { platform: 'Windows' },
				platform: 'MacIntel',
				userAgent: ''
			})
		).toBe('Ctrl');
	});

	it('falls back to the user agent when no platform is given', async () => {
		expect(
			await inBrowser({ platform: '', userAgent: 'Mozilla/5.0 (X11; Linux x86_64; rv:133.0)' })
		).toBe('Ctrl');
	});
});

describe('first-paint script in src/app.html', () => {
	const html = readFileSync(new URL('../../app.html', import.meta.url), 'utf8');
	const boot = /<script>([\s\S]*?)<\/script>/.exec(html)?.[1] ?? '';

	function firstPaintMod(navigator: object): string | undefined {
		const attrs: Record<string, string> = {};
		runInNewContext(boot, {
			window: { location: { pathname: '/' }, matchMedia: () => ({ matches: false }) },
			document: { documentElement: { setAttribute: (k: string, v: string) => (attrs[k] = v) } },
			localStorage: { getItem: () => null },
			navigator
		});
		return attrs['data-mod'];
	}

	it.each([
		{ platform: 'MacIntel', userAgent: '' },
		{ platform: 'iPhone', userAgent: '' },
		{ userAgentData: { platform: 'macOS' }, platform: '', userAgent: '' },
		{ platform: 'Win32', userAgent: '' },
		{ platform: 'Linux x86_64', userAgent: '' },
		{ userAgentData: { platform: 'Windows' }, platform: 'MacIntel', userAgent: '' },
		{ platform: '', userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15)' },
		{ platform: '', userAgent: 'Mozilla/5.0 (X11; Linux x86_64)' }
	])('marks the root with the key the modKey store picks for %o', async (navigator) => {
		vi.resetModules();
		vi.doMock('$app/env', () => ({ browser: true }));
		vi.stubGlobal('navigator', navigator);
		const key = get((await import('#lib/stores/platform.ts')).modKey);
		vi.unstubAllGlobals();
		vi.doUnmock('$app/env');
		expect(firstPaintMod(navigator)).toBe(key === '⌘' ? 'cmd' : 'ctrl');
	});
});
