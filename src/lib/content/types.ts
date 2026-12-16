/**
 * Shared content types for the blog and work loaders.
 *
 * The key idea is the "bundle". One article can exist in several languages, so
 * the loaders group those translations by slug into a bundle:
 *
 * - byLang holds the available translations, keyed by language.
 * - source is the original (non-translated) version, used as a fallback when the
 *   requested language is missing.
 *
 * The "Meta" variants drop the heavy html and toc fields. They are used for
 * lists and for the layout, so the full body is only sent for a single page.
 */

export type ContentLang = 'it' | 'en';

/**
 * A blog post without its rendered body, used for lists and metadata.
 */
export interface PostMeta {
	slug: string;
	title: string;
	date: string;
	lastmod: string;
	desc: string;
	tags: string[];
	categories: string[];
	image: string;
	/** Pixel size of the cover image, or null when it has none or cannot be read. */
	imageWidth: number | null;
	imageHeight: number | null;
	/** Smaller copies of the cover for the blog list, narrowest first, or [] when there are none. */
	thumbs: Thumb[];
	/** Display name of the series the post is a part of, or '' when none. */
	series: string;
	read: string;
	lang: ContentLang;
	translatedFrom: ContentLang | null;
	autoTranslated: boolean;
}

/** A copy of a cover at a smaller size: its path under static/ and its width in pixels. */
export interface Thumb {
	src: string;
	width: number;
}

/** A post's series in one language: its parts oldest first. */
export interface Series {
	name: string;
	parts: { slug: string; title: string }[];
	/** 0-based position of the current post among the parts. */
	index: number;
}

/** A series that breaks the content rules, as seriesProblems reports it. */
export interface SeriesProblem {
	lang: ContentLang;
	name: string;
	problem: 'single part' | 'parts differ between languages';
}

/** A tag's page in one language: the tag, its URL segment and its posts, newest first. */
export interface TagPage {
	tag: string;
	slug: string;
	posts: PostMeta[];
}

export interface TocItem {
	level: 1 | 2 | 3;
	id: string;
	text: string;
}

/**
 * A blog post with its rendered HTML body and table of contents.
 */
export interface Post extends PostMeta {
	html: string;
	toc: TocItem[];
}

/**
 * All translations of one post, grouped by slug. See the file header for how
 * byLang and source work together.
 */
export interface PostBundle {
	slug: string;
	source: Post;
	byLang: Partial<Record<ContentLang, Post>>;
}

export interface PostMetaBundle {
	slug: string;
	source: PostMeta;
	byLang: Partial<Record<ContentLang, PostMeta>>;
}

export interface WorkMeta {
	slug: string;
	title: string;
	client: string;
	role: string;
	year: string;
	summary: string;
	tags: string[];
	color: string;
	accent: string;
	/** Cover image path under static/, or '' when the project has none. */
	cover: string;
	/** Pixel size of the cover, or null when it has none or cannot be read. */
	coverWidth: number | null;
	coverHeight: number | null;
	/**
	 * How the cover fills its frame. Landscape photography crops well, so it
	 * defaults to 'cover'. A portrait screenshot or a diagram must be contained,
	 * or the frame shows a useless slice of it.
	 */
	coverFit: 'cover' | 'contain';
	/** Curated for the home page, instead of taking whatever is most recent. */
	spotlight: boolean;
	/**
	 * Drawn as a large card in both grids. A property of the project, not of
	 * where it happens to land: the order shifts as work is published, and tying
	 * size to a grid position silently hands the big slot to another project.
	 */
	feature: boolean;
	/** Position among work of the same year, lower first. Null when unset. */
	order: number | null;
	lang: ContentLang;
	translatedFrom: ContentLang | null;
	autoTranslated: boolean;
}

export interface Work extends WorkMeta {
	html: string;
	metrics: { k: string; v: string }[];
	toc: TocItem[];
}

export interface WorkBundle {
	slug: string;
	source: Work;
	byLang: Partial<Record<ContentLang, Work>>;
}

export interface WorkMetaBundle {
	slug: string;
	source: WorkMeta;
	byLang: Partial<Record<ContentLang, WorkMeta>>;
}
