import type { Lang } from '#lib/i18n.ts';

const EMAIL = 'bW9jLmVubmV4ZW5Ab2xvY2lu';
const PHONE = 'ODI0NiAxMTMgNjQzIDkzKw==';
const BORN = 'NzEtNjAtOTk5MQ==';

export interface ContactDetails {
	email: string;
	phone: string;
	/** The date of birth, written out in the page's language. */
	born: string;
}

/**
 * Encode a detail: base64 of its UTF-8 text reversed.
 *
 * @param text The plain detail.
 * @return Its code.
 */
export function encodeDetail(text: string): string {
	const bytes = new TextEncoder().encode([...text].reverse().join(''));
	return btoa(String.fromCharCode(...bytes));
}

/**
 * Decode a detail encoded by encodeDetail.
 *
 * @param code The code.
 * @return The plain detail.
 */
export function decodeDetail(code: string): string {
	const bytes = Uint8Array.from(atob(code), (c) => c.charCodeAt(0));
	return [...new TextDecoder().decode(bytes)].reverse().join('');
}

/** The owner's email address, for an action that uses it. */
export function contactEmail(): string {
	return decodeDetail(EMAIL);
}

/**
 * The owner's contact details, the date of birth in the given language.
 *
 * @param lang The page's language.
 * @return The decoded details.
 */
export function contactDetails(lang: Lang): ContactDetails {
	const born = new Date(`${decodeDetail(BORN)}T00:00:00Z`);
	return {
		email: contactEmail(),
		phone: decodeDetail(PHONE),
		born: new Intl.DateTimeFormat(lang === 'it' ? 'it-IT' : 'en-US', {
			dateStyle: 'long',
			timeZone: 'UTC'
		}).format(born)
	};
}
