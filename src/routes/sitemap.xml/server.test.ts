import { describe, it, expect, vi } from 'vitest';
import { OPEN_TARGETS } from '#lib/terminal.ts';

vi.mock('#lib/content/blog.server.ts', () => ({
	getAllPosts: () => [
		{ slug: 'post-one', source: { date: '2026-01-01', lastmod: '2026-02-01' } },
		{ slug: 'post-two', source: { date: '2026-01-02', lastmod: '' } }
	],
	getTagPages: () => [
		{ tag: 'C++', slug: 'cpp', posts: [] },
		{ tag: 'GNU/Linux', slug: 'gnu-linux', posts: [] }
	]
}));

vi.mock('#lib/content/work.server.ts', () => ({
	getAllWork: () => [{ slug: 'work-one' }]
}));

const { GET } = await import('./+server');

async function body(): Promise<string> {
	const res = (GET as () => Response)();
	return await res.text();
}

describe('sitemap.xml', () => {
	it('emits both languages for every static route', async () => {
		const xml = await body();
		expect(xml).toContain('<loc>https://nexenne.com/</loc>');
		expect(xml).toContain('<loc>https://nexenne.com/it/</loc>');
		expect(xml).toContain('<loc>https://nexenne.com/about/</loc>');
		expect(xml).toContain('<loc>https://nexenne.com/it/about/</loc>');
		expect(xml).toContain('<loc>https://nexenne.com/brand/</loc>');
		expect(xml).toContain('<loc>https://nexenne.com/it/brand/</loc>');
		expect(xml).not.toContain('<loc>https://nexenne.com/card/</loc>');
	});

	it('emits both languages for posts and work', async () => {
		const xml = await body();
		expect(xml).toContain('<loc>https://nexenne.com/blog/post-one/</loc>');
		expect(xml).toContain('<loc>https://nexenne.com/it/blog/post-one/</loc>');
		expect(xml).toContain('<loc>https://nexenne.com/work/work-one/</loc>');
		expect(xml).toContain('<loc>https://nexenne.com/it/work/work-one/</loc>');
	});

	it('emits both languages for every tag page, with no last-modified date', async () => {
		const xml = await body();
		const entry = (loc: string) =>
			xml.match(new RegExp(`<url>\\s*<loc>${loc}</loc>[\\s\\S]*?</url>`))?.[0] ?? '';
		for (const loc of [
			'https://nexenne.com/blog/tag/cpp/',
			'https://nexenne.com/it/blog/tag/cpp/',
			'https://nexenne.com/blog/tag/gnu-linux/',
			'https://nexenne.com/it/blog/tag/gnu-linux/'
		]) {
			expect(entry(loc)).toContain(`<loc>${loc}</loc>`);
			expect(entry(loc)).not.toContain('<lastmod>');
		}
		expect(entry('https://nexenne.com/it/blog/tag/cpp/')).toContain(
			'hreflang="en" href="https://nexenne.com/blog/tag/cpp/"'
		);
	});

	it('declares hreflang alternates linking the two language versions', async () => {
		const xml = await body();
		expect(xml).toContain(
			'<xhtml:link rel="alternate" hreflang="en" href="https://nexenne.com/about/" />'
		);
		expect(xml).toContain(
			'<xhtml:link rel="alternate" hreflang="it" href="https://nexenne.com/it/about/" />'
		);
		expect(xml).toContain('hreflang="x-default" href="https://nexenne.com/about/"');
	});

	it('uses the post lastmod when available, falling back to the date', async () => {
		const xml = await body();
		expect(xml).toContain('<lastmod>2026-02-01</lastmod>'); // post-one lastmod
		expect(xml).toContain('<lastmod>2026-01-02</lastmod>'); // post-two falls back to date
	});

	it('gives static and work pages no last-modified date, since none is authored', async () => {
		const xml = await body();
		const entry = (loc: string) =>
			xml.match(new RegExp(`<url>\\s*<loc>${loc}</loc>[\\s\\S]*?</url>`))?.[0] ?? '';
		for (const loc of [
			'https://nexenne.com/about/',
			'https://nexenne.com/it/',
			'https://nexenne.com/work/work-one/',
			'https://nexenne.com/it/work/work-one/'
		]) {
			expect(entry(loc)).toContain(`<loc>${loc}</loc>`);
			expect(entry(loc)).not.toContain('<lastmod>');
		}
		expect(entry('https://nexenne.com/blog/post-one/')).toContain('<lastmod>2026-02-01</lastmod>');
		expect((xml.match(/<lastmod>/g) ?? []).length).toBe(4);
	});

	it('produces exactly two <url> entries per path', async () => {
		const xml = await body();
		const urlCount = (xml.match(/<url>/g) ?? []).length;
		const locs = Array.from(
			xml.matchAll(/<loc>(https:\/\/nexenne\.com[^<]+)<\/loc>/g),
			(match) => match[1]
		);
		const counts = new Map<string, number>();

		for (const loc of locs) {
			const path = loc.replace('https://nexenne.com', '').replace(/^\/it(?=\/|$)/, '') || '/';
			counts.set(path, (counts.get(path) ?? 0) + 1);
		}

		expect(urlCount).toBe(locs.length);
		for (const count of counts.values()) expect(count).toBe(2);
	});

	it('puts the configured base into every URL', async () => {
		vi.resetModules();
		vi.doMock('#lib/base-path.ts', () => ({ BASE_PATH: '/site' }));
		try {
			const fresh = await import('./+server');
			const xml = await (fresh.GET as () => Response)().text();
			expect(xml).toContain('<loc>https://nexenne.com/site/</loc>');
			expect(xml).toContain('<loc>https://nexenne.com/site/it/</loc>');
			expect(xml).toContain('<loc>https://nexenne.com/site/it/blog/post-one/</loc>');
			expect(xml).toContain('hreflang="it" href="https://nexenne.com/site/it/about/"');
			expect(xml).not.toMatch(/https:\/\/nexenne\.com(?!\/site\/)/);
		} finally {
			vi.doUnmock('#lib/base-path.ts');
		}
	});

	it('declares the xhtml namespace', async () => {
		const xml = await body();
		expect(xml).toContain('xmlns:xhtml="http://www.w3.org/1999/xhtml"');
	});

	// The terminal's `open` command navigates by path, so a target the site does
	// not publish would send visitors to a 404 the rest of the site cannot reach.
	it('publishes every page the terminal can open', async () => {
		const xml = await body();
		for (const target of OPEN_TARGETS) {
			expect(xml).toContain(`<loc>https://nexenne.com${target.path}</loc>`);
		}
	});
});
