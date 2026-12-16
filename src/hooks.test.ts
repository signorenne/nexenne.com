import { describe, expect, it } from 'vitest';
import { ServerHtml } from '#lib/content/article-body.ts';
import { transport } from './hooks.ts';

describe('the ServerHtml transport', () => {
	const { encode, decode } = transport.ServerHtml;

	it('sends a marker without the HTML', () => {
		const encoded = encode(new ServerHtml('<p>the article body</p>'));
		expect(encoded).toBeTruthy();
		expect(JSON.stringify(encoded)).not.toContain('article body');
	});

	it('leaves any other value to the next transporter', () => {
		expect(encode('<p>the article body</p>')).toBe(false);
		expect(encode({ html: '<p>the article body</p>' })).toBe(false);
	});

	it('rebuilds a body without HTML in the browser', () => {
		const decoded = decode(encode(new ServerHtml('<p>the article body</p>')));
		expect(decoded).toBeInstanceOf(ServerHtml);
		expect(decoded.html).toBeNull();
	});
});
