import { describe, expect, it, vi } from 'vitest';
import { get } from 'svelte/store';
import { contactDetails } from '#lib/contact.ts';

type Listener = (event: { isTrusted: boolean }) => void;
type Options = boolean | { capture?: boolean };

const captures = (options?: Options) =>
	typeof options === 'boolean' ? options : (options?.capture ?? false);

/**
 * A window stand-in that keeps listeners per type and capture flag, as a browser
 * does, and fires the capturing ones with a chosen trust.
 */
function fakeWindow() {
	const listeners = new Map<string, Listener>();
	return {
		addEventListener: (type: string, fn: Listener, options?: Options) =>
			listeners.set(`${type}:${captures(options)}`, fn),
		removeEventListener: (type: string, fn: Listener, options?: Options) => {
			const key = `${type}:${captures(options)}`;
			if (listeners.get(key) === fn) listeners.delete(key);
		},
		fire: (type: string, isTrusted: boolean) => listeners.get(`${type}:true`)?.({ isTrusted }),
		types: () => [...listeners.keys()].sort()
	};
}

/** A fresh store, so no test sees another's reveal. */
async function fresh() {
	vi.resetModules();
	const { lang } = await import('#lib/i18n.ts');
	const { armReveal, contact } = await import('#lib/stores/contact.ts');
	return { lang, armReveal, contact };
}

describe('the contact reveal', () => {
	it('holds nothing until a person interacts', async () => {
		const { armReveal, contact } = await fresh();
		const win = fakeWindow();
		armReveal(win as unknown as Window);
		expect(get(contact)).toBeNull();
		expect(win.types()).toEqual([
			'keydown:true',
			'pointerdown:true',
			'pointermove:true',
			'touchstart:true'
		]);
	});

	it('ignores an event a script dispatched', async () => {
		const { armReveal, contact } = await fresh();
		const win = fakeWindow();
		armReveal(win as unknown as Window);
		win.fire('pointermove', false);
		expect(get(contact)).toBeNull();
		expect(win.types()).toHaveLength(4);
	});

	it('reveals the details on the first trusted event and stops listening', async () => {
		const { armReveal, contact } = await fresh();
		const win = fakeWindow();
		armReveal(win as unknown as Window);
		win.fire('keydown', true);
		expect(get(contact)).toEqual(contactDetails('en'));
		expect(win.types()).toEqual([]);
	});

	it('follows the language once revealed', async () => {
		const { lang, armReveal, contact } = await fresh();
		const win = fakeWindow();
		armReveal(win as unknown as Window);
		win.fire('touchstart', true);
		lang.set('it');
		expect(get(contact)).toEqual(contactDetails('it'));
	});

	it('stops listening when disarmed', async () => {
		const { armReveal } = await fresh();
		const win = fakeWindow();
		const disarm = armReveal(win as unknown as Window);
		disarm();
		expect(win.types()).toEqual([]);
	});
});
