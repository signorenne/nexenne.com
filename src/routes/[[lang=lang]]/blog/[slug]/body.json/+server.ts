import { error, json } from '@sveltejs/kit';
import { getAllPosts, getPost, pickPost } from '#lib/content/blog.server.ts';
import { langFromParam } from '#lib/paths.ts';
import type { EntryGenerator, RequestHandler } from './$types';

export const prerender = true;

export const entries: EntryGenerator = () =>
	getAllPosts().flatMap((b) => [{ slug: b.slug }, { lang: 'it', slug: b.slug }]);

export const GET: RequestHandler = ({ params }) => {
	const bundle = getPost(params.slug);
	if (!bundle) throw error(404, 'Post not found');
	return json({ html: pickPost(bundle, langFromParam(params.lang)).html });
};
