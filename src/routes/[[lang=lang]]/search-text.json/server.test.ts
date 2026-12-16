import { describe, expect, it, vi } from 'vitest';

vi.mock('#lib/content/search.server.ts', () => ({
	articleTexts: (lang: string) => [{ path: `/${lang}-marker/` }]
}));

const { entries, GET, prerender } = await import('./+server.ts');

describe('search-text.json', () => {
	it('is prerendered once per language', async () => {
		expect(prerender).toBe(true);
		expect(await entries()).toEqual([{}, { lang: 'it' }]);
	});

	it.each([
		['English', undefined, 'en'],
		['Italian', 'it', 'it']
	])('answers the %s file', async (_name, lang, code) => {
		const response = await GET({ params: lang ? { lang } : {} } as never);
		expect(response.headers.get('content-type')).toContain('application/json');
		expect(await response.json()).toEqual([{ path: `/${code}-marker/` }]);
	});
});
