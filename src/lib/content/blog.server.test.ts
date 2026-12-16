import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect } from 'vitest';
import {
	getAllPosts,
	getAllPostMeta,
	getPost,
	getTagPages,
	pickPost,
	seriesOf,
	seriesProblems
} from '#lib/content/blog.server.ts';
import { imageSize } from '#lib/content/image-size.server.ts';
import type { ContentLang, Post, PostBundle } from '#lib/content/types.ts';
import { tagPageDescription } from '#lib/content/tags.ts';
import { DICT } from '#lib/i18n/dict.ts';

// These run against the real /content/blog files via import.meta.glob.

describe('getAllPosts (real content)', () => {
	const posts = getAllPosts();

	it('loads at least one post bundle', () => {
		expect(posts.length).toBeGreaterThan(0);
	});

	it('gives every bundle a source entry with html and a slug', () => {
		for (const b of posts) {
			expect(b.slug).toBeTruthy();
			expect(b.source).toBeTruthy();
			expect(typeof b.source.html).toBe('string');
			expect(b.source.html.length).toBeGreaterThan(0);
		}
	});

	it('gives every translation a non-empty body', () => {
		for (const b of posts) {
			for (const [lang, post] of Object.entries(b.byLang)) {
				expect(post.html.trim(), `${b.slug} (${lang}) has an empty body`).not.toBe('');
			}
		}
	});

	it('has no duplicate slugs', () => {
		const slugs = posts.map((b) => b.slug);
		expect(new Set(slugs).size).toBe(slugs.length);
	});

	it('sorts bundles by source date, newest first', () => {
		const dates = posts.map((b) => b.source.date);
		const sorted = [...dates].sort((a, b) => b.localeCompare(a));
		expect(dates).toEqual(sorted);
	});

	it('provides at least one fully bilingual post (en + it)', () => {
		const bilingual = posts.filter((b) => b.byLang.en && b.byLang.it);
		expect(bilingual.length).toBeGreaterThan(0);
	});
});

describe('pickPost', () => {
	const bilingual = getAllPosts().find((b) => b.byLang.en && b.byLang.it)!;

	it('returns the requested language when available', () => {
		expect(pickPost(bilingual, 'it')).toBe(bilingual.byLang.it);
		expect(pickPost(bilingual, 'en')).toBe(bilingual.byLang.en);
	});

	it('falls back to the source when the language is missing', () => {
		const single: typeof bilingual = {
			slug: bilingual.slug,
			source: bilingual.source,
			byLang: { [bilingual.source.lang]: bilingual.source }
		};
		const other = bilingual.source.lang === 'en' ? 'it' : 'en';
		expect(pickPost(single, other)).toBe(single.source);
	});
});

describe('getPost / getAllPostMeta', () => {
	it('finds a bundle by slug', () => {
		const slug = getAllPosts()[0].slug;
		expect(getPost(slug)?.slug).toBe(slug);
		expect(getPost('does-not-exist')).toBeUndefined();
	});

	it('strips html/toc from the meta projection', () => {
		const meta = getAllPostMeta()[0];
		expect('html' in meta.source).toBe(false);
		expect('toc' in meta.source).toBe(false);
		expect(meta.source.title).toBeTruthy();
	});

	// Sizes as ImageMagick's identify prints them for the two files.
	it.each([
		['signals_and_slots', '/blog/covers/signals_and_slots.webp', 2000, 1335],
		['can_protocol', '/blog/covers/can_protocol.webp', 1600, 900]
	])('gives %s the pixel size of its cover in both languages', (slug, image, width, height) => {
		const bundle = getPost(slug);
		const meta = getAllPostMeta().find((b) => b.slug === slug);
		for (const post of [bundle?.byLang.en, bundle?.byLang.it, meta?.byLang.en, meta?.byLang.it]) {
			expect(post?.image).toBe(image);
			expect([post?.imageWidth, post?.imageHeight]).toEqual([width, height]);
		}
	});

	it('gives every post with a cover 560 and 1120 px wide thumbnails of the same shape', () => {
		let checked = 0;
		for (const meta of getAllPostMeta()) {
			for (const post of [meta.byLang.en, meta.byLang.it]) {
				const name = /^\/blog\/covers\/(.+)\.webp$/.exec(post?.image ?? '')?.[1];
				if (!name || !post?.imageWidth || !post.imageHeight) continue;
				checked++;
				const widths = [560, 1120].map((w) => Math.min(w, post.imageWidth ?? 0));
				expect(post.thumbs, meta.slug).toEqual([
					{ src: `/blog/thumbs/${name}.webp`, width: widths[0] },
					{ src: `/blog/thumbs/${name}@2x.webp`, width: widths[1] }
				]);
				for (const { src, width } of post.thumbs) {
					const size = imageSize(src);
					expect(size?.width, src).toBe(width);
					const height = (width * post.imageHeight) / post.imageWidth;
					expect(Math.abs((size?.height ?? 0) - height), src).toBeLessThanOrEqual(1);
				}
			}
		}
		expect(checked).toBeGreaterThan(0);
	});

	it('has thumbnails written from the covers as they are now', () => {
		const record = JSON.parse(readFileSync('scripts/thumbnails.json', 'utf8')) as Record<
			string,
			string
		>;
		const files = ['covers', 'thumbs'].flatMap((dir) =>
			readdirSync(`static/blog/${dir}`)
				.filter((f) => f.endsWith('.webp'))
				.map((f) => `${dir}/${f}`)
		);
		expect(files.filter((f) => f.startsWith('thumbs/')).length).toBeGreaterThan(0);
		expect(Object.keys(record).sort(), 'run yarn thumbs').toEqual([...files].sort());
		for (const file of files) {
			const hash = createHash('sha256')
				.update(readFileSync(`static/blog/${file}`))
				.digest('hex');
			expect(record[file], `${file} differs from the last yarn thumbs`).toBe(hash);
		}
	});

	it('sizes the can_protocol thumbnails at 560 by 315 and 1120 by 630', () => {
		const post = getPost('can_protocol')?.byLang.en;
		expect(post?.thumbs.map((t) => imageSize(t.src))).toEqual([
			{ width: 560, height: 315 },
			{ width: 1120, height: 630 }
		]);
	});

	it('keeps the 2x thumbnail of a 626 px cover at 626 px', () => {
		const post = getPost('nftables_wg_quick_killswitch')?.byLang.it;
		expect(post?.thumbs.map((t) => t.width)).toEqual([560, 626]);
	});

	it('wires the USB routing article to its cover and PlantUML diagrams', () => {
		const bundle = getPost('usb_vbus_enumerazione_routing');
		const englishArticle = bundle?.byLang.en;
		const italianArticle = bundle?.byLang.it;

		expect(englishArticle?.date).toBe('2026-07-27');
		expect(italianArticle?.date).toBe('2026-07-27');
		expect(englishArticle?.image).toBe('/blog/covers/usb_vbus_enumerazione_routing.webp');
		expect(italianArticle?.image).toBe('/blog/covers/usb_vbus_enumerazione_routing.webp');
		expect(
			existsSync(resolve(process.cwd(), 'static/blog/covers/usb_vbus_enumerazione_routing.webp'))
		).toBe(true);
		expect(englishArticle?.html).toContain(
			'/blog/images/usb_vbus_enumerazione_routing/probe-then-commit-en.svg'
		);
		expect(italianArticle?.html).toContain(
			'/blog/images/usb_vbus_enumerazione_routing/probe-then-commit.svg'
		);
		expect(englishArticle?.html).toContain(
			'https://commons.wikimedia.org/wiki/File:USB_Type-C_plug_20170626.jpg'
		);
		expect(italianArticle?.html).toContain(
			'https://commons.wikimedia.org/wiki/File:USB_Type-C_plug_20170626.jpg'
		);
		expect(englishArticle?.html).toContain('https://creativecommons.org/licenses/by-sa/4.0/');
		expect(italianArticle?.html).toContain('https://creativecommons.org/licenses/by-sa/4.0/');
		expect(
			englishArticle?.toc.some((item) => item.text === 'The mechanism: probe, then commit')
		).toBe(true);
		expect(
			italianArticle?.toc.some((item) => item.text === 'Il meccanismo: probe, poi commit')
		).toBe(true);
		expect(englishArticle?.toc.some((item) => item.text === 'Notes')).toBe(true);
		expect(italianArticle?.toc.some((item) => item.text === 'Note')).toBe(true);
		const englishHtml = englishArticle?.html ?? '';
		const italianHtml = italianArticle?.html ?? '';
		expect(englishHtml.indexOf('id="notes"')).toBeGreaterThan(
			englishHtml.indexOf('id="image-credits"')
		);
		expect(englishHtml.indexOf('data-footnotes')).toBeGreaterThan(
			englishHtml.indexOf('id="notes"')
		);
		expect(italianHtml.indexOf('id="note"')).toBeGreaterThan(
			italianHtml.indexOf('id="crediti-immagine"')
		);
		expect(italianHtml.indexOf('data-footnotes')).toBeGreaterThan(
			italianHtml.indexOf('id="note"')
		);
		expect(englishArticle?.toc.every((item) => !item.text.includes('{#'))).toBe(true);
		expect(italianArticle?.toc.every((item) => !item.text.includes('{#'))).toBe(true);
		expect(pickPost(bundle!, 'en')).toBe(englishArticle);
		expect(pickPost(bundle!, 'it')).toBe(italianArticle);
		expect(englishArticle?.translatedFrom).toBe('it');
		expect(englishArticle?.autoTranslated).toBe(false);
	});
});

describe('series', () => {
	const OPENGL = [
		'opengl_computer_graphics',
		'opengl_pixels_colors_digital_images',
		'opengl_points_lines_triangles_meshes',
		'opengl_what_is_opengl_really'
	];

	it('lists the OpenGL parts oldest first with the index of the current one', () => {
		const series = seriesOf('opengl_pixels_colors_digital_images', 'en');
		expect(series?.name).toBe('OpenGL from scratch');
		expect(series?.parts.map((p) => p.slug)).toEqual(OPENGL);
		expect(series?.parts[0].title).toBe('What is computer graphics?');
		expect(series?.index).toBe(1);
	});

	it('names the OpenGL series and its parts in Italian', () => {
		const series = seriesOf('opengl_what_is_opengl_really', 'it');
		expect(series?.name).toBe('OpenGL da zero');
		expect(series?.parts.map((p) => p.slug)).toEqual(OPENGL);
		expect(series?.parts[0].title).toBe("Che cos'è la computer graphics?");
		expect(series?.index).toBe(3);
	});

	it('puts concepts before ranges in C++20 in practice', () => {
		const series = seriesOf('cpp20_concepts', 'en');
		expect(series?.name).toBe('C++20 in practice');
		expect(series?.parts.map((p) => p.slug)).toEqual(['cpp20_concepts', 'cpp20_ranges_and_views']);
		expect(series?.index).toBe(0);
		expect(seriesOf('cpp20_ranges_and_views', 'it')?.name).toBe('C++20 in pratica');
	});

	it('gives no series to a post outside one', () => {
		expect(seriesOf('can_protocol', 'en')).toBeNull();
		expect(seriesOf('can_protocol', 'it')).toBeNull();
	});

	it('finds nothing wrong with the series in the content', () => {
		expect(seriesProblems(getAllPosts())).toEqual([]);
	});

	function bundle(slug: string, date: string, series: Partial<Record<ContentLang, string>>): PostBundle {
		const base = getAllPosts()[0].source;
		const post = (lang: ContentLang): Post => ({ ...base, slug, date, lang, series: series[lang] ?? '' });
		return { slug, source: post('en'), byLang: { en: post('en'), it: post('it') } };
	}

	it('flags a series with a single part', () => {
		const posts = [bundle('a', '2026-01-01', { en: 'Solo', it: 'Da solo' })];
		expect(seriesProblems(posts)).toEqual([
			{ lang: 'en', name: 'Solo', problem: 'single part' },
			{ lang: 'it', name: 'Da solo', problem: 'single part' }
		]);
	});

	it('flags a series with as many parts in each language but other ones', () => {
		const posts = [
			bundle('a', '2026-01-01', { en: 'Pair', it: 'Coppia' }),
			bundle('b', '2026-01-08', { en: 'Pair' }),
			bundle('c', '2026-01-15', { it: 'Coppia' })
		];
		expect(seriesProblems(posts)).toEqual([
			{ lang: 'en', name: 'Pair', problem: 'parts differ between languages' },
			{ lang: 'it', name: 'Coppia', problem: 'parts differ between languages' }
		]);
	});

	it('flags a series whose parts differ between the languages', () => {
		const posts = [
			bundle('a', '2026-01-01', { en: 'Pair', it: 'Coppia' }),
			bundle('b', '2026-01-08', { en: 'Pair', it: 'Coppia' }),
			bundle('c', '2026-01-15', { en: 'Pair' })
		];
		expect(seriesProblems(posts)).toEqual([
			{ lang: 'en', name: 'Pair', problem: 'parts differ between languages' },
			{ lang: 'it', name: 'Coppia', problem: 'parts differ between languages' }
		]);
	});
});

describe('tags across languages', () => {
	it('gives every translated post the same tags in both languages', () => {
		for (const bundle of getAllPosts()) {
			const { en, it: italian } = bundle.byLang;
			if (!en || !italian) continue;
			expect([...italian.tags].sort(), bundle.slug).toEqual([...en.tags].sort());
		}
	});

	it('gives both languages the same tag pages with distinct URL-safe slugs', () => {
		const en = getTagPages('en');
		expect(en.length).toBeGreaterThan(0);
		expect(getTagPages('it').map((t) => t.slug)).toEqual(en.map((t) => t.slug));
		expect(new Set(en.map((t) => t.slug)).size).toBe(en.length);
		for (const page of en) expect(page.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
	});

	it('gives every tag page a description of 50 to 160 characters in both languages', () => {
		for (const lang of ['en', 'it'] as const) {
			for (const page of getTagPages(lang)) {
				const text = tagPageDescription(
					(key) => DICT[lang][key] ?? key,
					page.tag,
					page.posts.map((p) => p.title)
				);
				expect(text.length, `${lang} ${page.slug}: ${text}`).toBeGreaterThanOrEqual(50);
				expect(text.length, `${lang} ${page.slug}: ${text}`).toBeLessThanOrEqual(160);
			}
		}
	});

	it('keeps every post description within 160 characters in both languages', () => {
		const long = getAllPostMeta()
			.flatMap((meta) => [meta.byLang.en, meta.byLang.it])
			.filter((post) => (post?.desc.length ?? 0) > 160)
			.map((post) => `${post?.lang} ${post?.slug}: ${post?.desc.length}`);
		expect(long).toEqual([]);
	});

	it('lists the C++ posts newest first on the cpp page', () => {
		const cpp = getTagPages('it').find((t) => t.slug === 'cpp');
		expect(cpp?.tag).toBe('C++');
		expect(cpp?.posts.map((p) => p.slug)).toEqual([
			'scope_guard_cpp',
			'non_null_cpp',
			'overloaded_cpp',
			'unique_resource_cpp',
			'strong_type_cpp',
			'cpp20_ranges_and_views',
			'cpp20_concepts',
			'header_guards_vs_pragma_once',
			'signals_and_slots',
			'cpp_project_structure'
		]);
		expect(cpp?.posts.every((p) => p.lang === 'it')).toBe(true);
		expect(cpp?.posts.some((p) => 'html' in p)).toBe(false);
	});
});
