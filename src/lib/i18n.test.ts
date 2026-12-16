import { describe, it, expect, beforeEach, vi } from 'vitest';
import { readdirSync } from 'node:fs';
import { get } from 'svelte/store';
import { lang, t, currentLang, preferredLang, suggestLang } from '#lib/i18n.ts';
import { DICT } from '#lib/i18n/dict.ts';
import { SIDEMAP_ROUTES, descriptionKeyFor, documentTitleFor } from '#lib/data.ts';

beforeEach(() => lang.set('en'));

describe('translation dictionary parity', () => {
	const enKeys = Object.keys(DICT.en).sort();
	const itKeys = Object.keys(DICT.it).sort();

	it('has the exact same set of keys in both languages', () => {
		const missingInIt = enKeys.filter((k) => !(k in DICT.it));
		const missingInEn = itKeys.filter((k) => !(k in DICT.en));
		expect({ missingInIt, missingInEn }).toEqual({ missingInIt: [], missingInEn: [] });
	});

	// A few strings are intentionally empty (e.g. a motto-line prefix that only
	// exists in one language, or a stat with no unit). Everything else must be set.
	const INTENTIONALLY_EMPTY = new Set([
		'hero.motto.l2.before',
		'hero.motto.l4.before',
		'home.stats.year.unit'
	]);

	it('has no unexpected empty translations', () => {
		const emptyEn = enKeys.filter((k) => DICT.en[k].trim() === '' && !INTENTIONALLY_EMPTY.has(k));
		const emptyIt = itKeys.filter((k) => DICT.it[k].trim() === '' && !INTENTIONALLY_EMPTY.has(k));
		expect({ emptyEn, emptyIt }).toEqual({ emptyEn: [], emptyIt: [] });
	});

	it('ships a non-trivial number of keys', () => {
		expect(enKeys.length).toBeGreaterThan(50);
	});
});

describe('page descriptions', () => {
	it.each(['en', 'it'] as const)('gives every site route its own text in %s', (l) => {
		const texts = SIDEMAP_ROUTES.map((r) => DICT[l][r.descriptionKey]);
		expect(new Set(texts).size).toBe(SIDEMAP_ROUTES.length);
	});

	it('picks the description of the route, and the default for any other page', () => {
		expect(descriptionKeyFor('about')).toBe('meta.description.about');
		expect(descriptionKeyFor('uses')).toBe('uses.lede');
		expect(descriptionKeyFor('home')).toBe('meta.description');
		expect(descriptionKeyFor('card')).toBe('meta.description');
		expect(descriptionKeyFor('notfound')).toBe('meta.description');
	});

	// A saved resume PDF takes its file name from the title, so it carries the owner's name.
	it('titles the resume pages with the owner name and every other page with nexenne', () => {
		expect(documentTitleFor('resume', 'Resume')).toBe('Nicolò Plebani · Resume');
		expect(documentTitleFor('resume', 'Curriculum (ATS)')).toBe(
			'Nicolò Plebani · Curriculum (ATS)'
		);
		expect(documentTitleFor('blog', 'Blog')).toBe('Blog · nexenne');
		expect(documentTitleFor('home', '')).toBe('nexenne');
	});

	it('puts the page first in its own case, so acronyms survive in search results', () => {
		expect(documentTitleFor('post', 'CAN protocol: frames and CAN FD')).toBe(
			'CAN protocol: frames and CAN FD · nexenne'
		);
		expect(documentTitleFor('home', 'Nicolò Plebani, software architect in Bergamo')).toBe(
			'Nicolò Plebani, software architect in Bergamo · nexenne'
		);
	});

	it('knows every page folder as a site route or as a page kept out of search', () => {
		const keptOutOfSearch = ['card'];
		const hasPage = (dir: string): boolean =>
			readdirSync(dir, { withFileTypes: true }).some((e) =>
				e.isDirectory() ? hasPage(`${dir}/${e.name}`) : e.name === '+page.svelte'
			);
		const folders = readdirSync('src/routes/[[lang=lang]]', { withFileTypes: true })
			.filter((d) => d.isDirectory() && hasPage(`src/routes/[[lang=lang]]/${d.name}`))
			.map((d) => d.name);
		const known = new Set([...SIDEMAP_ROUTES.map((r) => r.id), ...keptOutOfSearch]);
		expect(folders.filter((f) => !known.has(f))).toEqual([]);
	});

	it.each(SIDEMAP_ROUTES.map((r) => [r.id, r.descriptionKey]))(
		'describes %s in 50 to 160 characters in both languages',
		(_id, key) => {
			for (const l of ['en', 'it'] as const) {
				const text = DICT[l][key] ?? '';
				expect({
					l,
					key,
					length: text.length,
					ok: text.length >= 50 && text.length <= 160
				}).toEqual({
					l,
					key,
					length: text.length,
					ok: true
				});
			}
		}
	);
});

describe('loadLang', () => {
	it('registers a language on demand, so t reads it only once it is loaded', async () => {
		vi.resetModules();
		const fresh = await import('#lib/i18n.ts');
		fresh.lang.set('it');
		expect(get(fresh.t)('sidemap.about')).toBe('sidemap.about');
		await fresh.loadLang('it');
		expect(get(fresh.t)('sidemap.about')).toBe(DICT.it['sidemap.about']);
	});

	it('tries again after an import failed', async () => {
		vi.resetModules();
		let offline = true;
		vi.doMock('#lib/i18n/it.ts', async (importOriginal) => {
			if (offline) throw new Error('offline');
			return importOriginal();
		});
		try {
			const fresh = await import('#lib/i18n.ts');
			await expect(fresh.loadLang('it')).rejects.toBeInstanceOf(Error);
			offline = false;
			await fresh.loadLang('it');
			fresh.lang.set('it');
			expect(get(fresh.t)('sidemap.about')).toBe(DICT.it['sidemap.about']);
		} finally {
			vi.doUnmock('#lib/i18n/it.ts');
		}
	});

	it('tells a live subscriber of t when a language registers', async () => {
		vi.resetModules();
		const fresh = await import('#lib/i18n.ts');
		fresh.lang.set('it');
		const seen: string[] = [];
		const stop = fresh.t.subscribe((translate) => seen.push(translate('sidemap.about')));
		await fresh.loadLang('it');
		stop();
		expect(seen).toEqual(['sidemap.about', DICT.it['sidemap.about']]);
	});
});

describe('t store', () => {
	it('returns English strings when lang is en', () => {
		expect(get(t)('sidemap.home')).toBe(DICT.en['sidemap.home']);
	});

	it('returns Italian strings when lang is it', () => {
		lang.set('it');
		expect(get(t)('sidemap.about')).toBe(DICT.it['sidemap.about']);
	});

	it('reacts to language changes', () => {
		const en = get(t)('sidemap.about');
		lang.set('it');
		const itVal = get(t)('sidemap.about');
		expect(itVal).not.toBe(en);
	});

	it('returns the key itself when it is unknown in both languages', () => {
		expect(get(t)('does.not.exist')).toBe('does.not.exist');
	});
});

describe('currentLang', () => {
	it('reflects the store value', () => {
		expect(currentLang()).toBe('en');
		lang.set('it');
		expect(currentLang()).toBe('it');
	});
});

describe('preferredLang', () => {
	it('picks the first supported tag, ignoring region', () => {
		expect(preferredLang(['it-IT', 'en-US'])).toBe('it');
		expect(preferredLang(['en-GB'])).toBe('en');
		expect(preferredLang(['it'])).toBe('it');
	});
	it('skips unsupported languages until a supported one is found', () => {
		expect(preferredLang(['fr-FR', 'de', 'it'])).toBe('it');
	});
	it('returns null when no tag is supported', () => {
		expect(preferredLang(['fr', 'de', 'es'])).toBeNull();
		expect(preferredLang([])).toBeNull();
	});
});

describe('suggestLang', () => {
	it('suggests the browser language when it differs from the current page', () => {
		expect(suggestLang('en', ['it-IT'])).toBe('it');
		expect(suggestLang('it', ['en-US', 'it'])).toBe('en');
	});
	it('suggests nothing when the browser already matches the page', () => {
		expect(suggestLang('en', ['en-US'])).toBeNull();
		expect(suggestLang('it', ['it-IT'])).toBeNull();
	});
	it('suggests nothing when the browser language is unsupported', () => {
		expect(suggestLang('en', ['fr-FR', 'de'])).toBeNull();
	});
});
