import { getAllPosts } from '#lib/content/blog.server.ts';
import { getResumes } from '#lib/content/resume.server.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({
	resumes: getResumes(),
	postsTotal: getAllPosts().length
});
