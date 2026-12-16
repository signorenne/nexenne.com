import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

// docs/styling.org: a reusable component keeps the CSS only it uses, and nothing
// outside it styles or writes its classes; a page that needs another look passes
// a prop or variant the component defines. A name also covers its modifiers
// (page-title--post). Rules that reach a component through element or attribute
// selectors alone are not caught here.
const OWNED: Record<string, string[]> = {
	'src/lib/components/Eyebrow.svelte': [
		'eyebrow',
		'eyebrow-lg',
		'eyebrow-sm',
		'phone-box',
		'phone-hidden'
	],
	'src/lib/components/PageHeader.svelte': ['page-title', 'with-eyebrow'],
	'src/lib/components/SectionHead.svelte': ['section-head'],
	'src/lib/components/Button.svelte': ['btn', 'arrow'],
	'src/lib/components/Chip.svelte': ['chip'],
	'src/lib/components/PostRow.svelte': ['post-row'],
	'src/lib/components/PageTransition.svelte': [
		'page-transition',
		'pt-scrim',
		'pt-grid',
		'pt-stage',
		'pt-ring',
		'pt-cube',
		'pt-readout',
		'pt-frame',
		'pt-k',
		'pt-v',
		'pt-hex',
		'pt-sep',
		'pt-target',
		'pt-bar',
		'pt-bar-fill',
		'pt-corner'
	],
	'src/lib/components/Nav.svelte': [
		'nav',
		'nav-inner',
		'nav-context',
		'nav-tools',
		'nav-burger',
		'brand-block',
		'brand-studio',
		'brand-tag',
		'brand-wordmark',
		'ctx-col',
		'ctx-frame',
		'ctx-k',
		'ctx-path',
		'ctx-row',
		'ctx-sep',
		'ctx-tz',
		'ctx-v',
		'k-plus',
		'k-trigger',
		'lang-btn',
		'theme-btn',
		'pulse'
	],
	'src/lib/components/PageStamp.svelte': ['page-stamp', 'ps-k', 'ps-row', 'ps-v'],
	'src/lib/components/SideMap.svelte': [
		'sidemap',
		'sidemap-backdrop',
		'sm-body',
		'sm-code',
		'sm-foot',
		'sm-head',
		'sm-label',
		'sm-label-num',
		'sm-line',
		'sm-mark',
		'sm-meta',
		'sm-node',
		'sm-node-inner',
		'sm-progress',
		'sm-station',
		'sm-tick'
	],
	'src/lib/components/Footer.svelte': [
		'brand',
		'brand-mark',
		'foot',
		'foot-bottom',
		'foot-channels',
		'foot-cols',
		'foot-inner'
	],
	'src/lib/components/CommandPalette.svelte': [
		'cmd-footer',
		'cmd-group-title',
		'cmd-input',
		'cmd-item',
		'cmd-label',
		'cmd-list',
		'cmd-main',
		'cmd-overlay',
		'cmd-panel',
		'cmd-snippet'
	],
	'src/lib/components/LeaderMenu.svelte': [
		'leader-crumb',
		'leader-glyph',
		'leader-grid',
		'leader-head',
		'leader-item',
		'leader-key',
		'leader-label',
		'leader-more',
		'leader-overlay',
		'leader-panel',
		'leader-sep',
		'leader-tip'
	],
	'src/lib/components/Tweaks.svelte': [
		'tweaks-fab',
		'tweaks-panel',
		'tw-chip',
		'tw-close',
		'tw-col',
		'tw-foot',
		'tw-head',
		'tw-hint',
		'tw-label',
		'tw-row',
		'tw-row-item',
		'tw-section',
		'tw-swatch',
		'tw-swatch-ring',
		'tw-toggle',
		'tw-toggle-knob',
		'tw-toggle-track'
	],
	'src/lib/components/BackToTop.svelte': ['totop-fab'],
	'src/lib/components/Hero.svelte': [
		'hero',
		'hero-attribution',
		'hero-cta',
		'hero-decor',
		'hero-display',
		'hero-iam',
		'hero-left',
		'hero-meta',
		'hero-motto',
		'hero-pro',
		'hero-right',
		'hero-tags',
		'accent-word',
		'decor-char',
		'decor-portal',
		'iam-pre',
		'status-pill',
		'telemetry'
	],
	'src/lib/components/OrbitConstellation.svelte': [
		'constel-bg',
		'constel-core',
		'constel-frame',
		'constel-label',
		'constel-readout',
		'constel-ring',
		'constel-stage'
	],
	'src/lib/components/GlitchRotator.svelte': [
		'glitch',
		'glitch-b',
		'glitch-caret',
		'glitch-main',
		'glitch-r'
	],
	'src/lib/components/ArticleNav.svelte': [
		'article-nav',
		'article-nav-slot',
		'an-body',
		'an-head',
		'an-label',
		'an-line',
		'an-mark',
		'an-mark-glyph',
		'an-node',
		'an-node-inner',
		'an-pct',
		'an-progress',
		'an-share',
		'an-share-icon',
		'an-share-label',
		'an-shell',
		'an-station',
		'an-title'
	],
	'src/lib/components/Marquee.svelte': ['marquee', 'marquee-item', 'marquee-track'],
	'src/lib/components/LoadingCube.svelte': ['loading-cube'],
	'src/lib/components/LogoMark.svelte': ['logo-mark'],
	'src/lib/components/ModKey.svelte': ['mod-cmd', 'mod-ctrl'],
	'src/lib/components/Toaster.svelte': ['toaster'],
	'src/lib/components/LangSuggest.svelte': ['langsuggest'],
	'src/lib/components/ResizeHud.svelte': ['resize-hud'],
	'src/lib/components/NavGuide.svelte': ['guide-fab', 'guide-panel'],
	'src/lib/components/StatusPage.svelte': [
		'notfound',
		'notfound-orb',
		'notfound-title',
		'notfound-lede',
		'notfound-actions',
		'big',
		'kbd',
		'core-orb-mark',
		'core-orb-dots'
	],
	'src/lib/components/MatrixRain.svelte': ['terminal-rain'],
	'src/routes/[[lang=lang]]/terminal/+page.svelte': [
		'terminal-bar',
		'terminal-bar-actions',
		'terminal-box',
		'terminal-box-head',
		'terminal-controller',
		'terminal-dpad',
		'terminal-form',
		'terminal-grid',
		'terminal-keys',
		'terminal-line',
		'terminal-line-prompt',
		'terminal-log',
		'terminal-note',
		'terminal-prompt',
		'terminal-prompt-full',
		'terminal-prompt-short',
		'terminal-section',
		'terminal-session',
		'terminal-shell',
		'terminal-shortcut-desc',
		'terminal-shortcut-name',
		'terminal-shortcuts',
		'terminal-side',
		'terminal-status',
		'terminal-status-dot',
		'terminal-status-meta',
		'terminal-statusbar',
		'terminal-submit'
	],
	'src/routes/[[lang=lang]]/resume/+page.svelte': [
		'cv-body',
		'cv-brief',
		'cv-brief-date',
		'cv-brief-head',
		'cv-brief-org',
		'cv-contact',
		'cv-edu',
		'cv-edu-date',
		'cv-edu-degree',
		'cv-edu-school',
		'cv-event',
		'cv-event-head',
		'cv-event-lede',
		'cv-event-link',
		'cv-event-meta',
		'cv-event-org',
		'cv-event-title',
		'cv-foot',
		'cv-h',
		'cv-header',
		'cv-hobbies',
		'cv-ic',
		'cv-langs',
		'cv-list',
		'cv-mascotte',
		'cv-motto',
		'cv-motto-accent',
		'cv-motto-mark',
		'cv-name',
		'cv-photo',
		'cv-profile',
		'cv-role',
		'cv-section',
		'cv-sheet',
		'cv-skill',
		'cv-skill-title',
		'cv-sub',
		'cv-tag',
		'cv-tags',
		'cv-writing'
	],
	'src/routes/[[lang=lang]]/resume/ats/+page.svelte': [
		'ats-consent',
		'ats-contact',
		'ats-doc',
		'ats-meta',
		'ats-name',
		'ats-org',
		'ats-page',
		'ats-role',
		'ats-tools'
	],
	'src/routes/[[lang=lang]]/work/[slug]/+page.svelte': [
		'case-body-grid',
		'case-cover',
		'case-next',
		'case-next-link',
		'cc-readout',
		'case-body'
	],
	'src/routes/[[lang=lang]]/blog/[slug]/+page.svelte': [
		'divider',
		'post-cover',
		'post-foot-grid',
		'post-tags',
		'post-body'
	],
	'src/routes/[[lang=lang]]/+page.svelte': ['home-cta-grid', 'stats', 'stat', 'unit'],
	'src/routes/[[lang=lang]]/about/+page.svelte': ['about-grid', 'chip-cloud', 'cta-actions'],
	'src/routes/[[lang=lang]]/contact/+page.svelte': [
		'contact-grid',
		'form',
		'field',
		'form-submit-row',
		'row-2'
	],
	'src/lib/components/TagFilter.svelte': [
		'blog-filter',
		'bf-search',
		'bf-search-icon',
		'bf-clear',
		'bf-tags',
		'bf-tag',
		'bf-count'
	]
};

function files(dir: string, ext: RegExp): string[] {
	return readdirSync(dir, { recursive: true, encoding: 'utf8' })
		.filter((entry) => ext.test(entry))
		.map((entry) => relative(process.cwd(), join(dir, entry)));
}

const withoutComments = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '');

function stylesheets(): { file: string; css: string }[] {
	const global = files('src', /\.css$/).map((file) => ({ file, css: readFileSync(file, 'utf8') }));
	const blocks = files('src', /\.svelte$/).flatMap((file) =>
		[...readFileSync(file, 'utf8').matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(([, css]) => ({
			file,
			css
		}))
	);
	return [...global, ...blocks].map(({ file, css }) => ({ file, css: withoutComments(css) }));
}

const selectors = (css: string) => [...css.matchAll(/([^{}]+)\{/g)].map(([, s]) => s.trim());
const classRule = (name: string) => new RegExp(`\\.${name}(?:--[\\w-]+)?(?![\\w-])`);
const names = (selector: string, owned: string[]) =>
	owned.filter((name) => classRule(name).test(selector));
const writes = (classes: string[], name: string) =>
	classes.some((c) => c === name || c.startsWith(`${name}--`));

describe('classes a component owns', () => {
	it('are styled only in the component', () => {
		const offenders = stylesheets().flatMap(({ file, css }) => {
			const rules = selectors(css);
			return Object.entries(OWNED)
				.filter(([owner]) => owner !== file)
				.flatMap(([, owned]) =>
					rules
						.filter((selector) => names(selector, owned).length)
						.map((selector) => `${file}: ${selector.replace(/\s+/g, ' ')}`)
				);
		});
		expect(offenders).toEqual([]);
	});

	it('are written only by the component', () => {
		const sources = files('src', /\.(svelte|ts)$/).filter((file) => !file.endsWith('.test.ts'));
		const offenders = sources.flatMap((file) => {
			const markup = readFileSync(file, 'utf8').replace(/<style[^>]*>[\s\S]*?<\/style>/g, '');
			const classes = [
				...[...markup.matchAll(/\bclass="([^"]*)"/g)].flatMap(([, value]) => value.split(/\s+/)),
				...[...markup.matchAll(/\bclass=\{([^}]*)\}/g)].flatMap(([, expression]) =>
					[...expression.matchAll(/'([^']*)'|"([^"]*)"|`([^`$]*)/g)].flatMap((m) =>
						(m[1] ?? m[2] ?? m[3]).split(/\s+/)
					)
				),
				...[...markup.matchAll(/\bclass:([\w-]+)/g)].map(([, name]) => name)
			];
			return Object.entries(OWNED)
				.filter(([owner]) => owner !== file)
				.flatMap(([, owned]) => owned.filter((name) => writes(classes, name)))
				.map((name) => `${file}: ${name}`);
		});
		expect(offenders).toEqual([]);
	});

	it('are in the owner itself', () => {
		for (const [owner, owned] of Object.entries(OWNED)) {
			const source = readFileSync(owner, 'utf8');
			for (const name of owned) expect(source, `${owner} ${name}`).toMatch(classRule(name));
		}
	});
});
