import { describe, it, expect } from 'vitest';
import { countTags, tagDescription, tagSlug } from '#lib/content/tags.ts';

describe('countTags', () => {
	it('counts each tag across the items, most used first', () => {
		const items = [{ tags: ['qt', 'cpp'] }, { tags: ['cpp'] }, { tags: ['cpp', 'qt', 'esp32'] }];
		expect(countTags(items)).toEqual([
			['cpp', 3],
			['qt', 2],
			['esp32', 1]
		]);
	});

	it('orders tags with the same count by name', () => {
		const items = [{ tags: ['zephyr', 'can'] }, { tags: ['linux'] }];
		expect(countTags(items)).toEqual([
			['can', 1],
			['linux', 1],
			['zephyr', 1]
		]);
	});

	it('returns no entries for items without tags', () => {
		expect(countTags([{ tags: [] }])).toEqual([]);
		expect(countTags([])).toEqual([]);
	});
});

describe('tagSlug', () => {
	it.each([
		['C++', 'cpp'],
		['GNU/Linux', 'gnu-linux'],
		['ESP-IDF', 'esp-idf'],
		['Command Line', 'command-line'],
		['CAN FD', 'can-fd'],
		['MAX77972', 'max77972'],
		['Perché', 'perche']
	])('turns %s into %s', (tag, slug) => {
		expect(tagSlug(tag)).toBe(slug);
	});
});

describe('tagDescription', () => {
	const lead = '3 articles on C++ by Nicolò Plebani:';

	it('lists the titles after the lead when they fit', () => {
		expect(tagDescription(lead, ['Concepts', 'Ranges', 'Scope guard'])).toBe(
			'3 articles on C++ by Nicolò Plebani: Concepts · Ranges · Scope guard'
		);
	});

	it('stops before the title that would pass the limit', () => {
		const titles = ['a'.repeat(50), 'b'.repeat(50), 'c'.repeat(50)];
		const text = tagDescription(lead, titles, 160);
		expect(text).toBe(`${lead} ${'a'.repeat(50)} · ${'b'.repeat(50)}`);
		expect(text.length).toBeLessThanOrEqual(160);
	});

	it('keeps a title that ends exactly at the limit', () => {
		const title = 'x'.repeat(160 - lead.length - 1);
		expect(tagDescription(lead, [title, 'next'], 160)).toBe(`${lead} ${title}`);
	});

	it('cuts a first title that alone passes the limit at a word, with an ellipsis', () => {
		const text = tagDescription(lead, ['word '.repeat(40).trim()], 80);
		expect(text.length).toBeLessThanOrEqual(80);
		expect(text.endsWith(' word…')).toBe(true);
		expect(text.startsWith(`${lead} word word`)).toBe(true);
	});
});
