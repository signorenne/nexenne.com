import { describe, expect, it } from 'vitest';
import { sameUtcOffset, utcOffsetMinutes } from '#lib/clock.ts';

// Offsets from the zones' published rules (tzdb): Europe moves its clocks at
// 01:00 UTC on the last Sunday of March, Lagos keeps +01:00 all year.
const WINTER = new Date('2026-01-15T12:00:00Z');
const SUMMER = new Date('2026-07-15T12:00:00Z');

describe('utcOffsetMinutes', () => {
	it.each([
		['Europe/Rome', WINTER, 60],
		['Europe/Rome', SUMMER, 120],
		['America/New_York', WINTER, -300],
		['America/New_York', SUMMER, -240],
		['Asia/Kathmandu', WINTER, 345],
		['Asia/Kolkata', SUMMER, 330],
		['UTC', SUMMER, 0]
	])('gives %s at %s an offset of %i minutes', (zone, at, minutes) => {
		expect(utcOffsetMinutes(zone, at)).toBe(minutes);
	});
});

describe('sameUtcOffset', () => {
	it('is true for two zones with one offset under different names (Rome, Berlin)', () => {
		expect(sameUtcOffset('Europe/Rome', 'Europe/Berlin', WINTER)).toBe(true);
		expect(sameUtcOffset('Europe/Rome', 'Europe/Berlin', SUMMER)).toBe(true);
	});

	it('follows a DST change: Rome and Lagos agree until 01:00 UTC on 2026-03-29', () => {
		expect(sameUtcOffset('Europe/Rome', 'Africa/Lagos', new Date('2026-03-29T00:59:59Z'))).toBe(
			true
		);
		expect(sameUtcOffset('Europe/Rome', 'Africa/Lagos', new Date('2026-03-29T01:00:00Z'))).toBe(
			false
		);
	});

	it('is false for zones apart by hours or by a quarter hour', () => {
		expect(sameUtcOffset('Europe/Rome', 'America/New_York', SUMMER)).toBe(false);
		expect(sameUtcOffset('Asia/Kathmandu', 'Asia/Kolkata', SUMMER)).toBe(false);
	});
});
