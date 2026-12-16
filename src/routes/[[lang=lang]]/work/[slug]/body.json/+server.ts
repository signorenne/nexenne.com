import { error, json } from '@sveltejs/kit';
import { getAllWork, getWork, pickWork } from '#lib/content/work.server.ts';
import { langFromParam } from '#lib/paths.ts';
import type { EntryGenerator, RequestHandler } from './$types';

export const prerender = true;

export const entries: EntryGenerator = () =>
	getAllWork().flatMap((b) => [{ slug: b.slug }, { lang: 'it', slug: b.slug }]);

export const GET: RequestHandler = ({ params }) => {
	const bundle = getWork(params.slug);
	if (!bundle) throw error(404, 'Case study not found');
	return json({ html: pickWork(bundle, langFromParam(params.lang)).html });
};
