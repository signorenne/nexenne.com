import { describe, expect, it } from 'vitest';
import { getAllPosts } from '#lib/content/blog.server.ts';
import { load } from './+page.server.ts';
import { load as loadAts } from './ats/+page.server.ts';

describe('resume page loads', () => {
	const published = getAllPosts().length;

	it.each([
		['the resume', load],
		['the ATS variant', loadAts]
	])('give %s the number of published posts', async (_name, pageLoad) => {
		const data = (await pageLoad({} as never)) as { postsTotal?: number };
		expect(data.postsTotal).toBe(published);
	});
});
