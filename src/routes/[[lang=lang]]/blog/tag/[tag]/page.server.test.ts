import { describe, expect, it } from 'vitest';
import { getTagPages } from '#lib/content/blog.server.ts';
import { entries, load } from './+page.server.ts';

async function run(tag: string, lang: 'en' | 'it') {
	const params = lang === 'it' ? { tag, lang } : { tag };
	return (await load({ params } as never)) as Exclude<Awaited<ReturnType<typeof load>>, void>;
}

describe('tag page load', () => {
	const slugs = getTagPages('en').map((t) => t.slug);

	it('lists the posts of the tag in the page language, newest first', async () => {
		const it = await run('cpp', 'it');
		expect(it.tag?.name).toBe('C++');
		expect(it.tag?.slug).toBe('cpp');
		expect(it.tag?.posts.at(-1)).toEqual({
			slug: 'cpp_project_structure',
			title: 'Come strutturare un progetto C++'
		});
		expect(it.posts.every((p: { lang: string }) => p.lang === 'it')).toBe(true);
		expect(it.lang).toBe('it');
		const en = await run('cpp', 'en');
		expect(en.tag?.posts.at(-1)?.title).toBe('How to structure a C++ project');
		expect(en.lang).toBe('en');
	});

	it('answers 404 for a slug that is no tag', async () => {
		await expect(run('no-such-tag', 'en')).rejects.toMatchObject({ status: 404 });
	});

	it('prerenders every tag page in both languages', async () => {
		const list = await entries();
		expect(list).toEqual(slugs.flatMap((tag) => [{ tag }, { lang: 'it', tag }]));
		expect(list).toContainEqual({ lang: 'it', tag: 'gnu-linux' });
	});
});
