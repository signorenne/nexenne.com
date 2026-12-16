/**
 * Count how many items carry each tag, for the tag filters of the listing pages.
 *
 * @param items Items with their tags, for example the posts in the current language.
 * @return [tag, count] pairs, the most used tag first and equal counts by name.
 */
export function countTags(items: readonly { tags: readonly string[] }[]): [string, number][] {
	const m = new Map<string, number>();
	for (const item of items) for (const tag of item.tags) m.set(tag, (m.get(tag) ?? 0) + 1);
	return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

/**
 * The URL segment of a tag's page: lower case ASCII, "+" as "p", every other run
 * of signs as one hyphen.
 *
 * @param tag The tag as content writes it, such as C++ or GNU/Linux.
 * @return The slug, such as cpp or gnu-linux.
 */
export function tagSlug(tag: string): string {
	return tag
		.normalize('NFD')
		.replace(/[̀-ͯ]/g, '')
		.toLowerCase()
		.replace(/\+/g, 'p')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');
}

/**
 * The meta description of a tag page: the lead, then as many titles as fit.
 *
 * @param lead   The sentence before the titles, such as "3 articles on C++ by
 *               Nicolò Plebani:".
 * @param titles The titles of the tag's posts, newest first.
 * @param max    The longest description, in characters.
 * @return The lead and the titles joined by " · "; when not even the first
 *         title fits, that title cut at a word with an ellipsis.
 */
export function tagDescription(lead: string, titles: readonly string[], max = 160): string {
	const kept: string[] = [];
	for (const title of titles) {
		if (`${lead} ${[...kept, title].join(' · ')}`.length > max) break;
		kept.push(title);
	}
	if (kept.length || !titles.length) return kept.length ? `${lead} ${kept.join(' · ')}` : lead;
	const room = `${lead} ${titles[0]}`.slice(0, max - 1);
	return `${room.slice(0, room.lastIndexOf(' '))}…`;
}

/**
 * The meta description of a tag page in one language.
 *
 * @param t      Translates a copy key in the page's language.
 * @param tag    The tag.
 * @param titles The titles of the tag's posts, newest first.
 * @return As tagDescription, with the lead for one post or for several.
 */
export function tagPageDescription(
	t: (key: string) => string,
	tag: string,
	titles: readonly string[]
): string {
	const key = titles.length === 1 ? 'tag.description.one' : 'tag.description.other';
	const lead = t(key).replace('{count}', String(titles.length)).replace('{tag}', tag);
	return tagDescription(lead, titles);
}
