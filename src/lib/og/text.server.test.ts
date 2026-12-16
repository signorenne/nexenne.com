import { describe, expect, it } from 'vitest';
import { cardText } from '#lib/og/text.server.ts';

describe('cardText', { timeout: 30_000 }, () => {
	it('gives an article the title and kicker of each language', () => {
		expect(cardText('bluetooth_low_energy_esp32', 'en')).toEqual({
			title: 'Bluetooth Low Energy on ESP32: GATT, security, privacy, and design parameters',
			kicker: 'Article'
		});
		expect(cardText('bluetooth_low_energy_esp32', 'it')).toEqual({
			title: 'Bluetooth Low Energy su ESP32: GATT, sicurezza, privacy e parametri di progetto',
			kicker: 'Articolo'
		});
	});

	it('gives a case study its client line in each language as the kicker', () => {
		expect(cardText('codex-micro', 'en')).toEqual({
			title: 'Codex Micro · firmware and product UX',
			kicker: 'Work Louder · public collaboration with OpenAI'
		});
		expect(cardText('codex-micro', 'it')?.kicker).toBe(
			'Work Louder · collaborazione pubblica con OpenAI'
		);
	});

	it('has no card for an unknown slug', () => {
		expect(cardText('no-such-slug', 'en')).toBeUndefined();
	});
});
