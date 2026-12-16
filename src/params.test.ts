import { describe, it, expect } from 'vitest';
import { params } from './params.ts';

// defineParams turns each matcher into a Standard Schema: validate returns
// { value } for a segment the route accepts and { issues } for one it does not.
const lang = (segment: string) => params.lang['~standard'].validate(segment);

describe('lang param matcher', () => {
	it('matches only the it prefix', () => {
		expect(lang('it')).toEqual({ value: 'it' });
	});
	it('does not match en (English lives at the root, no prefix)', () => {
		expect(lang('en')).toHaveProperty('issues');
	});
	it('does not match real page segments', () => {
		for (const seg of ['about', 'work', 'blog', 'services', 'italy', '']) {
			expect(lang(seg), seg).toHaveProperty('issues');
		}
	});
});
