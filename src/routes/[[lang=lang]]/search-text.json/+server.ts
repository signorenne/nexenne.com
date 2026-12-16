import { json } from '@sveltejs/kit';
import { articleTexts } from '#lib/content/search.server.ts';
import { langFromParam } from '#lib/paths.ts';
import type { EntryGenerator, RequestHandler } from './$types';

export const prerender = true;

export const entries: EntryGenerator = () => [{}, { lang: 'it' }];

export const GET: RequestHandler = ({ params }) => json(articleTexts(langFromParam(params.lang)));
