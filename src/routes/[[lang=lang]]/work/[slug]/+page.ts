import { articleHtml } from '#lib/content/article-body.ts';
import { langFromParam, lpath } from '#lib/paths.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ data, params, fetch, depends }) => {
	const { body, ...rest } = data;
	const url = lpath(`/work/${params.slug}/body.json`, langFromParam(params.lang));
	return { ...rest, html: await articleHtml(body, url, fetch, depends) };
};
