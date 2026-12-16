// Stub of SvelteKit's $app/paths for unit tests. A route ID (leading slash) has
// its [param] segments filled from params, an omitted optional [[param]]
// dropped; a pathname or an asset path gains the slash. Both get the base, ''
// unless a test sets it.
let base = '';

/**
 * Test-only: set the prefix resolve() and asset() add: the configured base, as
 * SvelteKit adds it here (vite.config.ts turns paths.relative off), or a relative
 * prefix such as ../.., as it would with paths.relative on. Import it from this
 * file; reset it to '' after use.
 */
export const setStubBase = (value: string) => {
	base = value;
};

export const resolve = (id: string, params: Record<string, string> = {}) => {
	if (!id.startsWith('/')) return `${base}/${id}`;
	const segments = id
		.split('/')
		.map((segment) =>
			segment.replace(/^\[\[?([^\]=]+)(?:=[^\]]+)?\]\]?$/, (_, name) => params[name] ?? '')
		)
		.filter(Boolean);
	return `${base}/${segments.join('/')}`;
};
export const asset = (file: string) => `${base}/${file.replace(/^\//, '')}`;
