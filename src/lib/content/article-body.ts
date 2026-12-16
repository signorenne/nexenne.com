import { error } from '@sveltejs/kit';
import { invalidate } from '$app/navigation';

export class ServerHtml {
	constructor(readonly html: string | null) {}
}

export const ARTICLE_BODY = 'article:body';
export const PENDING = '<template data-article-pending></template>';

let hydrated = false;

export function markHydrated(): void {
	hydrated = true;
}

export async function articleHtml(
	body: ServerHtml,
	url: string,
	fetch: typeof globalThis.fetch,
	depends: (...deps: `${string}:${string}`[]) => void
): Promise<string> {
	depends(ARTICLE_BODY);
	if (body.html !== null) return body.html;
	if (!hydrated) return PENDING;
	const response = await fetch(url);
	if (!response.ok) error(response.status, 'Article body not found');
	return ((await response.json()) as { html: string }).html;
}

export function recoverBody(node: HTMLElement): void {
	if (!node.querySelector('template[data-article-pending]')) return;
	markHydrated();
	void invalidate(ARTICLE_BODY);
}
