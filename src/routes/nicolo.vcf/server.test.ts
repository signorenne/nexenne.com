import { describe, expect, it } from 'vitest';
import { GET, prerender } from './+server';
import { ownerEmail, ownerTel } from '../../test/owner-details.ts';

describe('nicolo.vcf', () => {
	it('is prerendered as a vCard', () => {
		expect(prerender).toBe(true);
		expect((GET as () => Response)().headers.get('Content-Type')).toBe('text/vcard; charset=utf-8');
	});

	it('is the owner card the printed QR code leads to', async () => {
		const card = await (GET as () => Response)().text();
		expect(card).toBe(
			[
				'BEGIN:VCARD',
				'VERSION:3.0',
				'FN:Nicolò Plebani',
				'N:Plebani;Nicolò;;;',
				'TITLE:Software Architect',
				`EMAIL;TYPE=INTERNET:${ownerEmail}`,
				`TEL;TYPE=CELL:${ownerTel}`,
				'URL:https://nexenne.com',
				'ADR;TYPE=WORK:;;;Bergamo;;;Italy',
				'END:VCARD',
				''
			].join('\n')
		);
	});
});
