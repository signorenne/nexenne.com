import { loadLang } from '#lib/i18n.ts';
import { langFromPath } from '#lib/paths.ts';
import type { LayoutLoad } from './$types';

export const prerender = true;
export const trailingSlash = 'always';

// Every page renders with its language's copy loaded, in prerender, on hydration
// and on each client navigation (a language switch included).
export const load: LayoutLoad = async ({ url }) => {
	await loadLang(langFromPath(url.pathname));
};
