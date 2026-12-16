import { beforeEach, describe, expect, it, vi } from 'vitest';

beforeEach(() => vi.resetModules());

async function modules() {
	return {
		body: await import('#lib/content/article-body.ts'),
		page: await import('./+page.ts'),
		paths: await import('../../../../test/stubs/app-paths.ts')
	};
}

describe('case study page universal load', () => {
	it('hands the server fields on, with the HTML in place of the body', async () => {
		const { body, page } = await modules();
		const data = {
			caseStudy: { slug: 'x' },
			body: new body.ServerHtml('<p>body</p>'),
			next: 'n',
			lang: 'en',
			related: []
		};
		const out = await page.load({
			data,
			params: { slug: 'x' },
			fetch: vi.fn(),
			depends: vi.fn()
		} as never);
		expect(out).toEqual({
			caseStudy: { slug: 'x' },
			next: 'n',
			lang: 'en',
			related: [],
			html: '<p>body</p>'
		});
	});

	it.each([
		['English', undefined, '/work/x/body.json'],
		['Italian', 'it', '/it/work/x/body.json']
	])('fetches the %s body file after hydration', async (_name, lang, url) => {
		const { body, page } = await modules();
		body.markHydrated();
		const fetch = vi.fn(async () => new Response(JSON.stringify({ html: '<p>fetched</p>' })));
		const data = { body: new body.ServerHtml(null) };
		const out = (await page.load({
			data,
			params: { slug: 'x', lang },
			fetch,
			depends: vi.fn()
		} as never)) as {
			html: string;
		};
		expect(fetch).toHaveBeenCalledWith(url);
		expect(out.html).toBe('<p>fetched</p>');
	});

	it('builds the body file URL under the base path', async () => {
		const { body, page, paths } = await modules();
		paths.setStubBase('/site');
		try {
			body.markHydrated();
			const fetch = vi.fn(async () => new Response(JSON.stringify({ html: '<p>fetched</p>' })));
			const data = { body: new body.ServerHtml(null) };
			await page.load({
				data,
				params: { slug: 'x', lang: 'it' },
				fetch,
				depends: vi.fn()
			} as never);
			expect(fetch).toHaveBeenCalledWith('/site/it/work/x/body.json');
		} finally {
			paths.setStubBase('');
		}
	});
});
