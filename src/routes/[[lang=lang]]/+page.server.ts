import { getAllPostMeta } from '#lib/content/blog.server.ts';
import { getAllWorkMeta, getSpotlightWorkMeta } from '#lib/content/work.server.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({
	posts: getAllPostMeta().slice(0, 3),
	works: getSpotlightWorkMeta(),
	worksTotal: getAllWorkMeta().length,
	postsTotal: getAllPostMeta().length
});
