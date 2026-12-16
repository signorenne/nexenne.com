<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { SIDEMAP_ROUTES } from '#lib/data.ts';
	import { lhref, stripLang } from '#lib/paths.ts';
	import { t, lang } from '#lib/i18n.ts';
	import { theme, cycleTheme } from '#lib/tweaks.ts';
	import { mobileNavOpen } from '#lib/stores/mobileNav.ts';
	import ModKey from '#lib/components/ModKey.svelte';
	import Button from '#lib/components/Button.svelte';
	import { switchLanguage } from '#lib/stores/pageFlash.ts';
	import { sameUtcOffset } from '#lib/clock.ts';

	let { onOpenPalette }: { onOpenPalette?: () => void } = $props();

	function deriveRouteId(p: string[]): string {
		if (p.length === 0) return 'home';
		const seg = p[0];
		if (seg === 'work' && p.length > 1) return 'case';
		if (seg === 'blog' && p.length > 1) return 'post';
		return seg;
	}

	let bgmTime = $state('');
	let bgmDate = $state('');
	let bgmTz = $state('CET');
	let usrTime = $state('');
	let usrDate = $state('');
	let usrTz = $state('');
	let usrCity = $state('');
	// The visitor's clock shows only where it differs from Rome's; the prerendered
	// page, which has no visitor, shows Rome's alone.
	let youClock = $state(false);

	function formatZone(zone: string, now: Date) {
		const ps = new Intl.DateTimeFormat('en-GB', {
			timeZone: zone,
			hour: '2-digit',
			minute: '2-digit',
			second: '2-digit',
			hour12: false,
			timeZoneName: 'short'
		}).formatToParts(now);
		const hh = ps.find((x) => x.type === 'hour')?.value ?? '';
		const mm = ps.find((x) => x.type === 'minute')?.value ?? '';
		const ss = ps.find((x) => x.type === 'second')?.value ?? '';
		const tz = ps.find((x) => x.type === 'timeZoneName')?.value ?? '';

		const dps = new Intl.DateTimeFormat('en-GB', {
			timeZone: zone,
			year: 'numeric',
			month: '2-digit',
			day: '2-digit'
		}).formatToParts(now);
		const yy = dps.find((x) => x.type === 'year')?.value ?? '';
		const mo = dps.find((x) => x.type === 'month')?.value ?? '';
		const dd = dps.find((x) => x.type === 'day')?.value ?? '';

		return { time: `${hh}:${mm}:${ss}`, date: `${yy}-${mo}-${dd}`, tz };
	}

	function cityFromZone(zone: string): string {
		const part = zone.split('/').pop() ?? zone;
		return part.replace(/_/g, ' ').toUpperCase();
	}

	function tick() {
		try {
			const now = new Date();
			const bgm = formatZone('Europe/Rome', now);
			bgmTime = bgm.time;
			bgmDate = bgm.date;
			bgmTz = bgm.tz || 'CET';

			const localZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Rome';
			usrCity = cityFromZone(localZone);
			try {
				youClock = !sameUtcOffset('Europe/Rome', localZone, now);
			} catch {
				youClock = true;
			}

			const usr = formatZone(localZone, now);
			usrTime = usr.time;
			usrDate = usr.date;
			usrTz = usr.tz;
		} catch {
			bgmTime = bgmDate = '';
			usrTime = usrDate = '';
		}
	}

	// The header is sticky at the top; the mobile nav drawer (SideMap) needs to
	// start just below it so its contents aren't hidden behind the header. Publish
	// the live header height as --nav-h so the CSS can offset the drawer.
	let headerEl: HTMLElement | undefined = $state();

	onMount(() => {
		tick();

		const ms = 1000 - (Date.now() % 1000);
		let interval: ReturnType<typeof setInterval> | null = null;
		const boundary = setTimeout(() => {
			tick();
			interval = setInterval(tick, 1000);
		}, ms);

		// Publish the header height as --nav-h (used to offset the mobile drawer).
		// Measure in a rAF so layout has settled, and re-measure on every event that
		// can change it or leave a stale value: resize, orientation, font load, and
		// crucially when the page is restored from the bfcache (lock/unlock, tab
		// switch) where onMount does NOT run again. A wrong value here is what made
		// the drawer drift below/over the header after returning to the page.
		const setNavH = () => {
			requestAnimationFrame(() => {
				const h = headerEl?.offsetHeight ?? 0;
				if (h) document.documentElement.style.setProperty('--nav-h', `${h}px`);
			});
		};
		setNavH();

		const ro = new ResizeObserver(setNavH);
		if (headerEl) ro.observe(headerEl);

		const onVisible = () => {
			if (document.visibilityState === 'visible') setNavH();
		};
		window.addEventListener('resize', setNavH);
		window.addEventListener('orientationchange', setNavH);
		window.addEventListener('pageshow', setNavH);
		document.addEventListener('visibilitychange', onVisible);
		// Self-hosted fonts change the header height once they load.
		document.fonts?.ready?.then(setNavH).catch(() => {});

		// Always re-measure the instant the drawer opens, so its offset is correct
		// even if some earlier value went stale.
		const unsubNav = mobileNavOpen.subscribe((open) => {
			if (open) setNavH();
		});

		return () => {
			clearTimeout(boundary);
			if (interval) clearInterval(interval);
			ro.disconnect();
			window.removeEventListener('resize', setNavH);
			window.removeEventListener('orientationchange', setNavH);
			window.removeEventListener('pageshow', setNavH);
			document.removeEventListener('visibilitychange', onVisible);
			unsubNav();
		};
	});
	let parts = $derived(
		stripLang(page.url.pathname)
			.replace(/^\/+|\/+$/g, '')
			.split('/')
			.filter(Boolean)
	);
	let routePath = $derived(parts.length === 0 ? '/' : '/' + parts.join('/'));
	let routeId = $derived(deriveRouteId(parts));
	let frame = $derived(SIDEMAP_ROUTES.find((r) => r.id === routeId)?.hex ?? '0x??');
</script>

<header class="nav nav--slim" bind:this={headerEl}>
	<div class="nav-inner">
		<button
			class="nav-burger"
			onclick={() => mobileNavOpen.update((v) => !v)}
			aria-label={$t('a11y.navToggle')}
			aria-expanded={$mobileNavOpen}
			data-hover
		>
			<span aria-hidden="true"></span>
			<span aria-hidden="true"></span>
			<span aria-hidden="true"></span>
		</button>
		<a class="brand-block" href={$lhref('/')} data-hover aria-label={$t('a11y.home')}>
			<span class="brand-studio">nexenne</span>
			<span class="brand-wordmark">Nicolò · Plebani</span>
			<span class="brand-tag">{$t('topbar.tag')}</span>
		</a>

		<div class="nav-context" aria-hidden="true">
			<div class="ctx-col ctx-col--now">
				<span class="ctx-row">
					<span class="ctx-v ctx-path" title={routePath}>{routePath}</span>
					<span class="ctx-sep">·</span>
					<span class="ctx-v ctx-frame">{frame}</span>
				</span>
			</div>

			<div class="ctx-col ctx-col--clocks">
				<span class="ctx-row">
					<span class="ctx-k">{$t('nav.clock.italy')}</span>
					<span class="ctx-v ctx-date">{bgmDate}</span>
					<span class="ctx-sep">·</span>
					<span class="ctx-v">{bgmTime}</span>
					<span class="ctx-sep">·</span>
					<span class="ctx-v ctx-tz">{bgmTz}</span>
				</span>
				{#if youClock}
					<span class="ctx-row">
						<span class="ctx-k" title={usrCity}>{$t('nav.clock.you')}</span>
						<span class="ctx-v ctx-date">{usrDate}</span>
						<span class="ctx-sep">·</span>
						<span class="ctx-v">{usrTime}</span>
						<span class="ctx-sep">·</span>
						<span class="ctx-v ctx-tz">{usrTz}</span>
					</span>
				{/if}
			</div>
		</div>

		<div class="nav-tools">
			<Button variant="ghost" size="sm" href="/contact/" nowrap phone="hidden">
				<span class="pulse thread-pulse"></span>
				{$t('nav.thread')}
			</Button>
			<button class="k-trigger" onclick={() => onOpenPalette?.()} data-hover>
				<span>{$t('nav.search')}</span>
				<span class="k-keys">
					<kbd><ModKey /></kbd><span class="k-plus" aria-hidden="true">+</span><kbd>K</kbd>
				</span>
			</button>
			<button
				class="theme-btn lang-btn"
				onclick={switchLanguage}
				aria-label={$t('a11y.lang')}
				data-hover
				title={$lang === 'en' ? "Passa all'italiano" : 'Switch to English'}
			>
				<span class="lang-code">
					{$lang === 'en' ? 'EN' : 'IT'}
				</span>
			</button>
			<button class="theme-btn" onclick={cycleTheme} aria-label={$t('a11y.theme')} data-hover>
				{#if $theme === 'dark'}
					<svg
						width="14"
						height="14"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
					>
						<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
					</svg>
				{:else}
					<svg
						width="14"
						height="14"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
					>
						<circle cx="12" cy="12" r="4" />
						<path
							d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"
						/>
					</svg>
				{/if}
			</button>
		</div>
	</div>
</header>

<style>
	.nav {
		position: sticky;
		top: 0;
		z-index: 60;
		backdrop-filter: blur(14px) saturate(160%);
		-webkit-backdrop-filter: blur(14px) saturate(160%);
		background: color-mix(in oklab, var(--bg), transparent 30%);
		border-bottom: 1px solid var(--line);
	}
	.nav-inner {
		max-width: var(--max-w);
		margin: 0 auto;
		padding: 14px var(--page-x);
		display: flex;
		align-items: center;
		gap: var(--sp-6);
	}
	.k-trigger {
		margin-left: var(--sp-2);
		display: inline-flex;
		align-items: center;
		gap: 10px;
		border: 1px solid var(--line);
		border-radius: var(--r-pill);
		/* Match the 34px theme/lang buttons beside it so the tool row shares one
		   baseline, and center the contents instead of relying on vertical padding. */
		height: 34px;
		padding: 0 6px 0 14px;
		font-family: var(--font-mono);
		font-size: 12px;
		line-height: 1;
		color: var(--muted);
		background: var(--bg-elev);
	}
	.k-trigger:hover {
		color: var(--ink);
		border-color: var(--line-2);
	}
	/* The shortcut reads as one unit, so its parts sit closer together than the
	   gap between the label and the chord. */
	.k-keys {
		display: inline-flex;
		align-items: center;
		gap: 4px;
	}
	.k-plus {
		font-size: 10px;
		line-height: 1;
		color: var(--muted);
	}
	.k-trigger kbd {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		border: 1px solid var(--line);
		background: var(--bg);
		/* Equal square caps: the glyphs have different advance widths, so sizing by
		   padding alone left the two keys visibly mismatched. */
		box-sizing: border-box;
		min-width: 21px;
		height: 21px;
		padding: 0 5px;
		border-radius: 6px;
		font-size: 10.5px;
		line-height: 1;
		font-family: var(--font-mono);
		color: var(--ink);
	}
	.theme-btn {
		width: 34px;
		height: 34px;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		border: 1px solid var(--line);
		border-radius: var(--r-pill);
		background: var(--bg-elev);
		color: var(--ink);
		transition:
			transform var(--t-med) var(--ease-out),
			border-color var(--t-med) var(--ease-out);
	}
	.theme-btn:hover {
		transform: rotate(-12deg) scale(1.05);
		border-color: var(--ink);
	}
	.pulse {
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: var(--accent);
		box-shadow: 0 0 0 0 color-mix(in oklab, var(--accent), transparent 0%);
		animation: pulse 2.2s ease-out infinite;
		display: inline-block;
	}
	:global(.motion-off) .pulse {
		animation: none;
	}
	.nav--slim .nav-inner {
		padding: 14px var(--page-x);
		display: grid;

		grid-template-columns: auto minmax(0, 1fr) auto;
		align-items: center;
		gap: var(--sp-6);
	}
	.nav--slim .nav-inner > .brand-block {
		justify-self: start;
	}
	.nav--slim .nav-inner > .nav-context {
		justify-self: center;
	}
	.nav--slim .nav-inner > .nav-tools {
		justify-self: end;
		flex-wrap: nowrap;
	}
	.nav--slim .nav-tools .k-trigger {
		white-space: nowrap;
	}
	.brand-block {
		appearance: none;
		background: none;
		border: 0;
		padding: 0;
		text-align: left;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		justify-content: center;
		line-height: 1.2;
		cursor: pointer;
		transition: transform var(--t-med) var(--ease-out);
		min-width: max-content;
	}
	.brand-block:hover {
		transform: translateX(2px);
	}
	.brand-studio {
		font-family: var(--font-display);
		font-weight: 700;
		font-size: 15px;
		letter-spacing: -0.01em;
		color: var(--accent);
		line-height: 1.1;
		white-space: nowrap;
	}
	.brand-wordmark {
		font-family: var(--font-mono);
		font-weight: 600;
		font-size: 11.5px;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--ink);
		line-height: 1.4;
		margin-top: 2px;
		white-space: nowrap;
	}
	.brand-tag {
		font-family: var(--font-mono);
		font-size: 9.5px;
		letter-spacing: 0.18em;
		color: var(--muted);
		text-transform: lowercase;
		line-height: 1.4;
		white-space: nowrap;
	}
	.nav-context {
		display: flex;
		flex-direction: row;
		align-items: center;
		justify-content: center;
		gap: 36px;
		padding: 4px 18px;
		border-left: 1px dashed var(--line);
		border-right: 1px dashed var(--line);
		font-family: var(--font-mono);
		font-size: 10.5px;
		line-height: 1.5;
		letter-spacing: 0.04em;
		color: var(--muted);

		min-width: 0;
	}
	.nav-context .ctx-col {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}
	.nav-context .ctx-col--now {
		align-items: center;
		text-align: center;
	}
	.nav-context .ctx-col--clocks {
		border-left: 1px dashed var(--line);
		padding-left: 28px;
	}
	.nav-context .ctx-row {
		display: flex;
		flex-wrap: nowrap;
		align-items: center;
		justify-content: center;
		column-gap: 8px;
		white-space: nowrap;
	}
	.nav-context .ctx-k {
		color: var(--accent);
		font-size: 9.5px;
		letter-spacing: 0.16em;
		text-transform: uppercase;
		text-align: left;
		min-width: 44px;
	}
	.nav-context .ctx-v {
		color: var(--ink-2);
	}
	.nav-context .ctx-sep {
		color: var(--line-2);
	}
	.nav-context .ctx-frame {
		color: var(--accent);
		font-weight: 600;
	}
	.nav-context .ctx-path {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		min-width: 0;
		max-width: 28ch;
	}
	.nav-context .ctx-tz {
		color: var(--muted);
		font-size: 9.5px;
		letter-spacing: 0.12em;
	}
	.nav--slim .nav-tools {
		display: inline-flex;
		align-items: center;
		gap: 10px;
		justify-self: end;
	}
	@media (max-width: 1200px) {
		.nav-context {
			display: none;
		}
		.nav--slim .nav-inner {
			grid-template-columns: auto minmax(0, 1fr) auto;
		}
	}
	@media (max-width: 880px) {
		.nav--slim .nav-inner {
			padding-left: var(--page-x);
			grid-template-columns: 1fr auto;
		}
		.brand-tag {
			display: none;
		}
	}
	.lang-btn {
		min-width: 38px;
		padding: 0 10px !important;
	}
	@media print {
		.nav {
			display: none !important;
		}
	}
	@media (max-width: 720px) {
		.nav-burger {
			display: inline-flex;
		}
		.nav--slim .nav-inner {
			padding: 10px var(--page-x) !important;
			grid-template-columns: auto 1fr auto !important;
			gap: 12px !important;
		}
		.brand-tag {
			display: none;
		}
		.brand-studio {
			font-size: 14px;
		}
		.brand-wordmark {
			font-size: 10.5px;
		}
		.nav-tools {
			gap: 6px !important;
			min-width: 0;
		}
		/* Let the brand shrink within its grid cell (ellipsis) instead of pushing the
		   bar wide and getting the right-hand controls clipped off-screen. */
		.nav--slim .nav-inner > .brand-block {
			min-width: 0;
			overflow: hidden;
		}
		.brand-studio,
		.brand-wordmark {
			max-width: 100%;
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}
		/* Hide the whole chord, not just the keys: dropping the kbd elements alone
		   would leave the "+" separator floating on its own. */
		.nav-tools .k-trigger .k-keys {
			display: none;
		}
		.nav-tools .k-trigger {
			padding: 0 12px !important;
		}
		.nav-burger {
			display: inline-flex !important;
		}
	}
	.nav-burger {
		display: none;
		flex-direction: column;
		justify-content: center;
		gap: 4px;
		width: 36px;
		height: 36px;
		padding: 0;
		margin: 0;
		background: transparent;
		border: 1px solid var(--line);
		border-radius: 8px;
		cursor: pointer;
		transition: border-color var(--t-fast) var(--ease);
	}
	.nav-burger:hover {
		border-color: var(--accent);
	}
	.nav-burger span {
		display: block;
		width: 16px;
		height: 1.5px;
		background: var(--ink);
		margin: 0 auto;
		transition:
			transform var(--t-fast) var(--ease),
			opacity var(--t-fast) var(--ease);
	}
	.nav-burger[aria-expanded='true'] span:nth-child(1) {
		transform: translateY(5.5px) rotate(45deg);
	}
	.nav-burger[aria-expanded='true'] span:nth-child(2) {
		opacity: 0;
	}
	.nav-burger[aria-expanded='true'] span:nth-child(3) {
		transform: translateY(-5.5px) rotate(-45deg);
	}
	@media (max-width: 420px) {
		.brand-studio {
			font-size: 13px;
		}
	}
	@media (hover: none) {
		[data-hover]:hover {
			transform: none;
		}
	}

	.thread-pulse {
		width: 6px;
		height: 6px;
	}
	.lang-code {
		font-family: var(--font-mono);
		font-size: 11px;
		letter-spacing: 0.08em;
		font-weight: 700;
	}
</style>
