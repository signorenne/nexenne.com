const SHELL =
	/^\/(fonts\/|masks\/|favicon[.-]|apple-touch-icon\.|icon-\d|site\.webmanifest$|og-default\.)/;

/**
 * The static files the service worker stores up front: fonts, the page
 * transition's mask, icons, the manifest and the default share image.
 *
 * @param files Static file URLs, base included.
 * @param base  The base path the site is served from, empty at a domain root.
 * @return The files to precache, as given.
 */
export function shellFiles(files: string[], base: string): string[] {
	return files.filter((file) => SHELL.test(file.slice(base.length)));
}

/**
 * The cached pages the service worker tries, in order, for a navigation it can
 * neither fetch nor find in the cache: the home page of the visitor's language,
 * then the other one. Both are cached only once someone opened them.
 *
 * @param pathname The requested path, base included.
 * @param base     The base path the site is served from, empty at a domain root.
 * @return The paths to look up in the cache, base included.
 */
export function offlineFallbacks(pathname: string, base: string): string[] {
	const rest = pathname.startsWith(base) ? pathname.slice(base.length) : pathname;
	const italian = rest === '/it' || rest.startsWith('/it/');
	return italian ? [`${base}/it/`, `${base}/`] : [`${base}/`, `${base}/it/`];
}
