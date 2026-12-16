/** The owner's details as tests expect them, built from parts so no file holds them whole. */
export const ownerEmail = ['nicolo', 'nexenne.com'].join('@');
export const ownerTel = ['+39', '346', '311', '6428'].join('');

/** The date of birth as the resume wrote it in each language. */
export const bornText = {
	en: ['June', '17,', '1999'].join(' '),
	it: ['17', 'giugno', '1999'].join(' ')
};

/** Every written form of the owner's email, phone and date of birth. */
export function detailForms(): string[] {
	const national = ownerTel.replace(/^\+39/, '');
	const spaced = [national.slice(0, 3), national.slice(3, 6), national.slice(6)].join(' ');
	return [
		ownerEmail,
		ownerTel,
		national,
		spaced,
		bornText.en,
		bornText.it,
		['1999', '06', '17'].join('-')
	];
}
