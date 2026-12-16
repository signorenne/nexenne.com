import { afterEach, describe, expect, it, vi } from 'vitest';

describe('the html lang of a prerendered page', () => {
	afterEach(() => vi.doUnmock('#lib/base-path.ts'));

	it.each([
		['', '/it/about/', 'it'],
		['', '/about/', 'en'],
		['/site', '/site/it/about/', 'it'],
		['/site', '/site/about/', 'en']
	])('with base %j is the language of %s', async (base, pathname, lang) => {
		vi.resetModules();
		vi.doMock('#lib/base-path.ts', () => ({ BASE_PATH: base }));
		const { handle } = await import('./hooks.server.ts');
		let html = '';
		const resolve = (
			_event: unknown,
			opts: { transformPageChunk: (c: { html: string }) => string }
		) => {
			html = opts.transformPageChunk({ html: '<html lang="%lang%">' });
			return new Response(html);
		};
		await handle({ event: { url: new URL(`http://localhost${pathname}`) }, resolve } as never);
		expect(html).toBe(`<html lang="${lang}">`);
	});
});
