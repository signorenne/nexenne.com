<script lang="ts">
	/**
	 * Root layout: the shared shell around every page (nav, side map, footer,
	 * tools).
	 *
	 * It also wires three cross-cutting systems, each documented at its source:
	 * - Language: the lang store is set from the route param. See src/lib/paths.ts
	 *   and src/hooks.server.ts for the rest of the bilingual routing.
	 * - In-page search highlight: reads ?q= on navigation and calls
	 *   src/lib/highlight.ts. The term comes from the command palette.
	 * - View Transitions and the JSON-LD head metadata for SEO.
	 */
	import '../app.css';
	import { onMount } from 'svelte';
	import { browser } from '$app/env';
	import { page } from '$app/state';
	import { afterNavigate } from '$app/navigation';
	import { highlightIn, clearHighlights } from '#lib/highlight.ts';
	import { isSameDocumentUpdate } from '#lib/navigation.ts';
	import SideMap from '#lib/components/SideMap.svelte';
	import Nav from '#lib/components/Nav.svelte';
	import Footer from '#lib/components/Footer.svelte';
	import PageStamp from '#lib/components/PageStamp.svelte';
	import CommandPalette from '#lib/components/CommandPalette.svelte';
	import LeaderMenu from '#lib/components/LeaderMenu.svelte';
	import CursorDot from '#lib/components/CursorDot.svelte';
	import PageTransition from '#lib/components/PageTransition.svelte';
	import BackToTop from '#lib/components/BackToTop.svelte';
	import Tweaks from '#lib/components/Tweaks.svelte';
	import NavGuide from '#lib/components/NavGuide.svelte';
	import ResizeHud from '#lib/components/ResizeHud.svelte';
	import LangSuggest from '#lib/components/LangSuggest.svelte';
	import Toaster from '#lib/components/Toaster.svelte';
	import { get } from 'svelte/store';
	import { cycleTheme } from '#lib/tweaks.ts';
	import { lang, t } from '#lib/i18n.ts';
	import { showToast } from '#lib/stores/toast.ts';
	import { transitionVisible } from '#lib/stores/pageFlash.ts';
	import { armReveal } from '#lib/stores/contact.ts';
	import { markHydrated } from '#lib/content/article-body.ts';
	import { contactEmail } from '#lib/contact.ts';
	import { tagPageDescription } from '#lib/content/tags.ts';
	import { absoluteUrl, langFromPath, stripLang } from '#lib/paths.ts';
	import { BASE_PATH } from '#lib/base-path.ts';
	import {
		SITE,
		SITE_URL,
		DEFAULT_OG_IMAGE,
		descriptionKeyFor,
		documentTitleFor
	} from '#lib/data.ts';
	interface Props {
		children?: import('svelte').Snippet;
	}

	let { children }: Props = $props();

	let paletteOpen = $state(false);
	let leaderOpen = $state(false);

	function derivePageRoute(parts: string[]): string {
		if (parts.length === 0 || parts[0] === '') return 'home';
		const seg = parts[0];
		if (seg === 'work' && parts.length > 1) return 'case';
		if (seg === 'blog' && parts[1] === 'tag') return 'tag';
		if (seg === 'blog' && parts.length > 1) return 'post';
		if (seg === '404') return 'notfound';
		return seg;
	}

	const SECTION_KEY: Record<string, string> = {
		home: 'title.home',
		work: 'sidemap.work',
		case: 'sidemap.case',
		blog: 'sidemap.blog',
		post: 'sidemap.post',
		tag: 'sidemap.blog',
		services: 'sidemap.services',
		about: 'sidemap.about',
		resume: 'sidemap.resume',
		now: 'sidemap.now',
		uses: 'sidemap.uses',
		contact: 'sidemap.contact',
		brand: 'sidemap.brand',
		card: 'sidemap.brand',
		terminal: 'sidemap.terminal',
		colophon: 'footer.colophon',
		notfound: 'title.notfound'
	};

	function copyEmail() {
		try {
			navigator.clipboard?.writeText(contactEmail());
			showToast(get(t)('toast.email'), { tone: 'success' });
		} catch {
			showToast(get(t)('toast.copyfail'), { tone: 'error' });
		}
	}

	function onKey(e: KeyboardEvent) {
		const meta = e.metaKey || e.ctrlKey;
		if (meta && e.key.toLowerCase() === 'k') {
			e.preventDefault();
			paletteOpen = !paletteOpen;
			return;
		}
		if (meta && e.key.toLowerCase() === 'j') {
			e.preventDefault();
			cycleTheme();
			return;
		}
		if (meta && e.key.toLowerCase() === 'e') {
			e.preventDefault();
			copyEmail();
			return;
		}
	}

	let mainEl: HTMLElement | undefined = $state();
	let disarm: (() => void) | null = null;

	// Remove the search highlight and drop `?q=` from the URL so it won't reapply.
	function dismissHighlight() {
		clearHighlights();
		if (disarm) {
			disarm();
			disarm = null;
		}
		const url = new URL(location.href);
		if (url.searchParams.has('q')) {
			url.searchParams.delete('q');
			history.replaceState(history.state, '', url.pathname + url.search + url.hash);
		}
	}

	// Once a highlight is shown, clear it on the first real interaction (Esc,
	// click, wheel, or touch). A programmatic smooth-scroll fires none of these,
	// so the highlight will not dismiss itself or linger forever.
	function armDismiss() {
		if (disarm) disarm();
		const onKeydown = (e: KeyboardEvent) => {
			if (e.key === 'Escape') dismissHighlight();
		};
		const onInteract = () => dismissHighlight();
		window.addEventListener('keydown', onKeydown);
		window.addEventListener('pointerdown', onInteract);
		window.addEventListener('wheel', onInteract, { passive: true });
		window.addEventListener('touchstart', onInteract, { passive: true });
		disarm = () => {
			window.removeEventListener('keydown', onKeydown);
			window.removeEventListener('pointerdown', onInteract);
			window.removeEventListener('wheel', onInteract);
			window.removeEventListener('touchstart', onInteract);
		};
	}

	// Highlight + scroll to a `?q=` term anywhere on the page (deep-link from
	// the command palette search). searchParams is read on the client only.
	function runHighlight() {
		if (!browser) return;
		if (disarm) {
			disarm();
			disarm = null;
		}
		clearHighlights();
		const q = new URLSearchParams(location.search).get('q') ?? '';
		if (!q) return;
		requestAnimationFrame(() => {
			if (highlightIn(mainEl, q)) armDismiss();
		});
	}

	afterNavigate((nav) => {
		if (!isSameDocumentUpdate(nav)) runHighlight();
	});

	onMount(() => {
		markHydrated();
		runHighlight();
		window.addEventListener('keydown', onKey);
		const disarmReveal = armReveal(window);
		return () => {
			window.removeEventListener('keydown', onKey);
			disarmReveal();
			if (disarm) disarm();
		};
	});
	// The URL is the source of truth for language: `/` is English, `/it/` is Italian.
	// Derive it from the pathname (not just the route param) so it's also correct
	// on the 404 fallback, where no route matched and page.params.lang is absent;
	// otherwise an unknown /it/… URL would render the error page in English.
	lang.set(langFromPath(page.url.pathname));
	$effect.pre(() => {
		lang.set(langFromPath(page.url.pathname));
	});
	let pathParts = $derived(
		stripLang(page.url.pathname)
			.replace(/^\/+|\/+$/g, '')
			.split('/')
	);
	let route = $derived(derivePageRoute(pathParts));
	let slug = $derived(pathParts.length >= 2 ? pathParts[1] : null);
	let pageTitle = $derived(
		(() => {
			if (route === 'post' && slug) {
				const meta = page.data.post;
				if (meta) return meta.title;
			}
			if (route === 'case' && slug) {
				const meta = page.data.caseStudy;
				if (meta) return meta.title;
			}
			if (route === 'tag' && page.data.tag)
				return $t('tag.title').replace('{tag}', page.data.tag.name);
			if (route === 'resume' && slug === 'ats') return $t('title.resume.ats');
			const key = SECTION_KEY[route];
			return key ? $t(key) : '';
		})()
	);
	let documentTitle = $derived(documentTitleFor(route, pageTitle));
	let pageDescription = $derived(
		(() => {
			if (route === 'post' && slug) {
				const meta = page.data.post;
				if (meta?.desc) return meta.desc;
			}
			if (route === 'case' && slug) {
				const meta = page.data.caseStudy;
				if (meta?.summary) return meta.summary;
			}
			if (route === 'tag' && page.data.tag) {
				const { name, posts } = page.data.tag;
				return tagPageDescription(
					$t,
					name,
					posts.map((p) => p.title)
				);
			}
			// Localized fallback so Italian pages get an Italian description, not the
			// English blurb (a mixed-language signal that weakens IT search relevance).
			return $t(descriptionKeyFor(route));
		})()
	);
	let pageImage = $derived(
		(() => {
			// Articles and case studies get a branded OG card in the page's language.
			if ((route === 'post' || route === 'case') && slug)
				return absoluteUrl(`/og/${slug}.png`, $lang);
			return DEFAULT_OG_IMAGE;
		})()
	);
	const siteRoot = `${SITE_URL}${BASE_PATH}`;
	let canonicalUrl = $derived(`${SITE_URL}${page.url.pathname}`);
	let absoluteImage = $derived(
		pageImage.startsWith('http') ? pageImage : `${siteRoot}${pageImage}`
	);
	let ogType = $derived(route === 'post' ? 'article' : 'website');
	// hreflang alternates: every page exists in both languages (English at the
	// root, Italian under /it/). x-default points at the English (canonical) URL.
	let altEnUrl = $derived(absoluteUrl(stripLang(page.url.pathname), 'en'));
	let altItUrl = $derived(absoluteUrl(stripLang(page.url.pathname), 'it'));
	// schema.org graph: Person + WebSite always; plus BlogPosting/CreativeWork +
	// BreadcrumbList on article/case pages for richer search results.
	let jsonLd = $derived(
		JSON.stringify({
			'@context': 'https://schema.org',
			'@graph': (() => {
				const locale = $lang === 'it' ? 'it-IT' : 'en-US';
				const blurb = $t('meta.description');
				const personRef = { '@id': `${siteRoot}/#person` };
				const graph: Record<string, unknown>[] = [
					{
						'@type': 'Person',
						...personRef,
						name: SITE.name,
						url: siteRoot,
						jobTitle: SITE.role,
						image: `${siteRoot}${DEFAULT_OG_IMAGE}`,
						address: SITE.location.split(' · ')[0],
						sameAs: SITE.socials.filter((s) => s.href.startsWith('http')).map((s) => s.href)
					},
					{
						'@type': 'WebSite',
						'@id': `${siteRoot}/#website`,
						url: siteRoot,
						name: 'nexenne',
						description: blurb,
						inLanguage: locale,
						publisher: personRef
					}
				];

				const crumbs = (items: [string, string][]) => ({
					'@type': 'BreadcrumbList',
					itemListElement: items.map(([name, item], i) => ({
						'@type': 'ListItem',
						position: i + 1,
						name,
						item
					}))
				});

				if (route === 'post' && slug) {
					const m = page.data.post;
					if (m) {
						graph.push({
							'@type': 'BlogPosting',
							'@id': `${canonicalUrl}#article`,
							headline: m.title,
							description: m.desc || blurb,
							datePublished: m.date,
							dateModified: m.lastmod || m.date,
							image: absoluteImage,
							url: canonicalUrl,
							mainEntityOfPage: canonicalUrl,
							inLanguage: locale,
							author: personRef,
							publisher: personRef,
							...(m.tags.length ? { keywords: m.tags.join(', ') } : {}),
							...(m.series ? { isPartOf: { '@type': 'CreativeWorkSeries', name: m.series } } : {})
						});
						graph.push(
							crumbs([
								[$t('sidemap.home'), absoluteUrl('/', $lang)],
								[$t('sidemap.blog'), absoluteUrl('/blog/', $lang)],
								[m.title, canonicalUrl]
							])
						);
					}
				} else if (route === 'case' && slug) {
					const m = page.data.caseStudy;
					if (m) {
						graph.push({
							'@type': 'CreativeWork',
							'@id': `${canonicalUrl}#work`,
							name: m.title,
							description: m.summary || blurb,
							image: absoluteImage,
							url: canonicalUrl,
							inLanguage: locale,
							author: personRef,
							...(m.tags.length ? { keywords: m.tags.join(', ') } : {})
						});
						graph.push(
							crumbs([
								[$t('sidemap.home'), absoluteUrl('/', $lang)],
								[$t('sidemap.work'), absoluteUrl('/work/', $lang)],
								[m.title, canonicalUrl]
							])
						);
					}
				} else if (route === 'tag') {
					const m = page.data.tag;
					if (m) {
						graph.push({
							'@type': 'CollectionPage',
							'@id': `${canonicalUrl}#collection`,
							name: pageTitle,
							description: pageDescription,
							url: canonicalUrl,
							inLanguage: locale,
							isPartOf: { '@id': `${siteRoot}/#website` },
							mainEntity: {
								'@type': 'ItemList',
								itemListElement: m.posts.map((p, i) => ({
									'@type': 'ListItem',
									position: i + 1,
									url: absoluteUrl(`/blog/${p.slug}/`, $lang),
									name: p.title
								}))
							}
						});
						graph.push(
							crumbs([
								[$t('sidemap.home'), absoluteUrl('/', $lang)],
								[$t('sidemap.blog'), absoluteUrl('/blog/', $lang)],
								[pageTitle, canonicalUrl]
							])
						);
					}
				}
				return graph;
			})()
		}).replace(/</g, '\\u003c')
	);
</script>

<svelte:head>
	<title>{documentTitle}</title>
	<meta name="description" content={pageDescription} />
	<link rel="canonical" href={canonicalUrl} />
	{#if route !== 'notfound' && !page.error}
		<link rel="alternate" hreflang="en" href={altEnUrl} />
		<link rel="alternate" hreflang="it" href={altItUrl} />
		<link rel="alternate" hreflang="x-default" href={altEnUrl} />
	{/if}
	<link
		rel="alternate"
		type="application/rss+xml"
		title="nexenne"
		href={absoluteUrl('/feed.xml', $lang)}
	/>
	<meta property="og:type" content={ogType} />
	<meta property="og:site_name" content="nexenne" />
	<meta property="og:title" content={documentTitle} />
	<meta property="og:description" content={pageDescription} />
	<meta property="og:url" content={canonicalUrl} />
	<meta property="og:image" content={absoluteImage} />
	<meta property="og:locale" content={$lang === 'it' ? 'it_IT' : 'en_US'} />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content={documentTitle} />
	<meta name="twitter:description" content={pageDescription} />
	<meta name="twitter:image" content={absoluteImage} />
	{@html `<script type="application/ld+json">${jsonLd}</` + `script>`}
</svelte:head>

<CursorDot />
<PageTransition />
<BackToTop />
<a href="#main-content" class="skip-link">{$t('a11y.skip')}</a>
<!-- Inert while the transition overlay covers the screen: the overlay already
     takes every click, and this takes the keyboard and the screen reader with
     it, so a covered page cannot be tabbed into or activated. Written as
     `|| undefined` so the attribute is absent rather than inert="false", which
     would make the app inert for good. -->
<div class="app" data-page={route} inert={$transitionVisible || undefined}>
	<SideMap />
	<Nav onOpenPalette={() => (paletteOpen = true)} />

	<main id="main-content" data-page={route} bind:this={mainEl}>
		<PageStamp {route} />
		{@render children?.()}
	</main>

	<Footer />
	<CommandPalette open={paletteOpen} onClose={() => (paletteOpen = false)} />

	<LeaderMenu bind:open={leaderOpen} {paletteOpen} onOpenPalette={() => (paletteOpen = true)} />

	<Tweaks />
	<NavGuide />
	<ResizeHud />
	<LangSuggest />
	<Toaster />
</div>
