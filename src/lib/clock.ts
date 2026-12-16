/**
 * The UTC offset of a time zone at an instant, in minutes east of UTC. It is read
 * from the zone's wall-clock date and time, which every engine gives, rather than
 * from its name: CET and GMT+1 are the same offset, and some zones are 45 minutes
 * off the hour.
 *
 * @param zone An IANA time zone, such as Europe/Rome.
 * @param at   The instant.
 * @return The offset in minutes.
 */
export function utcOffsetMinutes(zone: string, at: Date): number {
	const parts = new Intl.DateTimeFormat('en-US', {
		timeZone: zone,
		hourCycle: 'h23',
		year: 'numeric',
		month: 'numeric',
		day: 'numeric',
		hour: 'numeric',
		minute: 'numeric',
		second: 'numeric'
	}).formatToParts(at);
	const part = (type: Intl.DateTimeFormatPartTypes) =>
		Number(parts.find((p) => p.type === type)?.value ?? 0);
	const wall = Date.UTC(
		part('year'),
		part('month') - 1,
		part('day'),
		part('hour'),
		part('minute'),
		part('second')
	);
	const instant = at.getTime() - at.getMilliseconds();
	return Math.round((wall - instant) / 60000);
}

/**
 * Whether two time zones keep the same UTC offset at an instant.
 *
 * @param zoneA An IANA time zone.
 * @param zoneB Another one.
 * @param at    The instant.
 * @return True when their clocks read the same time then.
 */
export function sameUtcOffset(zoneA: string, zoneB: string, at: Date): boolean {
	return utcOffsetMinutes(zoneA, at) === utcOffsetMinutes(zoneB, at);
}
