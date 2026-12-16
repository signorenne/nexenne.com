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
