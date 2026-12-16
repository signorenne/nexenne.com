/**
 * The command palette's search data, one language at a time. searchIndex lists
 * every page with its text (static pages from their i18n keys, the resume from
 * its structured content) and every post and case study with its title and hint
 * but no text; articleTexts holds each article's full text, from its rendered
 * HTML stripped to plain text (the source where a translation is missing, as the
 * page shows it). docs/features-and-integrations.org, "Search", has the reasons.
 */
import { getAllPosts, pickPost } from '#lib/content/blog.server.ts';
import { getAllWork, pickWork } from '#lib/content/work.server.ts';
import { getResumes } from '#lib/content/resume.server.ts';
import type { Lang } from '#lib/i18n.ts';
import { DICT } from '#lib/i18n/dict.ts';
export interface SearchEntry {
	// Unprefixed app path, for example /about/ or /blog/slug/.
	path: string;
	lang: string;
	title: string;
	text: string;
	kind: 'page' | 'post' | 'work';
	// A post's date or a work's year, shown next to it in the palette; '' for a page.
	hint: string;
}

export interface ArticleText {
	path: string;
	text: string;
}

// Static pages are assembled from their i18n keys (keys are prefixed per page).
// `exclude` drops key prefixes that would pollute the index: runtime output the
// visitor never reads as page copy, and answers that are meant to be discovered
// by using the page rather than by searching for them.
const PAGES: { path: string; prefixes: string[]; exclude?: string[]; titleKey: string }[] = [
	{ path: '/', prefixes: ['hero.', 'home.'], titleKey: 'sidemap.home' },
	{ path: '/about/', prefixes: ['about.'], titleKey: 'sidemap.about' },
	{ path: '/services/', prefixes: ['services.'], titleKey: 'sidemap.services' },
	{ path: '/contact/', prefixes: ['contact.'], titleKey: 'sidemap.contact' },
	{ path: '/uses/', prefixes: ['uses.'], titleKey: 'sidemap.uses' },
	{ path: '/now/', prefixes: ['now.'], titleKey: 'sidemap.now' },
	{
		path: '/brand/',
		prefixes: ['brand.'],
		exclude: ['brand.toast.', 'brand.vector', 'brand.safearea'],
		titleKey: 'sidemap.brand'
	},
	{
		path: '/terminal/',
		prefixes: ['terminal.'],
		exclude: [
			'terminal.easter.',
			'terminal.fortunes',
			'terminal.scan.',
			'terminal.snake.',
			'terminal.guess.',
			'terminal.error.',
			'terminal.help.',
			'terminal.status.',
			'terminal.out.'
		],
		titleKey: 'sidemap.terminal'
	},
	{ path: '/colophon/', prefixes: ['colophon.'], titleKey: 'footer.colophon' }
];

/**
 * Strip rendered markup down to plain, searchable text.
 *
 * @param html The rendered HTML (or any markup) to flatten.
 * @param max  Maximum length to keep, or none.
 * @return Collapsed plain text, truncated to max characters when given.
 */
function toText(html: string, max?: number): string {
	return html
		.replace(/<[^>]+>/g, ' ')
		.replace(/&amp;/g, '&')
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
		.replace(/&quot;/g, '"')
		.replace(/&#39;/g, "'")
		.replace(/&apos;/g, "'")
		.replace(/&nbsp;/g, ' ')
		.replace(/\s+/g, ' ')
		.trim()
		.slice(0, max);
}

function pageText(lang: Lang, prefixes: string[], exclude: string[] = []): string {
	const dict = DICT[lang];
	const parts: string[] = [];
	for (const key of Object.keys(dict)) {
		if (!prefixes.some((p) => key.startsWith(p))) continue;
		if (exclude.some((p) => key.startsWith(p))) continue;
		parts.push(dict[key]);
	}
	return toText(parts.join(' '), 2200);
}

function resumeText(lang: Lang): string {
	const r = getResumes()[lang];
	// Skills/education first so these keyword-dense sections survive the cap,
	// then the longer prose of experience and projects.
	const parts: string[] = [r.name, r.role, r.quote, r.motto];
	for (const g of r.skills) parts.push(g.title, ...g.items, ...g.more);
	for (const ed of r.education) parts.push(ed.degree, ed.school);
	for (const e of r.experience) parts.push(e.role, e.company, e.headline, ...e.points, ...e.tags);
	for (const p of r.projects) parts.push(p.name, p.kind, p.headline, ...p.points, ...p.tags);
	return toText(parts.filter(Boolean).join(' '), 6000);
}

const articles = (lang: Lang) => [
	...getAllPosts().map((bundle) => {
		const post = pickPost(bundle, lang);
		return { path: `/blog/${bundle.slug}/`, kind: 'post' as const, hint: post.date, ...post };
	}),
	...getAllWork().map((bundle) => {
		const work = pickWork(bundle, lang);
		return { path: `/work/${bundle.slug}/`, kind: 'work' as const, hint: work.year, ...work };
	})
];

// Tag pages stay out: each one lists articles the index already holds.
export function searchIndex(lang: Lang): SearchEntry[] {
	const entry = (path: string, title: string, text: string): SearchEntry => ({
		path,
		lang,
		title,
		text,
		kind: 'page',
		hint: ''
	});
	return [
		...PAGES.map((page) =>
			entry(
				page.path,
				DICT[lang][page.titleKey] ?? '',
				pageText(lang, page.prefixes, page.exclude)
			)
		),
		entry('/resume/', DICT[lang]['sidemap.resume'] ?? '', resumeText(lang)),
		...articles(lang).map(({ path, title, kind, hint }) => ({
			path,
			lang,
			title,
			text: '',
			kind,
			hint
		}))
	];
}

export function articleTexts(lang: Lang): ArticleText[] {
	return articles(lang).map(({ path, html }) => ({ path, text: toText(html) }));
}
