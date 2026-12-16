import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it, expect, vi } from 'vitest';
import {
	slugFromPath,
	langFromPath,
	parseByPath,
	parseMarkdown,
	parseOrg,
	SUPPORTED_LANGS
} from '#lib/content/parser.server.ts';

describe('slugFromPath', () => {
	it('strips directory, language suffix and extension', () => {
		expect(slugFromPath('/content/blog/foo.en.md')).toBe('foo');
		expect(slugFromPath('/content/blog/foo.md')).toBe('foo');
		expect(slugFromPath('/content/work/bar.en.org')).toBe('bar');
		expect(slugFromPath('baz.it.md')).toBe('baz');
	});
	it('keeps the slug when there is no language suffix', () => {
		expect(slugFromPath('/content/blog/cpp20_concepts.md')).toBe('cpp20_concepts');
	});
});

describe('langFromPath', () => {
	it('detects the language suffix', () => {
		expect(langFromPath('/content/blog/foo.en.md')).toBe('en');
		expect(langFromPath('/content/blog/foo.it.md')).toBe('it');
		expect(langFromPath('bar.en.org')).toBe('en');
	});
	it('returns null when no language suffix is present', () => {
		expect(langFromPath('/content/blog/foo.md')).toBeNull();
		expect(langFromPath('/content/blog/foo.org')).toBeNull();
	});
	it('only knows the supported languages', () => {
		expect(SUPPORTED_LANGS).toEqual(['it', 'en']);
		expect(langFromPath('foo.de.md')).toBeNull();
	});
});

describe('parseMarkdown', () => {
	const raw = `---
title: Hello World
date: 2026-01-01
tags: [cpp, linux]
---

# First Heading

Some prose with a [link](/blog/other/) and an ![img](/cover.png).

## Second Heading

\`\`\`c
int main() { return 0; }
\`\`\`
`;

	const out = parseMarkdown(raw);

	it('parses frontmatter into data', () => {
		expect(out.data.title).toBe('Hello World');
		expect(out.data.tags).toEqual(['cpp', 'linux']);
	});

	it('builds a table of contents from headings', () => {
		expect(out.toc.map((t) => t.text)).toEqual(['First Heading', 'Second Heading']);
		expect(out.toc[0].level).toBe(1);
		expect(out.toc[1].level).toBe(2);
		// ids are slugified and stable
		expect(out.toc[0].id).toBe('first-heading');
	});

	it('gives headings matching id attributes', () => {
		expect(out.html).toContain('id="first-heading"');
		expect(out.html).toContain('id="second-heading"');
	});

	it('marks internal links for full reload and leaves them resolvable', () => {
		expect(out.html).toContain('data-sveltekit-reload');
		expect(out.html).toContain('href="/blog/other/"');
	});

	it('highlights fenced code blocks', () => {
		expect(out.html).toContain('<pre');
		expect(out.html).toContain('data-lang="c"');
	});

	it('numbers every line of a multi-line highlighted construct (no torn spans)', () => {
		const code = parseMarkdown(
			'```c\nint main(\n  int argc\n) {\n  return 0;\n}\n```\n'
		);
		// Five source lines -> five numbered .ln spans.
		expect((code.html.match(/data-line=/g) ?? []).length).toBe(5);
		// A .ln must never contain another .ln (that means a span was torn across lines).
		expect(/class="ln"[^>]*>(?:(?!<\/span>)[\s\S])*?class="ln"/.test(code.html)).toBe(false);
	});

	it('normalizes a comma-separated tags string', () => {
		const csv = parseMarkdown('---\ntitle: T\ntags: a, b, c\ncategories: x, y\n---\n\nbody\n');
		expect(csv.data.tags).toEqual(['a', 'b', 'c']);
		expect(csv.data.categories).toEqual(['x', 'y']);
	});
});

describe('parseOrg', () => {
	const raw = `#+TITLE: Org Doc
#+DATE: 2026-02-02
#+TAGS: emacs, lisp
#+CATEGORIES: Notes, Tools

* A Section

Body text.
`;
	const out = parseOrg(raw);

	it('extracts org keyword frontmatter (lower-cased)', () => {
		expect(out.data.title).toBe('Org Doc');
		expect(out.data.tags).toEqual(['emacs', 'lisp']);
		expect(out.data.categories).toEqual(['Notes', 'Tools']);
	});

	it('produces a table of contents', () => {
		expect(out.toc.length).toBeGreaterThanOrEqual(1);
		expect(out.toc[0].text).toBe('A Section');
	});

	it('keeps snake_case literal instead of rendering subscripts', () => {
		const html = parseOrg('#+TITLE: T\n\nThe can_protocol frame.\n').html;
		expect(html).toContain('can_protocol');
		expect(html).not.toContain('<sub>');
	});

	it('still honors explicit brace subscripts', () => {
		const html = parseOrg('#+TITLE: T\n\nValue x_{i} here.\n').html;
		expect(html).toContain('<sub>');
	});
});

describe('Org file links', () => {
	const { html } = parseOrg(
		'#+TITLE: t\n\n[[file:/blog/x/][text]] and [[file:/blog/covers/can_protocol.webp]] and [[file://host/x][far]]\n'
	);

	// Before the steps that act on site paths: the link gets the full reload of an
	// in-site link, the image the size of its file.
	it('link a site path as a site path, which a browser can follow', () => {
		expect(html).toMatch(/<a href="\/blog\/x\/"[^>]*data-sveltekit-reload[^>]*>text<\/a>/);
	});

	it('show a site image from its site path, with the size of its file', () => {
		expect(html).toMatch(
			/<img src="\/blog\/covers\/can_protocol\.webp"[^>]*width="1600"[^>]*height="900"/
		);
	});

	it('leave a file URL with a host as it is', () => {
		expect(html).toContain('href="file://host/x"');
	});
});

describe('parseByPath', () => {
	it('routes .org files to the org parser', () => {
		const out = parseByPath('/content/work/x.org', '#+TITLE: T\n\n* H\n\nbody\n');
		expect(out.data.title).toBe('T');
	});
	it('routes other files to the markdown parser', () => {
		const out = parseByPath('/content/blog/x.md', '---\ntitle: M\n---\n\nbody\n');
		expect(out.data.title).toBe('M');
	});
});

describe('authored Org source', () => {
	function orgFiles(): string[] {
		const root = join(process.cwd(), 'content');
		return readdirSync(root, { recursive: true, encoding: 'utf8' })
			.filter((entry) => entry.endsWith('.org'))
			.map((entry) => join(root, entry));
	}

	// In Org a leading '*' is a heading, not a bullet: a list has to use '-'.
	// Writing bullets with '*' turns every one of them into a section title, which
	// wrecks the article's typography and floods its table of contents. It reached
	// production once, with 363 bullets rendered as headings across one case study.
	it('never writes a list item as a heading', () => {
		const offenders = orgFiles().flatMap((file) =>
			readFileSync(file, 'utf8')
				.split('\n')
				.map((line, index) => ({ line, index }))
				.filter(({ line }) => /^\*+ \S/.test(line) && line.trimEnd().endsWith(';'))
				.map(({ line, index }) => `${file.split('/content/')[1]}:${index + 1} ${line.slice(0, 50)}`)
		);
		expect(offenders).toEqual([]);
	});

	// The route renders the title as the page's only h1, so Org sections start at
	// level two, as Markdown sections do with '##'.
	it('never uses a top-level heading', () => {
		const offenders = orgFiles().flatMap((file) =>
			readFileSync(file, 'utf8')
				.split('\n')
				.map((line, index) => ({ line, index }))
				.filter(({ line }) => /^\*\s+\S/.test(line))
				.map(({ line, index }) => `${file.split('/content/')[1]}:${index + 1} ${line.slice(0, 50)}`)
		);
		expect(offenders).toEqual([]);
	});

	it('never uses a top-level heading in Markdown either', () => {
		const root = join(process.cwd(), 'content');
		const offenders = readdirSync(root, { recursive: true, encoding: 'utf8' })
			.filter((entry) => entry.endsWith('.md'))
			.flatMap((entry) => {
				let fenced = false;
				return readFileSync(join(root, entry), 'utf8')
					.split('\n')
					.map((line, index) => ({ line, index }))
					.filter(({ line }) => {
						if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
						return !fenced && /^#\s+\S/.test(line);
					})
					.map(({ line, index }) => `${entry}:${index + 1} ${line.slice(0, 50)}`);
			});
		expect(offenders).toEqual([]);
	});
});

// Sizes as ImageMagick's identify prints them for the WebP file and as the root
// tag of the SVG file states them.
describe('image sizes', () => {
	const sized = (html: string, width: number, height: number) => {
		expect(html).toMatch(new RegExp(`<img[^>]*\\swidth="${width}"`));
		expect(html).toMatch(new RegExp(`<img[^>]*\\sheight="${height}"`));
	};

	it('gives a local Markdown image its width and height', () => {
		sized(parseMarkdown('![Cover](/blog/covers/overloaded_cpp.webp)\n').html, 1536, 1024);
	});

	it('gives a local Org image its width and height', () => {
		const body = '[[/blog/images/can_protocol/can-arbitration.svg]]\n';
		sized(parseOrg(`#+TITLE: t\n\n${body}`).html, 443, 713);
	});

	it.each([
		['a file that does not exist', '![x](/blog/covers/missing.webp)\n'],
		['an image on another host', '![x](https://example.com/blog/covers/overloaded_cpp.webp)\n']
	])('leaves %s without a size', (_shape, body) => {
		const { html } = parseMarkdown(body);
		expect(html).toContain('<img');
		expect(html).not.toMatch(/\s(width|height)=/);
	});

	// Under a base path the address gains a prefix that is not part of the file's
	// place in static/, so the size has to be read first.
	it('reads the size before the base path is added to the address', async () => {
		vi.resetModules();
		vi.doMock('#lib/base-path.ts', () => ({ BASE_PATH: '/site' }));
		try {
			const parser = await import('#lib/content/parser.server.ts');
			const markdown = parser.parseMarkdown('![Cover](/blog/covers/overloaded_cpp.webp)\n').html;
			expect(markdown).toContain('src="/site/blog/covers/overloaded_cpp.webp"');
			sized(markdown, 1536, 1024);
			const org = parser.parseOrg(
				'#+TITLE: t\n\n[[/blog/images/can_protocol/can-arbitration.svg]]\n'
			).html;
			expect(org).toContain('src="/site/blog/images/can_protocol/can-arbitration.svg"');
			sized(org, 443, 713);
		} finally {
			vi.doUnmock('#lib/base-path.ts');
			vi.resetModules();
		}
	});
});

describe('image alt text', () => {
	it('gives an Org image the caption line that follows it', () => {
		const { html } = parseOrg(
			'#+TITLE: t\n\n[[/blog/images/x/flow.svg]]\n\n/The flow from input to output./\n'
		);
		expect(html).toContain('alt="The flow from input to output."');
	});

	// A caption is the paragraph right after the image and nothing but italics.
	it.each([
		['a plain paragraph', '[[/x.svg]]\n\nPlain paragraph.\n'],
		['italics that are not adjacent', '[[/x.svg]]\n\nPlain paragraph.\n\n/Later italics./\n'],
		['italics followed by more text', '[[/x.svg]]\n\n/Italics/ and more text.\n'],
		['a list item', '- [[/x.svg]]\n'],
		['running text', 'Before [[/x.svg]] after.\n']
	])('gives an Org image an empty alt when it sits beside %s', (_shape, body) => {
		const { html } = parseOrg(`#+TITLE: t\n\n${body}`);
		expect(html).toMatch(/<img[^>]*\salt=""/);
	});

	it('keeps the alt text written on a Markdown image', () => {
		const { html } = parseMarkdown('![Given alt](/x.png)\n\n*A different caption.*\n');
		expect(html).toContain('alt="Given alt"');
		expect(html).not.toContain('alt="A different caption."');
	});
});
