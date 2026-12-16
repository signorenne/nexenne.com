import { get } from 'svelte/store';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { rootClasses, type Tweaks } from '#lib/tweaks.ts';

// The module reads the visitor's stored tweaks once, at import, in the browser,
// and writes them to the root element. Each case imports a fresh copy with a
// browser environment stubbed around it.
async function load(stored: string | null) {
	vi.resetModules();
	vi.doMock('$app/env', () => ({ browser: true, dev: false, building: false }));
	const root = { className: '', setAttribute: vi.fn() };
	const store = new Map<string, string>(stored === null ? [] : [['nexenne.tweaks', stored]]);
	vi.stubGlobal('document', { documentElement: root });
	vi.stubGlobal('window', {
		matchMedia: () => ({ matches: false, addEventListener: () => {} })
	});
	vi.stubGlobal('localStorage', {
		getItem: (key: string) => store.get(key) ?? null,
		setItem: (key: string, value: string) => store.set(key, value)
	});
	const module = await import('#lib/tweaks.ts');
	return { tweaks: get(module.tweaks), root, saved: store.get('nexenne.tweaks') };
}

afterEach(() => {
	vi.doUnmock('$app/env');
	vi.unstubAllGlobals();
	vi.resetModules();
});

describe('the stored tweaks', () => {
	// src/app.html paints violet before the app loads; the app must agree.
	it.each([
		['a first visit', null],
		['tweaks saved without an accent', '{"motion": true}']
	])('give %s the default accent', async (_case, stored) => {
		const { tweaks, root, saved } = await load(stored);
		expect(tweaks.accent).toBe('violet');
		expect(root.className.split(' ')).toContain('accent-violet');
		expect(JSON.parse(saved ?? '{}').accent).toBe('violet');
	});

	it('keep an accent the visitor chose', async () => {
		const { tweaks, root } = await load('{"accent": "coral"}');
		expect(tweaks.accent).toBe('coral');
		expect(root.className.split(' ')).toContain('accent-coral');
	});

	it('turn the retired mono accent into amber', async () => {
		const { tweaks } = await load('{"accent": "mono"}');
		expect(tweaks.accent).toBe('amber');
	});
});

describe('the root element classes', () => {
	const base: Tweaks = {
		theme: 'dark',
		accent: 'violet',
		font: 'mono-sans',
		hero: 'stack',
		density: 'comfortable',
		motion: true,
		resizeHud: false,
		nav: 'sidemap',
		workCard: 'bento'
	};

	it('keep the classes other code puts there', () => {
		const out = rootClasses('accent-violet font-mono-sans has-totop is-transitioning', {
			...base,
			accent: 'cyan'
		});
		expect(out.split(' ').sort()).toEqual([
			'accent-cyan',
			'font-mono-sans',
			'has-totop',
			'is-transitioning'
		]);
	});

	it('swap the accent and the font, and add or drop motion-off', () => {
		const off = rootClasses('accent-violet font-mono-sans has-totop', {
			...base,
			font: 'all-sans',
			motion: false
		});
		expect(off.split(' ').sort()).toEqual([
			'accent-violet',
			'font-all-sans',
			'has-totop',
			'motion-off'
		]);
		const on = rootClasses(off, { ...base, font: 'all-sans', motion: true });
		expect(on.split(' ').sort()).toEqual(['accent-violet', 'font-all-sans', 'has-totop']);
	});
});
