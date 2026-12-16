import { getPost, pickPost } from '#lib/content/blog.server.ts';
import { getWork, pickWork } from '#lib/content/work.server.ts';
import { DICT } from '#lib/i18n/dict.ts';
import type { ContentLang } from '#lib/content/types.ts';

/**
 * The text of an article's or case study's share card in one language.
 *
 * @param slug The article or case study slug.
 * @param lang The language of the page that shares the card.
 * @return The title and the kicker (Article, or the case study's client line),
 *   or undefined when no article or case study has that slug.
 */
export function cardText(
	slug: string,
	lang: ContentLang
): { title: string; kicker: string } | undefined {
	const post = getPost(slug);
	if (post) return { title: pickPost(post, lang).title, kicker: DICT[lang]['og.kicker.article'] };
	const work = getWork(slug);
	if (!work) return undefined;
	const w = pickWork(work, lang);
	return { title: w.title, kicker: w.client || DICT[lang]['og.kicker.case'] };
}
