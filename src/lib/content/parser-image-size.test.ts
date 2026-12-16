import { beforeEach, describe, expect, it, vi } from 'vitest';

// The file reader is replaced so the test sees which path the parser asks for.
const imageSize = vi.hoisted(() => vi.fn((path: string) => (path ? { width: 10, height: 20 } : null)));
vi.mock('#lib/content/image-size.server.ts', () => ({ imageSize }));

const { parseMarkdown, parseOrg } = await import('#lib/content/parser.server.ts');

describe('the size of an article image', () => {
	beforeEach(() => imageSize.mockClear());

	it('is read from the file its percent-encoded address names', () => {
		const { html } = parseMarkdown('![a](</a b/città.webp>)\n');
		expect(imageSize).toHaveBeenCalledWith('/a b/città.webp');
		expect(html).toMatch(/<img src="\/a%20b\/citt%C3%A0\.webp"[^>]*width="10"[^>]*height="20"/);
	});

	// The parsers write a literal % as %25, so reading the address back gives the
	// name as the source wrote it.
	it('is read from a file named with a percent sign as the source writes it', () => {
		parseOrg('#+TITLE: t\n\n[[/a%ZZb.webp]]\n');
		expect(imageSize).toHaveBeenCalledWith('/a%ZZb.webp');
	});
});
