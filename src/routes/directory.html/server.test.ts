import { describe, expect, it } from 'vitest';
import { GET, prerender } from './+server';

async function page(): Promise<string> {
	return await (GET as () => Response)().text();
}

describe('directory.html, the harvester honeypot', () => {
	it('is prerendered as an HTML page that asks robots not to index or follow it', async () => {
		expect(prerender).toBe(true);
		expect((GET as () => Response)().headers.get('Content-Type')).toMatch(/^text\/html/);
		expect(await page()).toContain('<meta name="robots" content="noindex, nofollow">');
	});

	it('lists only addresses on the domains RFC 2606 reserves', async () => {
		const domains = [...(await page()).matchAll(/[\w.+-]+@([\w.-]+)/g)].map((m) => m[1]);
		expect(domains.length).toBeGreaterThanOrEqual(50);
		expect([...new Set(domains)].sort()).toEqual(['example.com', 'example.net', 'example.org']);
	});

	it('is the same on every build', async () => {
		expect(await page()).toBe(await page());
	});
});
