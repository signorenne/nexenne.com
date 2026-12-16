import { error } from '@sveltejs/kit';
import { getAllPosts } from '#lib/content/blog.server.ts';
import { getAllWork } from '#lib/content/work.server.ts';
import { cardText } from '#lib/og/text.server.ts';
import { renderOg } from '#lib/og/render.server.ts';
import type { RequestHandler, EntryGenerator } from './$types';

export const prerender = true;

// One OG card per article and language: English at /og/, Italian at /it/og/.
export const entries: EntryGenerator = () =>
	[...getAllPosts(), ...getAllWork()].flatMap((b) => [
		{ slug: b.slug },
		{ lang: 'it' as const, slug: b.slug }
	]);

export const GET: RequestHandler = async ({ params }) => {
	const text = cardText(params.slug, params.lang === 'it' ? 'it' : 'en');
	if (!text) throw error(404, 'Not found');

	const png = await renderOg(text);
	return new Response(png as BodyInit, {
		headers: {
			'Content-Type': 'image/png',
			'Cache-Control': 'public, max-age=3600'
		}
	});
};
