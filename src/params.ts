import { defineParams } from '@sveltejs/kit/params';

/**
 * Route param matchers.
 *
 * lang matches only "it", so English stays at the root with no prefix and
 * Italian lives under /it/. Any other first segment (for example "about") is
 * treated as the page rather than the language, because the [[lang=lang]] param
 * is optional. A matcher returns the value it accepts, or undefined.
 */
export const params = defineParams({
	lang: (param) => (param === 'it' ? param : undefined)
});
