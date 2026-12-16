import { writable, get } from 'svelte/store';
import { browser } from '$app/env';
import { t } from '#lib/i18n.ts';
import { showToast } from '#lib/stores/toast.ts';

export interface Tweaks {
	theme: 'system' | 'dark' | 'light';
	accent: 'violet' | 'cyan' | 'coral' | 'lime' | 'amber';
	font: 'mono-sans' | 'serif-sans' | 'all-sans' | 'serif-mono';
	hero: 'stack' | 'orbit' | 'terminal' | 'bento';
	density: 'comfortable' | 'compact';
	motion: boolean;
	resizeHud: boolean;
	nav: 'sidemap' | 'topbar';
	workCard: 'bento' | 'list';
}

const DEFAULTS: Tweaks = {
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

function loadInitial(): Tweaks {
	if (!browser) return DEFAULTS;
	try {
		const stored = JSON.parse(localStorage.getItem('nexenne.tweaks') || '{}');

		const accent = stored.accent === 'mono' ? 'amber' : (stored.accent ?? DEFAULTS.accent);
		// With no explicit choice, follow the OS "reduce motion" setting.
		const motion =
			stored.motion === undefined
				? !window.matchMedia('(prefers-reduced-motion: reduce)').matches
				: stored.motion;
		return { ...DEFAULTS, ...stored, accent, motion, density: 'comfortable' };
	} catch {
		return DEFAULTS;
	}
}

export const tweaks = writable<Tweaks>(loadInitial());

export const theme = writable<'dark' | 'light'>('dark');

function resolveTheme(t: Tweaks['theme']): 'dark' | 'light' {
	if (t === 'system') {
		return browser && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
	}
	return t;
}

/**
 * The class list of the root element for a set of tweaks: the accent, font and
 * motion-off classes follow the tweaks, every other class stays.
 *
 * @param current The root element's class list now.
 * @param t       The tweaks.
 * @return The new class list.
 */
export function rootClasses(current: string, t: Tweaks): string {
	const kept = current
		.split(/\s+/)
		.filter((c) => c && !c.startsWith('accent-') && !c.startsWith('font-') && c !== 'motion-off');
	return [
		'accent-' + t.accent,
		'font-' + t.font,
		...(t.motion ? [] : ['motion-off']),
		...kept
	].join(' ');
}

if (browser) {
	tweaks.subscribe((t) => {
		const root = document.documentElement;
		const resolved = resolveTheme(t.theme);
		root.setAttribute('data-theme', resolved);
		root.setAttribute('data-density', t.density);
		root.className = rootClasses(root.className, t);
		theme.set(resolved);
		try {
			localStorage.setItem('nexenne.tweaks', JSON.stringify(t));
		} catch {}
	});

	const mq = window.matchMedia('(prefers-color-scheme: light)');
	mq.addEventListener('change', () => {
		tweaks.update((t) => ({ ...t }));
	});
}

export function cycleTheme() {
	tweaks.update((tw) => {
		const resolved = resolveTheme(tw.theme);
		const next = resolved === 'dark' ? 'light' : 'dark';
		return { ...tw, theme: next };
	});
	// `theme` is updated synchronously by the subscriber above; confirm the change.
	if (browser) showToast(get(t)(`toast.theme.${get(theme)}`));
}
