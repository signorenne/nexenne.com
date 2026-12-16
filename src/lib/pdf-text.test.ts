import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';

/**
 * Firefox writes a page to PDF with its text only when the fonts allow it. Four
 * causes once left the resume PDF without its name and headings as text; this
 * guard fails when one of them returns. It reads the rules where they live
 * (src/app.css and the <style> blocks of the resume and ATS routes) and cannot
 * render a PDF: the print check in docs/features-and-integrations.org stays the
 * proof.
 */
const styleBlocks = (file: string) =>
	[...readFileSync(file, 'utf8').matchAll(/^<style>([\s\S]*?)^<\/style>/gm)].map(
		([, block]) => block
	);
const css = [
	readFileSync('src/app.css', 'utf8'),
	...styleBlocks('src/routes/[[lang=lang]]/resume/+page.svelte'),
	...styleBlocks('src/routes/[[lang=lang]]/resume/ats/+page.svelte')
]
	.join('\n')
	.replace(/\/\*[\s\S]*?\*\//g, '');

/** Body of the first rule whose selector is exactly `selector`. */
function rule(selector: string): string {
	const at = css.indexOf(`${selector} {`);
	expect(at, `rule ${selector}`).toBeGreaterThanOrEqual(0);
	return css.slice(css.indexOf('{', at) + 1, css.indexOf('}', at));
}

function faces(family: string): { weight: string; file: string }[] {
	return [...css.matchAll(/@font-face\s*\{([^}]*)\}/g)]
		.map((m) => m[1])
		.filter((body) => body.includes(`font-family: "${family}"`))
		.map((body) => ({
			weight: /font-weight:\s*(\d+)/.exec(body)?.[1] ?? '',
			file: /url\("([^"]+)"\)/.exec(body)?.[1] ?? ''
		}));
}

describe('text layer of printed pages', () => {
	it.each([
		['Inter Tight Static', ['400', '600', '700', '800']],
		['JetBrains Mono Static', ['600', '700']]
	])('declares the static %s faces from files that exist', (family, weights) => {
		const declared = faces(family);
		expect(declared.map((f) => f.weight).sort()).toEqual(weights);
		for (const f of declared) expect(existsSync(`static${f.file}`), f.file).toBe(true);
	});

	it('draws the resume sheet with the static families', () => {
		const sheet = rule('.cv-sheet');
		// A <style> block in a .svelte file takes single quotes from Prettier.
		expect(sheet).toMatch(/--cv-font-sans:\s*["']Inter Tight Static["']/);
		expect(sheet).toMatch(/--cv-font-mono:\s*["']JetBrains Mono Static["']/);
	});

	it('turns contextual alternates off on the sheet', () => {
		expect(rule('.cv-sheet')).toMatch(/font-variant-ligatures:\s*no-contextual/);
	});

	it('keeps the sheet heading tracking below 0.1em', () => {
		const tracking = /letter-spacing:\s*([\d.]+)em/.exec(rule('.cv-sheet .cv-h'))?.[1];
		expect(Number(tracking)).toBeLessThan(0.1);
	});

	it('keeps the ATS headings on the document system font', () => {
		expect(rule('.ats-doc')).toMatch(/font-family:\s*Arial,/);
		expect(rule('.ats-doc :is(h1, h2, h3)')).toMatch(/font-family:\s*inherit/);
	});

	it.each([
		['src/routes/[[lang=lang]]/resume/+page.svelte', 'cv-sheet'],
		['src/routes/[[lang=lang]]/resume/ats/+page.svelte', 'ats-doc']
	])('keeps the print heading rule off the headings of %s', (file, root) => {
		expect(readFileSync(file, 'utf8')).toMatch(
			new RegExp(`<article class="${root}"[^>]*data-print-headings="own"`)
		);
	});

	it('prints the headings of every other page with the static mono face', () => {
		expect(rule(':is(h1, h2, h3, h4):not([data-print-headings="own"] *)')).toMatch(
			/font-family:\s*"JetBrains Mono Static"/
		);
	});
});
