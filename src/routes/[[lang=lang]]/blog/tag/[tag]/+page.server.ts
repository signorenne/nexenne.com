import { error } from '@sveltejs/kit';
import { getTagPages } from '#lib/content/blog.server.ts';
import type { EntryGenerator, PageServerLoad } from './$types';

export const entries: EntryGenerator = () =>
	getTagPages('en').flatMap((t) => [{ tag: t.slug }, { lang: 'it', tag: t.slug }]);

export const load: PageServerLoad = ({ params }) => {
	const lang = params.lang === 'it' ? 'it' : 'en';
	const page = getTagPages(lang).find((t) => t.slug === params.tag);
	if (!page) throw error(404, 'Tag not found');
	return {
		tag: {
			name: page.tag,
			slug: page.slug,
			posts: page.posts.map((p) => ({ slug: p.slug, title: p.title }))
		},
		posts: page.posts,
		lang
	};
};
