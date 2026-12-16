import { describe, it, expect } from 'vitest';
import { countTags } from '#lib/content/tags.ts';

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
