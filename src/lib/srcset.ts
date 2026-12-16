/**
 * The srcset attribute of an image with several sizes.
 *
 * @param images The files, each with its path and its width in pixels, in the
 *               order to list them; a width of 0 means unknown.
 * @param url    Turns a path into the address to serve, such as staticUrl.
 * @return "<address> <width>w" entries joined by ", ", leaving out files of
 *         unknown width and keeping only the first file of a width that
 *         repeats; '' when none is left.
 */
export function srcset(
	images: readonly { src: string; width: number }[],
	url: (src: string) => string = (src) => src
): string {
	const seen = new Set<number>();
	return images
		.filter(({ width }) => width > 0 && !seen.has(width) && seen.add(width))
		.map(({ src, width }) => `${url(src)} ${width}w`)
		.join(', ');
}

/**
 * The files of an article cover, for srcset.
 *
 * @param post The post's cover path, its width (null when unknown) and its
 *             smaller copies.
 * @return The cover first, so srcset keeps it over a copy of the same width,
 *         then the copies.
 */
export function coverImages(post: {
	image: string;
	imageWidth: number | null;
	thumbs: readonly { src: string; width: number }[];
}): { src: string; width: number }[] {
	return [{ src: post.image, width: post.imageWidth ?? 0 }, ...post.thumbs];
}
