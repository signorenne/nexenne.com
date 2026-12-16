import { describe, expect, it } from 'vitest';
import { getAllPosts } from '#lib/content/blog.server.ts';
import { ServerHtml } from '#lib/content/article-body.ts';
import { load } from './+page.server.ts';

async function run(slug: string, lang: 'en' | 'it') {
	const params = lang === 'it' ? { slug, lang } : { slug };
	return (await load({ params } as never)) as Exclude<Awaited<ReturnType<typeof load>>, void>;
}

describe('post page load', () => {
	const bundle = getAllPosts().find((b) => b.byLang.en && b.byLang.it)!;

	it.each(['en', 'it'] as const)(
		'returns the %s entry without its HTML, and the HTML as a server-only body',
		async (lang) => {
			const data = await run(bundle.slug, lang);
			const { html, ...meta } = bundle.byLang[lang]!;
			expect(data).not.toHaveProperty('bundle');
			expect(data.post).toEqual(meta);
			expect(data.body).toBeInstanceOf(ServerHtml);
			expect(data.body.html).toBe(html);
		}
	);
});
