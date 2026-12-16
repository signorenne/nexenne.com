import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { contactDetails, decodeDetail, encodeDetail } from '#lib/contact.ts';
import { bornText, detailForms, ownerEmail, ownerTel } from '../test/owner-details.ts';

describe('encodeDetail and decodeDetail', () => {
	it('round-trips a text with an accented letter', () => {
		const text = 'nicolò@example.com';
		expect(decodeDetail(encodeDetail(text))).toBe(text);
	});

	it('leaves neither the text, nor its at sign, nor its digit groups readable', () => {
		const code = encodeDetail('someone@example.com +39 123 456 7890');
		expect(code).not.toContain('someone');
		expect(code).not.toContain('example.com');
		expect(code).not.toContain('@');
		expect(code).not.toMatch(/123|456|7890/);
	});
});

describe('contactDetails', () => {
	it("gives the owner's email and phone", () => {
		const en = contactDetails('en');
		expect(en.email).toBe(ownerEmail);
		expect(en.phone.replace(/\s/g, '')).toBe(ownerTel);
		expect(en.phone).toMatch(/^\+\d{2}( \d+)+$/);
	});

	it('writes the date of birth in each language as the resume did', () => {
		expect(contactDetails('en').born).toBe(bornText.en);
		expect(contactDetails('it').born).toBe(bornText.it);
	});
});

/** Every file under a folder, test files and test helpers left out. */
function shippedFiles(dir: string): string[] {
	return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
		const path = join(dir, entry.name);
		if (entry.isDirectory()) return entry.name === 'test' ? [] : shippedFiles(path);
		return /\.(test|spec)\.ts$/.test(entry.name) ? [] : [path];
	});
}

describe('the shipped source', () => {
	it("holds none of the owner's details as plain text", () => {
		const forms = detailForms();
		expect(forms.every((form) => form.length >= 8)).toBe(true);
		const found = [
			...shippedFiles('src'),
			...shippedFiles('content'),
			...shippedFiles('static')
		].flatMap((path) => {
			const text = readFileSync(path, 'utf8');
			return forms
				.filter((form) => text.includes(form))
				.map((form) => `${path}: ${form.length} chars`);
		});
		expect(found).toEqual([]);
	});
});
