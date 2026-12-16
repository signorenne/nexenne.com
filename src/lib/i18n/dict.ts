import type { Dict, Lang } from '#lib/i18n.ts';
import en from './en.ts';
import it from './it.ts';

/** Both dictionaries, for server code and tests: the client loads one language at a time. */
export const DICT: Record<Lang, Dict> = { en, it };
