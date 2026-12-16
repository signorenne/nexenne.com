/**
 * Blog content loader (server only).
 *
 * Eagerly imports every Markdown and Org file under content/blog, parses and
 * validates the frontmatter with zod, and groups the translations of an article
 * by slug into bilingual bundles. Drafts are skipped outside development. The
 * result is cached for the lifetime of the server process.
 */
import { z } from 'zod';
import { imageSize } from './image-size.server';
import { countTags, tagSlug } from './tags';
import { langFromPath, parseByPath, slugFromPath, SUPPORTED_LANGS } from './parser.server';
import type {
	ContentLang,
	Post,
	PostBundle,
	PostMeta,
	PostMetaBundle,
	Series,
	SeriesProblem,
	TagPage,
	Thumb
} from './types';

const blogFiles = import.meta.glob('/content/blog/*.{md,org}', {
	query: '?raw',
	import: 'default',
	eager: true
}) as Record<string, string>;

function dateToIsoString(value: unknown): string {
	if (value instanceof Date) return value.toISOString().slice(0, 10);
	return String(value ?? '');
}

const LangSchema = z
	.enum(SUPPORTED_LANGS as unknown as [ContentLang, ...ContentLang[]])
	.optional();

const FrontmatterSchema = z.object({
	title: z.string(),
	date: z.preprocess(dateToIsoString, z.string()),
	lastmod: z.preprocess(dateToIsoString, z.string().optional().default('')),
	desc: z.string().optional().default(''),
	tags: z.array(z.string()).default([]),
	categories: z.array(z.string()).default([]),
	image: z.string().optional().default(''),
	series: z.string().optional().default(''),
	read: z.string().optional().default(''),
	draft: z.coerce.boolean().optional().default(false),
	lang: LangSchema,
	translated_from: LangSchema,
	auto_translated: z.coerce.boolean().optional().default(false)
});

let cached: PostBundle[] | null = null;

/**
 * The list thumbnails of a cover, written by yarn thumbs.
 *
 * @param image The cover path from the frontmatter, such as /blog/covers/x.webp.
 * @return /blog/thumbs/x.webp (560 px wide at most) and /blog/thumbs/x@2x.webp
 *         (1120 px at most) with their widths, or [] unless both files exist.
 */
function thumbsFor(image: string): Thumb[] {
	const name = /^\/blog\/covers\/([^/]+)\.webp$/.exec(image)?.[1];
	if (!name) return [];
	const thumbs = [`/blog/thumbs/${name}.webp`, `/blog/thumbs/${name}@2x.webp`].map((src) => ({
		src,
		width: imageSize(src)?.width ?? 0
	}));
	return thumbs.every((t) => t.width) ? thumbs : [];
}

function resolveLang(path: string, declared: ContentLang | undefined): ContentLang {
	return langFromPath(path) ?? declared ?? 'it';
}

function loadAll(): PostBundle[] {
	if (cached) return cached;
	const bySlug = new Map<string, PostBundle>();

	for (const [path, raw] of Object.entries(blogFiles)) {
		const { data, html, toc } = parseByPath(path, raw);
		const slug = String((data as Record<string, unknown>).slug ?? slugFromPath(path));
		const parsed = FrontmatterSchema.safeParse(data);
		if (!parsed.success) {
			console.error(`[blog] Invalid frontmatter in ${path}:`, parsed.error.message);
			throw parsed.error;
		}
		if (parsed.data.draft && !import.meta.env.DEV) continue;

		const lang = resolveLang(path, parsed.data.lang);
		const translatedFrom = parsed.data.translated_from ?? null;
		const autoTranslated = parsed.data.auto_translated && translatedFrom !== null;
		const cover = imageSize(parsed.data.image);

		const entry: Post = {
			slug,
			title: parsed.data.title,
			date: parsed.data.date,
			lastmod: parsed.data.lastmod,
			desc: parsed.data.desc,
			tags: parsed.data.tags,
			categories: parsed.data.categories,
			image: parsed.data.image,
			imageWidth: cover?.width ?? null,
			imageHeight: cover?.height ?? null,
			thumbs: thumbsFor(parsed.data.image),
			series: parsed.data.series,
			read: parsed.data.read,
			lang,
			translatedFrom,
			autoTranslated,
			html,
			toc
		};

		let bundle = bySlug.get(slug);
		if (!bundle) {
			bundle = { slug, source: entry, byLang: {} };
			bySlug.set(slug, bundle);
		}
		bundle.byLang[lang] = entry;

		
		if (!entry.translatedFrom && bundle.source.translatedFrom) bundle.source = entry;
	}

	const bundles = Array.from(bySlug.values());
	bundles.sort((a, b) => b.source.date.localeCompare(a.source.date));
	cached = bundles;
	return bundles;
}

export function getAllPosts(): PostBundle[] {
	return loadAll();
}

export function getAllPostMeta(): PostMetaBundle[] {
	return loadAll().map((bundle) => ({
		slug: bundle.slug,
		source: stripHtml(bundle.source),
		byLang: Object.fromEntries(
			Object.entries(bundle.byLang).map(([l, post]) => [l, stripHtml(post)])
		) as Partial<Record<ContentLang, PostMeta>>
	}));
}

export function getPost(slug: string): PostBundle | undefined {
	return loadAll().find((b) => b.slug === slug);
}

export function pickPost(bundle: PostBundle, lang: ContentLang): Post {
	return bundle.byLang[lang] ?? bundle.source;
}

function seriesGroups(bundles: PostBundle[], lang: ContentLang): Map<string, Post[]> {
	const groups = new Map<string, Post[]>();
	for (const bundle of bundles) {
		const post = pickPost(bundle, lang);
		if (post.series) groups.set(post.series, [...(groups.get(post.series) ?? []), post]);
	}
	for (const parts of groups.values()) {
		parts.sort((a, b) => a.date.localeCompare(b.date) || a.slug.localeCompare(b.slug));
	}
	return groups;
}

/**
 * The series a post belongs to, in one language.
 *
 * @param bundles The posts to look in.
 * @param slug    The post's slug.
 * @param lang    The language of the names and titles.
 * @return The series' name, its parts oldest first and the 0-based index of the
 *         post among them, or null when the post has no series.
 */
export function buildSeries(bundles: PostBundle[], slug: string, lang: ContentLang): Series | null {
	const bundle = bundles.find((b) => b.slug === slug);
	const name = bundle ? pickPost(bundle, lang).series : '';
	if (!name) return null;
	const parts = seriesGroups(bundles, lang).get(name) ?? [];
	return {
		name,
		parts: parts.map((p) => ({ slug: p.slug, title: p.title })),
		index: parts.findIndex((p) => p.slug === slug)
	};
}

/**
 * The series of a post of the site's content.
 *
 * @param slug The post's slug.
 * @param lang The language of the names and titles.
 * @return As buildSeries.
 */
export function seriesOf(slug: string, lang: ContentLang): Series | null {
	return buildSeries(loadAll(), slug, lang);
}

/**
 * The series that break the content rules: fewer than two parts in a
 * language, or other parts than the same series in the other language.
 *
 * @param bundles The posts to check.
 * @return One entry per series and problem, English first.
 */
export function seriesProblems(bundles: PostBundle[]): SeriesProblem[] {
	const problems: SeriesProblem[] = [];
	for (const [lang, other] of [
		['en', 'it'],
		['it', 'en']
	] as const) {
		for (const [name, parts] of seriesGroups(bundles, lang)) {
			if (parts.length < 2) problems.push({ lang, name, problem: 'single part' });
			const twin = buildSeries(bundles, parts[0].slug, other);
			const slugs = (list: { slug: string }[]) => list.map((p) => p.slug).join(' ');
			if (!twin || slugs(twin.parts) !== slugs(parts)) {
				problems.push({ lang, name, problem: 'parts differ between languages' });
			}
		}
	}
	return problems;
}

/**
 * The tag pages of one language: every tag of the posts, most used first, with
 * its slug and its posts newest first.
 *
 * @param lang The language of the posts.
 * @return One entry per tag.
 */
export function getTagPages(lang: ContentLang): TagPage[] {
	const posts = loadAll().map((bundle) => stripHtml(pickPost(bundle, lang)));
	return countTags(posts).map(([tag]) => ({
		tag,
		slug: tagSlug(tag),
		posts: posts.filter((p) => p.tags.includes(tag))
	}));
}

function stripHtml(post: Post): PostMeta {
	const { html: _html, toc: _toc, ...meta } = post;
	return meta;
}
