import { writable, derived, get } from 'svelte/store';
import { browser } from '$app/env';

export type Dict = Record<string, string>;

export type Lang = 'en' | 'it';

// The language is driven by the URL (`/` is English, `/it/` is Italian), so the
// store is set from the route param in the root layout (see +layout.svelte). In
// the browser it starts from the <html lang> the prerender wrote, so this module
// never flips an Italian page to English while it loads.
export const lang = writable<Lang>(browser && document.documentElement.lang === 'it' ? 'it' : 'en');

if (browser) {
	// Keep the <html lang> attribute in sync for a11y / correct hyphenation.
	lang.subscribe((l) => {
		try {
			document.documentElement.setAttribute('lang', l);
		} catch {}
	});
}

// Each language's copy is its own module, so a page loads only the one it shows.
// The root layout's load awaits loadLang for the page's language before render.
const loaders: Record<Lang, () => Promise<{ default: Dict }>> = {
	en: () => import('#lib/i18n/en.ts'),
	it: () => import('#lib/i18n/it.ts')
};
const loaded: Partial<Record<Lang, Dict>> = {};
const pending: Partial<Record<Lang, Promise<void>>> = {};
const registered = writable(0);

/**
 * Make a language's dictionary available to t and translate.
 *
 * @param l    The language.
 * @param dict Its dictionary.
 */
export function registerDict(l: Lang, dict: Dict): void {
	loaded[l] = dict;
	registered.update((n) => n + 1);
}

/**
 * Load a language's dictionary once; later calls resolve at once.
 *
 * @param l The language to load.
 * @return Resolves when the dictionary is registered.
 */
export function loadLang(l: Lang): Promise<void> {
	if (loaded[l]) return Promise.resolve();
	pending[l] ??= loaders[l]()
		.then((m) => registerDict(l, m.default))
		.catch((error: unknown) => {
			delete pending[l];
			throw error;
		});
	return pending[l];
}

/**
 * Translate a key in a given language: its dictionary, then English, then the
 * key itself. Only registered languages are read.
 *
 * @param l   The language.
 * @param key The dictionary key.
 * @return The translated string.
 */
export function translate(l: Lang, key: string): string {
	return loaded[l]?.[key] ?? loaded.en?.[key] ?? key;
}

export const t = derived([lang, registered], ([$lang]) => {
	return (key: string): string => translate($lang, key);
});

export function currentLang(): Lang {
	return get(lang);
}

/**
 * Substitute {name} placeholders in a translated string. Dictionary entries keep
 * their placeholders in both languages, so callers pass the same values either
 * way.
 *
 * @param value  A translated string containing {name} placeholders.
 * @param values Replacements keyed by placeholder name.
 * @return The string with every matching placeholder replaced.
 */
export function fill(value: string, values: Record<string, string | number>): string {
	let result = value;
	for (const [key, replacement] of Object.entries(values)) {
		result = result.replaceAll(`{${key}}`, String(replacement));
	}
	return result;
}

/**
 * Find the first supported language among the browser's preferred tags.
 *
 * @param tags Browser language tags, for example from navigator.languages.
 * @return The first supported language, or null when none is supported.
 */
export function preferredLang(tags: readonly string[]): Lang | null {
	for (const tag of tags) {
		const base = tag?.toLowerCase().split('-')[0];
		if (base === 'en' || base === 'it') return base;
	}
	return null;
}

/**
 * Decide which language to suggest switching to. Returns the browser's preferred
 * language only when it is supported and differs from the current page language.
 *
 * @param current The language currently being shown.
 * @param tags    Browser language tags, for example from navigator.languages.
 * @return The language to suggest, or null when no switch should be offered.
 */
export function suggestLang(current: Lang, tags: readonly string[]): Lang | null {
	const pref = preferredLang(tags);
	return pref && pref !== current ? pref : null;
}
