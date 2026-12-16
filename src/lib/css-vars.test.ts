import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

function sources(dir: string, out: string[] = []): string[] {
	for (const name of readdirSync(dir)) {
		const path = join(dir, name);
		if (statSync(path).isDirectory()) sources(path, out);
		else if (/\.(svelte|ts|css|html)$/.test(name) && !name.endsWith('.test.ts')) out.push(path);
	}
	return out;
}

function withoutComments(text: string): string {
	return text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, '');
}

const DEFINITIONS = [/(--[\w-]+)\s*:/g, /style:(--[\w-]+)/g, /setProperty\(\s*['"](--[\w-]+)/g];

describe('CSS custom properties', () => {
	// A var() with no fallback and no definition invalidates its whole
	// declaration: the loader's exit animations never ran while --ease-in was
	// missing.
	it('defines every custom property the stylesheets read without a fallback', () => {
		const files = sources('src').map((file) => ({
			file,
			text: withoutComments(readFileSync(file, 'utf8'))
		}));
		const defined = new Set(
			files.flatMap(({ text }) =>
				DEFINITIONS.flatMap((re) => [...text.matchAll(re)].map((m) => m[1]))
			)
		);
		const styles = files.flatMap(({ file, text }) =>
			file.endsWith('.css')
				? [{ file, css: text }]
				: [...text.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => ({ file, css: m[1] }))
		);
		const missing = styles.flatMap(({ file, css }) =>
			[...css.matchAll(/var\((--[\w-]+)\s*\)/g)]
				.map((m) => m[1])
				.filter((name) => !defined.has(name))
				.map((name) => `${file}: ${name}`)
		);
		expect([...new Set(missing)]).toEqual([]);
	});
});
