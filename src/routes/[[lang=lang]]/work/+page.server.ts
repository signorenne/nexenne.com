import { getAllWorkMeta } from '#lib/content/work.server.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({
	works: getAllWorkMeta()
});
