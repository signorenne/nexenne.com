import type { Transport } from '@sveltejs/kit/hooks';
import { ServerHtml } from '#lib/content/article-body.ts';

export const transport: Transport = {
	ServerHtml: {
		encode: (value) => value instanceof ServerHtml && [],
		decode: () => new ServerHtml(null)
	}
};
