import { contactDetails } from '#lib/contact.ts';
import type { RequestHandler } from './$types';

export const prerender = true;

/** @return The owner's vCard, the target of the QR code on the printed card. */
export const GET: RequestHandler = () => {
	const { email, phone } = contactDetails('en');
	const card = [
		'BEGIN:VCARD',
		'VERSION:3.0',
		'FN:Nicolò Plebani',
		'N:Plebani;Nicolò;;;',
		'TITLE:Software Architect',
		`EMAIL;TYPE=INTERNET:${email}`,
		`TEL;TYPE=CELL:${phone.replace(/\s/g, '')}`,
		'URL:https://nexenne.com',
		'ADR;TYPE=WORK:;;;Bergamo;;;Italy',
		'END:VCARD',
		''
	].join('\n');
	return new Response(card, { headers: { 'Content-Type': 'text/vcard; charset=utf-8' } });
};
