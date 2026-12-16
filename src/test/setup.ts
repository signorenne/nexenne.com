// Unit tests run without the root layout's load, which registers the page's
// language in the app, so both languages are registered here before each file.
import { registerDict } from '#lib/i18n.ts';
import { DICT } from '#lib/i18n/dict.ts';

registerDict('en', DICT.en);
registerDict('it', DICT.it);
