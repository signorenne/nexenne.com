import { getAllPosts } from '#lib/content/blog.server.ts';
import { getResumes } from '#lib/content/resume.server.ts';
import type { EntryGenerator, PageServerLoad } from './$types';

// The ATS variant is noindex and absent from navigation and the sitemap, so
// nothing links to it from a crawled page. List both languages explicitly or
// the prerenderer never reaches them.
export const entries: EntryGenerator = () => [{}, { lang: 'it' }];

export const load: PageServerLoad = () => ({
	resumes: getResumes(),
	postsTotal: getAllPosts().length
});
