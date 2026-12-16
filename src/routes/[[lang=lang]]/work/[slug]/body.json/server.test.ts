import { describe, expect, it } from 'vitest';
import { getAllWork } from '#lib/content/work.server.ts';
import { entries, GET, prerender } from './+server.ts';

describe('the case study body file', () => {
	const all = getAllWork();
	const bundle = all.find((b) => b.byLang.en && b.byLang.it)!;

	it('is prerendered for both languages of every case study', async () => {
		expect(prerender).toBe(true);
		const list = await entries();
		expect(list).toHaveLength(all.length * 2);
		expect(list).toContainEqual({ slug: bundle.slug });
		expect(list).toContainEqual({ slug: bundle.slug, lang: 'it' });
	});

	it.each(['en', 'it'] as const)("holds the %s entry's HTML", async (lang) => {
		const params = lang === 'it' ? { slug: bundle.slug, lang } : { slug: bundle.slug };
		const response = await GET({ params } as never);
		expect(await response.json()).toEqual({ html: bundle.byLang[lang]!.html });
	});

	it('answers 404 for an unknown slug', async () => {
		await expect(async () =>
			GET({ params: { slug: 'zz-missing' } } as never)
		).rejects.toMatchObject({
			status: 404
		});
	});
});
