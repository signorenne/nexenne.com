export interface SocialLink {
	key: 'github' | 'website';
	href: string;
	handle: string;
}

export const SITE_URL = 'https://nexenne.com';
export const DEFAULT_OG_IMAGE = '/og-default.png';

export const SITE = {
	name: 'Nicolò Plebani',
	short: 'NP',
	owner: 'Nicolò',
	revision: __APP_VERSION__,
	commit: __GIT_COMMIT_HASH__,
	// Date of the last commit (build-time), so it always reflects the real update.
	updated: __GIT_COMMIT_DATE__,
	nowUpdated: '2026-11-28',
	role: 'Software Architect',
	location: 'Bergamo, Italy · remote',
	socials: [
		{ key: 'github', href: 'https://github.com/signorenne', handle: '@signorenne' },
		{ key: 'website', href: 'https://nexenne.com', handle: 'nexenne.com' }
	] satisfies SocialLink[],
	stack: [
		'C',
		'C++',
		'Qt',
		'QML',
		'LVGL',
		'Kotlin',
		'Jetpack Compose',
		'SvelteKit',
		'TypeScript',
		'Java',
		'Python',
		'Bash',
		'ESP32',
		'ESP-IDF',
		'FreeRTOS',
		'NimBLE',
		'BLE',
		'CAN',
		'GPIO',
		'UART · I²C · SPI',
		'TCP/IP',
		'MQTT',
		'GDB',
		'CMake',
		'Conan',
		'Doctest',
		'Gradle',
		'SDL',
		'MySQL'
	]
};

export interface SidemapRoute {
	id: string;
	code: string;
	labelKey: string;
	hex: string;
	descriptionKey: string;
}

export const SIDEMAP_ROUTES: SidemapRoute[] = [
	{
		id: 'home',
		code: '00',
		labelKey: 'sidemap.home',
		hex: '0x00',
		descriptionKey: 'meta.description'
	},
	{
		id: 'work',
		code: '01',
		labelKey: 'sidemap.work',
		hex: '0x1A',
		descriptionKey: 'meta.description.work'
	},
	{
		id: 'services',
		code: '02',
		labelKey: 'sidemap.services',
		hex: '0x2C',
		descriptionKey: 'meta.description.services'
	},
	{
		id: 'about',
		code: '03',
		labelKey: 'sidemap.about',
		hex: '0x3E',
		descriptionKey: 'meta.description.about'
	},
	{
		id: 'resume',
		code: '04',
		labelKey: 'sidemap.resume',
		hex: '0x3F',
		descriptionKey: 'meta.description.resume'
	},
	{
		id: 'blog',
		code: '05',
		labelKey: 'sidemap.blog',
		hex: '0x4F',
		descriptionKey: 'meta.description.blog'
	},
	{
		id: 'now',
		code: '06',
		labelKey: 'sidemap.now',
		hex: '0x6A',
		descriptionKey: 'meta.description.now'
	},
	{ id: 'uses', code: '07', labelKey: 'sidemap.uses', hex: '0x7B', descriptionKey: 'uses.lede' },
	{
		id: 'contact',
		code: '08',
		labelKey: 'sidemap.contact',
		hex: '0x8C',
		descriptionKey: 'meta.description.contact'
	},
	{
		id: 'brand',
		code: '09',
		labelKey: 'sidemap.brand',
		hex: '0x9D',
		descriptionKey: 'meta.description.brand'
	},
	{
		id: 'terminal',
		code: '10',
		labelKey: 'sidemap.terminal',
		hex: '0xA7',
		descriptionKey: 'meta.description.terminal'
	},
	{
		id: 'colophon',
		code: '11',
		labelKey: 'sidemap.colophon',
		hex: '0xAE',
		descriptionKey: 'colophon.lede'
	}
];

/**
 * The copy key of a page's meta description.
 *
 * @param route The page's route id, as the root layout derives it.
 * @return The route's own key, or the site default for a page outside the table.
 */
export function descriptionKeyFor(route: string): string {
	return SIDEMAP_ROUTES.find((r) => r.id === route)?.descriptionKey ?? 'meta.description';
}

/**
 * The document title of a page: "<page> · nexenne", the page in its own case,
 * except the resume pages, titled "<owner name> · <page>" so a saved PDF is
 * named after him.
 */
export function documentTitleFor(route: string, pageTitle: string): string {
	if (route === 'resume') return `${SITE.name} · ${pageTitle}`;
	return pageTitle ? `${pageTitle} · nexenne` : 'nexenne';
}
