/**
 * Language-aware link helpers, the single source of truth for internal links.
 *
 * English lives at the site root and Italian under /it/, so every internal link
 * must go through these helpers rather than being built by hand. They add the
 * SvelteKit base path and the language prefix consistently.
 */
import { asset, resolve } from '$app/paths';
import type { AssetPath, ResolvedPathname } from '$app/types';
import { goto } from '$app/navigation';
import { derived, get } from 'svelte/store';
import { lang } from '#lib/i18n.ts';
import type { Lang } from '#lib/i18n.ts';
import { SITE_URL } from '#lib/data.ts';
import { BASE_PATH } from '#lib/base-path.ts';

const prefixFor = (l: Lang) => (l === 'it' ? '/it' : '');

/**
 * The base path as links need it, without the trailing slash: the configured
 * base, since the build writes absolute addresses (vite.config.ts).
 *
 * @return '' at a domain root, for example /site otherwise.
 */
function currentBase(): string {
	return resolve('/[[lang=lang]]', {}).slice(0, -1);
}

/**
 * Turn an app-absolute path into a full href for the given language, including
 * the SvelteKit base path.
 *
 * @param path App-absolute path, for example /about/.
 * @param l    Target language. Defaults to the current language store.
 * @return The full href, for example /about/ or /it/about/, typed as a
 *         resolve() result so the navigation lint rule accepts it.
 */
export function lpath(path: string, l?: Lang): ResolvedPathname {
	return `${currentBase()}${prefixFor(l ?? get(lang))}${path}` as ResolvedPathname;
}

/**
 * Absolute URL of an app path in a language, for head metadata that must carry
 * the origin (alternate links, the feed link, structured data), which lpath
 * leaves out.
 *
 * @param path App-absolute path, for example /blog/.
 * @param l    Target language.
 * @return The full URL, for example https://nexenne.com/it/blog/.
 */
export function absoluteUrl(path: string, l: Lang): string {
	return `${SITE_URL}${BASE_PATH}${prefixFor(l)}${path}`;
}

/**
 * Whether an href is an absolute URL (it has a scheme, such as https: or
 * mailto:, or starts with //) rather than an app path for lpath.
 *
 * @param href The href as a component receives it.
 * @return true for an absolute URL, false for an app path such as /about/.
 */
export function isAbsoluteUrl(href: string): boolean {
	return /^([a-z][a-z\d+.-]*:|\/\/)/i.test(href);
}

/**
 * Reactive variant of lpath for templates, used as href={$lhref('/about/')}.
 * Recomputes whenever the language changes.
 */
export const lhref = derived(lang, ($lang) => (path: string) => lpath(path, $lang));

/**
 * Navigate to a path while keeping the user in the current language.
 *
 * @param path App-absolute path to navigate to.
 */
export function lgoto(path: string): void {
	goto(lpath(path));
}

/**
 * Return the same page in the other language, keeping the rest of the path.
 * For example /about/ becomes /it/about/, and /it/about/ becomes /about/.
 *
 * @param pathname Current pathname, which may include the base path.
 * @return The mirrored pathname in the other language, typed as a resolve()
 *         result so the navigation lint rule accepts it.
 */
export function mirrorPath(pathname: string): ResolvedPathname {
	const base = currentBase();
	const rest = pathname.startsWith(base) ? pathname.slice(base.length) : pathname;
	if (rest === '/it' || rest.startsWith('/it/')) {
		return `${base}${rest.slice(3) || '/'}` as ResolvedPathname;
	}
	return `${base}/it${rest}` as ResolvedPathname;
}

/**
 * Derive the content language from a route's optional lang param.
 *
 * @param param The optional [[lang]] route param.
 * @return "it" when the param is "it", otherwise "en".
 */
export function langFromParam(param: string | undefined): Lang {
	return param === 'it' ? 'it' : 'en';
}

/**
 * A pathname without the configured base (BASE_PATH), which every pathname
 * carries, in the browser and while a page is prerendered.
 *
 * @param pathname A pathname, which may start with the base.
 * @return The pathname after the base.
 */
function withoutBase(pathname: string): string {
	return BASE_PATH && pathname.startsWith(BASE_PATH) ? pathname.slice(BASE_PATH.length) : pathname;
}

/**
 * Detect the language straight from a pathname. Unlike langFromParam this works
 * even when no route matched (e.g. the 404 fallback for an unknown /it/… URL),
 * so the error/404 page shows the language the visitor is actually browsing.
 *
 * @param pathname Current pathname, which may include the base path.
 * @return "it" for /it or /it/… , otherwise "en".
 */
export function langFromPath(pathname: string): Lang {
	const rest = withoutBase(pathname);
	return rest === '/it' || rest.startsWith('/it/') ? 'it' : 'en';
}

/**
 * Strip both the SvelteKit base path and the /it language prefix from a
 * pathname, so route detection (active nav, page stamp) behaves the same in
 * either language.
 *
 * @param pathname Current pathname, which may include the base and language.
 * @return A leading-slash path with no base or language prefix, for example
 *         /about/.
 */
export function stripLang(pathname: string): string {
	const rest = withoutBase(pathname);
	if (rest === '/it' || rest.startsWith('/it/')) return rest.slice(3) || '/';
	return rest || '/';
}

/**
 * The URL of a file under static/, from its root-relative path as content
 * writes it (for example /blog/covers/x.webp), with the base path applied.
 *
 * @param path Root-relative path of the file.
 * @return The URL to put in an src or fetch.
 */
export function staticUrl(path: string): string {
	return asset(path.replace(/^\//, '') as AssetPath);
}
