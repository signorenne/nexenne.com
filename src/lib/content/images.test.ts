import { existsSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { getAllPosts } from '#lib/content/blog.server.ts';
import { parseMarkdown, parseOrg } from '#lib/content/parser.server.ts';
import { getResumes } from '#lib/content/resume.server.ts';
import { getAllWork } from '#lib/content/work.server.ts';

// The rule these tests guard is in docs/content-pipeline.org, "Images".
const MAX_BYTES = 400_000;
const IMAGE_FILE = /\.(png|jpe?g|gif|webp|avif|svg|bmp|tiff?)$/i;

const withoutQuery = (address: string) => address.split(/[?#]/)[0];

/** The file an address in rendered HTML names: the query dropped, the percent-encoding read back. */
const fileOfHtmlAddress = (address: string) => decodeURI(withoutQuery(address));

// The images an article's HTML shows, then the image files it links.
function imagesInHtml(html: string): string[] {
	const shown = [...html.matchAll(/<img\b[^>]*?\ssrc="([^"]*)"/g)].map(([, src]) => src);
	const linked = [...html.matchAll(/<a\b[^>]*?\shref="([^"]*)"/g)]
		.map(([, href]) => href)
		.filter((href) => IMAGE_FILE.test(withoutQuery(href)));
	return [...shown, ...linked];
}

// Every local image the pages emit, in both languages: covers and the photo
// from the frontmatter, and the images of the rendered articles.
function localImages(): string[] {
	const found: string[] = [];
	for (const bundle of getAllPosts()) {
		for (const post of Object.values(bundle.byLang)) {
			found.push(post.image, ...imagesInHtml(post.html).map(fileOfHtmlAddress));
		}
	}
	for (const bundle of getAllWork()) {
		for (const work of Object.values(bundle.byLang)) {
			found.push(work.cover, ...imagesInHtml(work.html).map(fileOfHtmlAddress));
		}
	}
	for (const resume of Object.values(getResumes())) found.push(resume.photo);
	const local = found.filter((address) => address.startsWith('/') && !address.startsWith('//'));
	return [...new Set(local.map(withoutQuery))].sort();
}

describe('the images of an article', () => {
	it('are the ones it shows and the image files it links, in Markdown', () => {
		const { html } = parseMarkdown(
			'![shown](/a/shown.webp) [full size](/a/linked.png) [a page](/blog/other/) ![far](https://example.com/far.jpg)\n'
		);
		expect(imagesInHtml(html)).toEqual([
			'/a/shown.webp',
			'https://example.com/far.jpg',
			'/a/linked.png'
		]);
	});

	it('are the ones it shows and the image files it links, in Org', () => {
		const { html } = parseOrg(
			'#+TITLE: t\n\n[[/a/shown.svg]]\n\n[[/a/linked.png][full size]] and [[/blog/other/][a page]]\n'
		);
		expect(imagesInHtml(html)).toEqual(['/a/shown.svg', '/a/linked.png']);
	});

	it('name their files with the percent-encoding the parser writes read back', () => {
		const { html } = parseMarkdown('![a](</a b/città.webp>)\n');
		expect(imagesInHtml(html).map(fileOfHtmlAddress)).toEqual(['/a b/città.webp']);
	});
});

describe('local content images', () => {
	const images = localImages();
	const file = (path: string) => resolve(process.cwd(), 'static', `.${path}`);
	const isFile = (path: string) => existsSync(file(path)) && statSync(file(path)).isFile();

	it('include the covers, the photo and the images inside articles', () => {
		expect(images).toEqual(
			expect.arrayContaining([
				'/blog/covers/signals_and_slots.webp',
				'/blog/covers/can_protocol.webp',
				'/blog/images/can_protocol/can-arbitration.svg',
				'/work/codex-micro/product.webp',
				'/work/trackomatic/home_screen.webp',
				'/profile.webp'
			])
		);
	});

	it('are files under static/', () => {
		expect(images.filter((path) => !isFile(path))).toEqual([]);
	});

	it('are WebP or SVG', () => {
		expect(images.filter((path) => !/\.(webp|svg)$/i.test(path))).toEqual([]);
	});

	it(`weigh at most ${MAX_BYTES} bytes`, () => {
		const heavy = images
			.filter((path) => isFile(path) && statSync(file(path)).size > MAX_BYTES)
			.map((path) => `${path}: ${statSync(file(path)).size} bytes`);
		expect(heavy).toEqual([]);
	});
});
