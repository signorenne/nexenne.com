import { beforeEach, describe, expect, it, vi } from 'vitest';

let mod: typeof import('./article-body.ts');
let invalidate: (typeof import('../../test/stubs/app-navigation.ts'))['invalidate'];
const depends = vi.fn();

function fakeFetch(status: number, html = '') {
	return vi.fn(async () => new Response(JSON.stringify({ html }), { status }));
}

const node = (pending: boolean) =>
	({
		querySelector: (selector: string) =>
			pending && selector.includes('data-article-pending') ? {} : null
	}) as unknown as HTMLElement;

beforeEach(async () => {
	vi.resetModules();
	({ invalidate } = await import('../../test/stubs/app-navigation.ts'));
	mod = await import('./article-body.ts');
});

describe('articleHtml', () => {
	it("returns the server's HTML during the server render and fetches nothing", async () => {
		const fetch = fakeFetch(200, '<p>other</p>');
		const html = await mod.articleHtml(new mod.ServerHtml('<p>body</p>'), '/x/body.json', fetch, depends);
		expect(html).toBe('<p>body</p>');
		expect(fetch).not.toHaveBeenCalled();
		expect(depends).toHaveBeenCalledWith(mod.ARTICLE_BODY);
	});

	it('returns the non-empty pending marker during hydration and fetches nothing', async () => {
		const fetch = fakeFetch(200, '<p>body</p>');
		const html = await mod.articleHtml(new mod.ServerHtml(null), '/x/body.json', fetch, depends);
		expect(html).toBe(mod.PENDING);
		expect(html).toContain('<template data-article-pending>');
		expect(fetch).not.toHaveBeenCalled();
	});

	it('fetches the body file after hydration', async () => {
		mod.markHydrated();
		const fetch = fakeFetch(200, '<p>fetched body</p>');
		const html = await mod.articleHtml(new mod.ServerHtml(null), '/it/blog/x/body.json', fetch, depends);
		expect(fetch).toHaveBeenCalledWith('/it/blog/x/body.json');
		expect(html).toBe('<p>fetched body</p>');
	});

	it("fails with the body file's status when it cannot be fetched", async () => {
		mod.markHydrated();
		await expect(
			mod.articleHtml(new mod.ServerHtml(null), '/blog/x/body.json', fakeFetch(404), depends)
		).rejects.toMatchObject({ status: 404 });
	});
});

describe('recoverBody', () => {
	it('reloads the body when the pending marker was rendered', async () => {
		mod.recoverBody(node(true));
		expect(invalidate.calls).toEqual([mod.ARTICLE_BODY]);
		const fetch = fakeFetch(200, '<p>recovered</p>');
		expect(await mod.articleHtml(new mod.ServerHtml(null), '/blog/x/body.json', fetch, depends)).toBe(
			'<p>recovered</p>'
		);
	});

	it('does nothing when the server body was kept', async () => {
		mod.recoverBody(node(false));
		expect(invalidate.calls).toEqual([]);
		const fetch = fakeFetch(200, '<p>body</p>');
		expect(await mod.articleHtml(new mod.ServerHtml(null), '/blog/x/body.json', fetch, depends)).toBe(
			mod.PENDING
		);
	});
});
