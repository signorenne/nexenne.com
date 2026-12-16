import { describe, it, expect, vi } from 'vitest';
import { DICT } from '#lib/i18n/dict.ts';

const longBody = `<p>${'quadrature '.repeat(300)}deepword</p>`;
const postEn = {
	title: 'Strong Types',
	date: '2026-03-04',
	html: '<h2>Intro</h2><p>about <strong>types</strong> &amp; safety</p>'
};
const postIt = { title: 'Tipi Forti', date: '2026-03-04', html: '<p>sui tipi</p>' };
const workEn = { title: 'Cluster', year: '2024', html: longBody };

vi.mock('#lib/content/blog.server.ts', async (importOriginal) => ({
	...(await importOriginal<typeof import('#lib/content/blog.server.ts')>()),
	getAllPosts: () => [{ slug: 'post-one', source: postEn, byLang: { en: postEn, it: postIt } }]
}));

vi.mock('#lib/content/work.server.ts', async (importOriginal) => ({
	...(await importOriginal<typeof import('#lib/content/work.server.ts')>()),
	getAllWork: () => [{ slug: 'work-one', source: workEn, byLang: { en: workEn } }]
}));

const { searchIndex, articleTexts } = await import('./search.server.ts');

describe('searchIndex', () => {
	it('holds one language only', () => {
		for (const lang of ['en', 'it'] as const) {
			const list = searchIndex(lang);
			expect(list.length).toBeGreaterThan(0);
			expect(list.every((e) => e.lang === lang)).toBe(true);
		}
	});

	it('indexes static pages from i18n, with their text', () => {
		for (const lang of ['en', 'it'] as const) {
			const list = searchIndex(lang);
			expect(list.find((e) => e.path === '/about/')?.text.length).toBeGreaterThan(0);
			for (const p of [
				'/',
				'/services/',
				'/contact/',
				'/uses/',
				'/now/',
				'/brand/',
				'/colophon/',
				'/resume/'
			]) {
				expect(list.some((e) => e.path === p)).toBe(true);
			}
			expect(list.some((e) => e.path === '/card/')).toBe(false);
		}
	});

	it('lists posts and work by path with their title, kind and hint, but no text', () => {
		expect(searchIndex('it')).toContainEqual({
			path: '/blog/post-one/',
			lang: 'it',
			title: 'Tipi Forti',
			text: '',
			kind: 'post',
			hint: '2026-03-04'
		});
		expect(searchIndex('en')).toContainEqual({
			path: '/work/work-one/',
			lang: 'en',
			title: 'Cluster',
			text: '',
			kind: 'work',
			hint: '2024'
		});
		expect(searchIndex('it')).toContainEqual(
			expect.objectContaining({ path: '/about/', kind: 'page', hint: '' })
		);
	});

	it('lists an article in a language it lacks as its source', () => {
		expect(searchIndex('it')).toContainEqual({
			path: '/work/work-one/',
			lang: 'it',
			title: 'Cluster',
			text: '',
			kind: 'work',
			hint: '2024'
		});
	});

	it('lists each article once per language', () => {
		for (const lang of ['en', 'it'] as const) {
			const paths = searchIndex(lang)
				.filter((e) => e.kind !== 'page')
				.map((e) => e.path);
			expect(paths, lang).toEqual(['/blog/post-one/', '/work/work-one/']);
		}
	});

	it('indexes the terminal page without leaking its easter eggs', () => {
		for (const lang of ['en', 'it'] as const) {
			const terminal = searchIndex(lang).find((e) => e.path === '/terminal/');
			expect(terminal?.text).toContain(DICT[lang]['terminal.lede']);
			// Hidden commands and runtime chatter must stay out of the public index,
			// so they can only be found by using the terminal.
			expect(terminal?.text).not.toContain('xyzzy');
			expect(terminal?.text).not.toContain(DICT[lang]['terminal.easter.sudo']);
			expect(terminal?.text).not.toContain(DICT[lang]['terminal.fortunes']);
		}
	});

	it('résumé text includes experience/skills content', () => {
		const resumeEn = searchIndex('en').find((e) => e.path === '/resume/');
		expect(resumeEn?.text.toLowerCase()).toContain('problem solving');
	});
});

describe('articleTexts', () => {
	it("holds every article's text in one language, as its source where a translation is missing", () => {
		expect(articleTexts('it').map((a) => a.path)).toEqual(['/blog/post-one/', '/work/work-one/']);
		expect(articleTexts('it')).toContainEqual({ path: '/blog/post-one/', text: 'sui tipi' });
		expect(articleTexts('it').find((a) => a.path === '/work/work-one/')?.text).toContain(
			'deepword'
		);
	});

	it('strips HTML to plain text and decodes entities', () => {
		const en = articleTexts('en').find((a) => a.path === '/blog/post-one/');
		expect(en?.text).toBe('Intro about types & safety');
	});

	it('keeps the whole text, with no length cap', () => {
		const text = articleTexts('en').find((a) => a.path === '/work/work-one/')?.text ?? '';
		expect(text.length).toBe('quadrature '.repeat(300).length + 'deepword'.length);
		expect(text.endsWith('deepword')).toBe(true);
	});
});
