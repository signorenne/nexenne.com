import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { get } from 'svelte/store';
import { lang } from '#lib/i18n.ts';
import {
	lpath,
	lhref,
	lgoto,
	mirrorPath,
	langFromParam,
	stripLang,
	absoluteUrl,
	isAbsoluteUrl
} from '#lib/paths.ts';
import { goto } from '$app/navigation';
import { setStubBase } from '../test/stubs/app-paths.ts';

// base is '' in the stub, matching production (custom domain at root), except
// in the base path cases at the end.

beforeEach(() => {
	lang.set('en');
	(goto as unknown as { calls: unknown[] }).calls.length = 0;
});

describe('langFromParam', () => {
	it('maps the it param to it', () => {
		expect(langFromParam('it')).toBe('it');
	});
	it('treats undefined (no prefix) as en', () => {
		expect(langFromParam(undefined)).toBe('en');
	});
	it('treats any other value as en', () => {
		expect(langFromParam('en')).toBe('en');
		expect(langFromParam('about')).toBe('en');
		expect(langFromParam('')).toBe('en');
	});
});

describe('lpath', () => {
	it('returns the plain path for English', () => {
		expect(lpath('/about/', 'en')).toBe('/about/');
		expect(lpath('/', 'en')).toBe('/');
	});
	it('prefixes /it for Italian', () => {
		expect(lpath('/about/', 'it')).toBe('/it/about/');
		expect(lpath('/', 'it')).toBe('/it/');
		expect(lpath('/blog/strong-type/', 'it')).toBe('/it/blog/strong-type/');
	});
	it('defaults to the current language store', () => {
		expect(lpath('/work/')).toBe('/work/');
		lang.set('it');
		expect(lpath('/work/')).toBe('/it/work/');
	});
});

describe('lhref (reactive)', () => {
	it('produces English hrefs when lang is en', () => {
		const href = get(lhref);
		expect(href('/about/')).toBe('/about/');
	});
	it('reacts to language changes', () => {
		lang.set('it');
		const href = get(lhref);
		expect(href('/about/')).toBe('/it/about/');
		expect(href('/')).toBe('/it/');
	});
});

describe('lgoto', () => {
	it('navigates using the current language prefix', () => {
		lgoto('/contact/');
		expect((goto as unknown as { calls: string[] }).calls).toEqual(['/contact/']);
	});
	it('prefixes /it when the language is Italian', () => {
		lang.set('it');
		lgoto('/contact/');
		expect((goto as unknown as { calls: string[] }).calls).toEqual(['/it/contact/']);
	});
});

describe('stripLang', () => {
	it('leaves English paths unchanged', () => {
		expect(stripLang('/about/')).toBe('/about/');
		expect(stripLang('/')).toBe('/');
		expect(stripLang('/blog/x/')).toBe('/blog/x/');
	});
	it('removes the /it prefix', () => {
		expect(stripLang('/it/about/')).toBe('/about/');
		expect(stripLang('/it/blog/x/')).toBe('/blog/x/');
	});
	it('handles the bare /it and /it/ as home', () => {
		expect(stripLang('/it')).toBe('/');
		expect(stripLang('/it/')).toBe('/');
	});
	it('does not strip routes that merely start with "it"', () => {
		expect(stripLang('/italy/')).toBe('/italy/');
		expect(stripLang('/items/')).toBe('/items/');
	});
});

describe('mirrorPath', () => {
	it('adds /it going from English to Italian', () => {
		expect(mirrorPath('/about/')).toBe('/it/about/');
		expect(mirrorPath('/')).toBe('/it/');
		expect(mirrorPath('/blog/x/')).toBe('/it/blog/x/');
	});
	it('removes /it going from Italian to English', () => {
		expect(mirrorPath('/it/about/')).toBe('/about/');
		expect(mirrorPath('/it/')).toBe('/');
		expect(mirrorPath('/it')).toBe('/');
	});
	it('round-trips back to the original path', () => {
		for (const p of ['/', '/about/', '/blog/strong-type/', '/work/knob1/']) {
			expect(mirrorPath(mirrorPath(p))).toBe(p);
		}
	});
});

describe('absoluteUrl', () => {
	it('gives the English URL at the site root', () => {
		expect(absoluteUrl('/blog/', 'en')).toBe('https://nexenne.com/blog/');
		expect(absoluteUrl('/', 'en')).toBe('https://nexenne.com/');
	});
	it('prefixes /it for Italian', () => {
		expect(absoluteUrl('/blog/', 'it')).toBe('https://nexenne.com/it/blog/');
		expect(absoluteUrl('/', 'it')).toBe('https://nexenne.com/it/');
		expect(absoluteUrl('/feed.xml', 'it')).toBe('https://nexenne.com/it/feed.xml');
	});
	it('gives both language URLs of a page from either path', () => {
		for (const p of ['/work/knob1/', '/it/work/knob1/']) {
			expect(absoluteUrl(stripLang(p), 'en')).toBe('https://nexenne.com/work/knob1/');
			expect(absoluteUrl(stripLang(p), 'it')).toBe('https://nexenne.com/it/work/knob1/');
		}
	});
});

describe('isAbsoluteUrl', () => {
	it('recognises URLs with a scheme and protocol-relative URLs', () => {
		for (const href of [
			'mailto:someone@example.com',
			'https://github.com/nexenne',
			'http://example.com/',
			'tel:+39000',
			'//cdn.example.com/x.js'
		]) {
			expect(isAbsoluteUrl(href), href).toBe(true);
		}
	});
	it('treats app paths as not absolute', () => {
		for (const href of ['/', '/about/', '/work/codex-micro/', '/blog/?tag=c%3A%2B%2B']) {
			expect(isAbsoluteUrl(href), href).toBe(false);
		}
	});
});

describe('with a base path', () => {
	afterEach(() => setStubBase(''));

	it('puts the base before the language in lpath', () => {
		setStubBase('/site');
		expect(lpath('/about/', 'en')).toBe('/site/about/');
		expect(lpath('/about/', 'it')).toBe('/site/it/about/');
	});
	it('keeps the base when mirroring a path', () => {
		setStubBase('/site');
		expect(mirrorPath('/site/about/')).toBe('/site/it/about/');
		expect(mirrorPath('/site/it/about/')).toBe('/site/about/');
	});
	// A pathname carries the configured base (BASE_PATH) whatever prefix $app/paths
	// gives: the base itself, or a relative one if Kit's paths.relative were on
	// (vite.config.ts turns it off).
	it.each([
		['when $app/paths gives the base', '/site'],
		['when $app/paths gives a relative prefix', '../..']
	])('reads the language and the route after the configured base %s', async (_when, prefix) => {
		vi.resetModules();
		vi.doMock('#lib/base-path.ts', () => ({ BASE_PATH: '/site' }));
		try {
			(await import('../test/stubs/app-paths.ts')).setStubBase(prefix);
			const fresh = await import('#lib/paths.ts');
			expect(fresh.langFromPath('/site/it/blog/')).toBe('it');
			expect(fresh.langFromPath('/site/blog/')).toBe('en');
			expect(fresh.stripLang('/site/it/about/')).toBe('/about/');
			expect(fresh.stripLang('/site/')).toBe('/');
		} finally {
			vi.doUnmock('#lib/base-path.ts');
		}
	});
	it('puts the configured base into an absolute URL', async () => {
		vi.resetModules();
		vi.doMock('#lib/base-path.ts', () => ({ BASE_PATH: '/site' }));
		try {
			const fresh = await import('#lib/paths.ts');
			expect(fresh.absoluteUrl('/blog/', 'en')).toBe('https://nexenne.com/site/blog/');
			expect(fresh.absoluteUrl('/blog/', 'it')).toBe('https://nexenne.com/site/it/blog/');
		} finally {
			vi.doUnmock('#lib/base-path.ts');
		}
	});
	it('keeps a relative prefix from $app/paths as it is, should paths.relative be turned on', () => {
		setStubBase('../..');
		expect(lpath('/about/', 'it')).toBe('../../it/about/');
		expect(lpath('/', 'en')).toBe('../../');
	});
});
