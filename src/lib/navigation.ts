import type { NavigationType } from '$app/navigation';

/**
 * Whether a navigation only changes the current document's URL, as a
 * goto(url, { shallow: true }) does for a tag filter or a table of contents
 * fragment. SvelteKit reports these to beforeNavigate and afterNavigate, whose
 * page loader and per-page resets must skip them. Back and Forward to a history
 * entry that a shallow goto wrote also come with shallow set, but they load a
 * page, so they are not same-document updates.
 *
 * @param nav The navigation as the hook receives it.
 * @return true only for a shallow goto.
 */
export function isSameDocumentUpdate(nav: { type: NavigationType; shallow: boolean }): boolean {
	return nav.shallow && nav.type === 'goto';
}

interface ScrollDocument {
	getElementById(id: string): { scrollIntoView(): void } | null;
	documentElement: { style: { scrollBehavior: string } };
	defaultView: { scrollTo(x: number, y: number): void } | null;
}

function fragmentTarget(hash: string, doc: ScrollDocument) {
	const raw = hash.slice(1);
	if (!raw) return null;
	try {
		return doc.getElementById(decodeURIComponent(raw));
	} catch {
		return doc.getElementById(raw);
	}
}

/**
 * Place an arrived page without the smooth scroll the stylesheet sets: at the
 * element the URL's fragment names, or at the top when there is none.
 *
 * @param hash The URL's hash, with its # ('' for none).
 * @param doc  The document to scroll.
 */
export function snapToTarget(hash: string, doc: ScrollDocument = document): void {
	const style = doc.documentElement.style;
	const prev = style.scrollBehavior;
	style.scrollBehavior = 'auto';
	const target = fragmentTarget(hash, doc);
	if (target) target.scrollIntoView();
	else doc.defaultView?.scrollTo(0, 0);
	style.scrollBehavior = prev;
}
