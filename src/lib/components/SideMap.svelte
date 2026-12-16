<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { beforeNavigate } from '$app/navigation';
	import { isSameDocumentUpdate } from '#lib/navigation.ts';
	import { lhref, stripLang } from '#lib/paths.ts';
	import { SIDEMAP_ROUTES } from '#lib/data.ts';
	import { t } from '#lib/i18n.ts';
	import { mobileNavOpen } from '#lib/stores/mobileNav.ts';
	import { get } from 'svelte/store';
	import LogoMark from './LogoMark.svelte';

	let scrollPct = $state(0);

	function routeFromPath(path: string): string {
		const p = stripLang(path).replace(/^\/+|\/+$/g, '');
		if (!p) return 'home';
		const route = p.split('/')[0];
		return route === 'card' ? 'brand' : route;
	}

	/**
	 * The rail expands on hover, so after a route change it stays open while the
	 * pointer is still resting on it, and the station just clicked keeps focus,
	 * which holds it open through :focus-within as well. Collapse it explicitly
	 * and let the next deliberate gesture reopen it.
	 */
	let collapsed = $state(false);
	/** When the collapse was applied, so a settling pointer is not read as intent. */
	let collapsedAt = 0;
	/** Long enough for the page transition to finish, short enough to feel instant. */
	const RELEASE_GRACE_MS = 260;

	function close() {
		mobileNavOpen.set(false);
	}

	function collapse() {
		collapsed = true;
		collapsedAt = Date.now();
		// Focus alone keeps the rail expanded, so give it up too.
		if (asideEl?.contains(document.activeElement)) {
			(document.activeElement as HTMLElement | null)?.blur?.();
		}
	}

	function release() {
		collapsed = false;
	}

	/**
	 * Moving the pointer across the rail is a deliberate hover, so let it expand
	 * again. Without this the rail stays shut for as long as the pointer happens
	 * to rest on it after a route change, and hovering appears to do nothing.
	 * Moves within the grace window are the pointer settling as the page swaps,
	 * not intent, so they are ignored.
	 */
	function releaseOnMove() {
		if (collapsed && Date.now() - collapsedAt > RELEASE_GRACE_MS) release();
	}

	/**
	 * Any navigation closes the drawer, wherever it came from: the top bar, the
	 * footer, the command palette, a link inside the page, or the browser's back
	 * button. Closing before the navigation runs means the drawer is gone during
	 * the page transition rather than lingering into the next route.
	 */
	beforeNavigate((nav) => {
		if (isSameDocumentUpdate(nav)) return;
		close();
		collapse();
	});

	let asideEl: HTMLElement | undefined = $state();

	onMount(() => {
		const onScroll = () => {
			const h = document.documentElement;
			const max = h.scrollHeight - h.clientHeight;
			scrollPct = max > 0 ? Math.min(1, h.scrollTop / max) : 0;
			// Scrolling the page dismisses the open mobile drawer immediately.
			if (get(mobileNavOpen)) close();
		};
		window.addEventListener('scroll', onScroll, { passive: true });
		onScroll();

		// Any pointer press outside the drawer (and outside the burger that opens
		// it) closes it at once. pointerdown fires before click for an instant feel.
		const onOutside = (e: PointerEvent) => {
			if (!get(mobileNavOpen)) return;
			const target = e.target as Element | null;
			if (!target) return;
			if (asideEl && asideEl.contains(target)) return;
			if (target.closest('.nav-burger')) return;
			close();
		};
		document.addEventListener('pointerdown', onOutside, true);

		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape') close();
		};
		document.addEventListener('keydown', onKey);

		return () => {
			window.removeEventListener('scroll', onScroll);
			document.removeEventListener('pointerdown', onOutside, true);
			document.removeEventListener('keydown', onKey);
		};
	});
	let route = $derived(routeFromPath(page.url.pathname));
</script>

{#if $mobileNavOpen}
	<button class="sidemap-backdrop" aria-label={$t('a11y.closeMenu')} onclick={close}></button>
{/if}
<aside
	bind:this={asideEl}
	class="sidemap"
	class:is-open={$mobileNavOpen}
	class:is-collapsed={collapsed}
	onpointerleave={release}
	onpointerdown={release}
	onpointermove={releaseOnMove}
	aria-label={$t('a11y.sitemap')}
>
	<div class="sm-head">
		<a class="sm-mark" href={$lhref('/')} data-hover aria-label={$t('a11y.home')}>
			<LogoMark size={92} />
		</a>
		<span class="sm-rail" aria-hidden="true"></span>
	</div>
	<div class="sm-body">
		<span class="sm-line" aria-hidden="true"></span>
		<span class="sm-progress" aria-hidden="true" style="height: calc((100% - 24px) * {scrollPct})"
		></span>
		{#each SIDEMAP_ROUTES as it, i (it.id)}
			{@const active = it.id === route}
			<a
				class="sm-station"
				class:is-active={active}
				href={$lhref(it.id === 'home' ? '/' : `/${it.id}/`)}
				data-hover
				aria-current={active ? 'page' : undefined}
			>
				<span class="sm-node" aria-hidden="true">
					<span class="sm-node-inner"></span>
				</span>
				<span class="sm-code">{it.hex}</span>
				<span class="sm-label">
					<span class="sm-label-num">{String(i + 1).padStart(2, '0')}</span>
					{$t(it.labelKey)}
				</span>
			</a>
		{/each}
	</div>
	<div class="sm-foot">
		<span class="sm-tick" aria-hidden="true"></span>
		<span class="sm-meta">CAN · 500 kbps</span>
	</div>
</aside>

<style>
	.sidemap {
		position: fixed;
		top: 0;
		left: 0;
		bottom: 0;
		width: 72px;
		z-index: 50;
		display: flex;
		flex-direction: column;
		padding: 18px 0;
		background: linear-gradient(
			180deg,
			color-mix(in oklab, var(--bg), transparent 5%) 0%,
			color-mix(in oklab, var(--bg), transparent 18%) 100%
		);
		border-right: 1px solid var(--line);
		backdrop-filter: blur(12px) saturate(140%);
		-webkit-backdrop-filter: blur(12px) saturate(140%);
		transition: width var(--t-med) var(--ease);
		overflow: hidden;
	}
	.sidemap:hover {
		width: 230px;
	}
	.sidemap:focus-within {
		width: 230px;
	}
	.sm-head {
		position: relative;
		min-height: 48px;
		padding-bottom: 14px;
		border-bottom: 1px dashed var(--line);
		margin: 0 0 12px 0;
	}
	.sm-mark {
		position: absolute;
		left: 36px;
		top: 0;
		transform: translateX(-50%);
		width: 42px;
		height: 42px;
		padding: 1px 4px;
		display: grid;
		place-items: center;
		text-align: center;
		background: var(--accent);
		color: var(--accent-ink);
		border: 0;
		border-radius: 8px;
		font-family: var(--font-mono);
		font-weight: 700;
		font-size: 13px;
		letter-spacing: 0.04em;
		cursor: pointer;
		box-shadow: 0 0 0 4px color-mix(in oklab, var(--accent), transparent 88%);

		z-index: 3;
		transition:
			transform var(--t-med) var(--ease-out),
			box-shadow var(--t-med) var(--ease-out);
	}
	.sidemap:hover .sm-mark,
	.sidemap:focus-within .sm-mark {
		transform: translateX(-50%) rotate(-12deg) scale(1.05);
	}
	.sidemap {
		--rail-x: 36px;
		--gap: 14px;
		--node-x: 16px;
	}
	.sm-body {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: 2px;
		padding: 6px 0 6px 0;
		overflow-y: auto;
		overflow-x: hidden;
		scrollbar-width: none;
		flex: 1;
	}
	.sm-body::-webkit-scrollbar {
		display: none;
	}
	.sm-line {
		position: absolute;
		left: var(--rail-x);
		top: 12px;
		bottom: 12px;
		width: 1px;
		transform: translateX(-50%);
		background: repeating-linear-gradient(180deg, var(--line-2) 0 6px, transparent 6px 11px);
	}
	.sm-progress {
		position: absolute;
		left: var(--rail-x);
		top: 12px;
		width: 3px;
		transform: translateX(-50%);
		background: linear-gradient(
			180deg,
			var(--accent),
			color-mix(in oklab, var(--accent), transparent 60%)
		);
		border-radius: 2px;
		transition: height 100ms linear;
		pointer-events: none;
		box-shadow: 0 0 12px color-mix(in oklab, var(--accent), transparent 60%);
	}
	.sm-station {
		position: relative;
		display: grid;

		grid-template-columns: 38px 1fr;
		align-items: center;
		gap: 0;
		padding: 9px 14px 9px calc(var(--rail-x) + var(--gap));
		margin-left: 0;
		text-align: left;
		color: var(--muted);
		font-family: var(--font-mono);
		font-size: 12px;
		letter-spacing: 0.02em;
		border-radius: 0 8px 8px 0;
		transition:
			color var(--t-med) var(--ease-out),
			background var(--t-med) var(--ease-out);
	}
	.sm-station:hover {
		color: var(--ink);
		background: color-mix(in oklab, var(--bg-elev), transparent 50%);
	}
	.sm-node {
		width: 12px;
		height: 12px;
		border-radius: 50%;
		background: var(--bg);
		border: 1.5px solid var(--line-2);
		position: absolute;
		left: var(--node-x);
		top: 50%;
		transform: translate(-50%, -50%);
		z-index: 2;
		transition:
			opacity var(--t-med) var(--ease-out),
			border-color var(--t-med) var(--ease-out),
			box-shadow var(--t-med) var(--ease-out),
			background var(--t-med) var(--ease-out),
			transform var(--t-med) var(--ease-out);
	}
	.sm-node .sm-node-inner {
		position: absolute;
		inset: 2px;
		border-radius: 50%;
		background: transparent;
		transition: background var(--t-med) var(--ease-out);
	}
	.sm-station:hover .sm-node {
		border-color: var(--ink-2);
	}
	.sidemap:not(:hover):not(:focus-within) .sm-node {
		opacity: 0;
	}
	.sidemap:not(:hover):not(:focus-within) .sm-station.is-active {
		background: transparent;
	}
	.sm-station.is-active {
		color: var(--ink);
		background: color-mix(in oklab, var(--accent), transparent 92%);
	}
	.sm-station.is-active .sm-node {
		border-color: var(--accent);
		box-shadow:
			0 0 0 3px color-mix(in oklab, var(--accent), transparent 80%),
			0 0 18px color-mix(in oklab, var(--accent), transparent 60%);
	}
	.sm-station.is-active .sm-node .sm-node-inner {
		background: var(--accent);
	}
	.sm-station.is-active .sm-code {
		color: var(--accent);
	}
	.sm-code {
		font-size: 9.5px;
		color: var(--muted);
		letter-spacing: 0.04em;
		padding-left: 8px;
		opacity: 1;
		transition:
			opacity var(--t-med) var(--ease-out),
			color var(--t-med) var(--ease-out);
	}
	.sidemap:not(:hover):not(:focus-within) .sm-code {
		opacity: 0;
	}
	.sm-label {
		display: inline-flex;
		align-items: baseline;
		gap: 8px;
		white-space: nowrap;
		opacity: 0;
		transform: translateX(-6px);
		transition:
			opacity var(--t-med) var(--ease-out),
			transform var(--t-med) var(--ease-out);
		padding-left: 2px;
	}
	.sidemap:hover .sm-label,
	.sidemap:focus-within .sm-label {
		opacity: 1;
		transform: translateX(0);
	}
	.sm-label-num {
		font-size: 9.5px;
		color: var(--muted);
		letter-spacing: 0.06em;
	}
	.sm-station.is-active .sm-label {
		color: var(--ink);
	}
	.sm-station.is-active .sm-label-num {
		color: var(--accent);
	}
	.sm-foot {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 12px 14px 4px;
		margin-top: 8px;
		border-top: 1px dashed var(--line);
		font-family: var(--font-mono);
		font-size: 10px;
		color: var(--muted);
		letter-spacing: 0.06em;
		text-transform: uppercase;
		overflow: hidden;
		opacity: 1;
		transition: opacity var(--t-med) var(--ease-out);
	}
	.sidemap:not(:hover):not(:focus-within) .sm-foot {
		opacity: 0;
	}
	.sm-tick {
		width: 8px;
		height: 8px;
		background: oklch(80% 0.18 145);
		border-radius: 50%;
		flex: none;
		animation: pulse 2.2s var(--ease) infinite;
	}
	:global(.motion-off) .sm-tick {
		animation: none;
	}
	.sm-meta {
		white-space: nowrap;
		opacity: 0;
		transition: opacity var(--t-med) var(--ease-out);
	}
	.sidemap:hover .sm-meta,
	.sidemap:focus-within .sm-meta {
		opacity: 1;
	}
	/* Held collapsed for one beat after a navigation. The pointer is usually still
	   resting on the rail, and the station that was just clicked keeps focus, so
	   :hover and :focus-within would otherwise hold it open over the new page.
	   Written against both, and last in the file, because the rules it overrides
	   have the same specificity. */
	.sidemap.is-collapsed:hover,
	.sidemap.is-collapsed:focus-within {
		width: 72px;
	}
	.sidemap.is-collapsed:hover .sm-label,
	.sidemap.is-collapsed:focus-within .sm-label {
		opacity: 0;
		transform: translateX(-6px);
	}
	.sidemap.is-collapsed:hover .sm-node,
	.sidemap.is-collapsed:focus-within .sm-node,
	.sidemap.is-collapsed:hover .sm-code,
	.sidemap.is-collapsed:focus-within .sm-code,
	.sidemap.is-collapsed:hover .sm-foot,
	.sidemap.is-collapsed:focus-within .sm-foot,
	.sidemap.is-collapsed:hover .sm-meta,
	.sidemap.is-collapsed:focus-within .sm-meta {
		opacity: 0;
	}
	.sidemap.is-collapsed:hover .sm-station.is-active,
	.sidemap.is-collapsed:focus-within .sm-station.is-active {
		background: transparent;
	}
	.sidemap.is-collapsed:hover .sm-mark,
	.sidemap.is-collapsed:focus-within .sm-mark {
		transform: translateX(-50%);
	}
	@media (max-width: 720px) {
		.sidemap {
			width: 56px;

			--rail-x: 28px;
			--node-x: 12px;
			--gap: 10px;
		}
		.sidemap:hover,
		.sidemap:focus-within {
			width: 200px;
		}
		.sm-mark {
			left: 28px;
		}
		.sm-station {
			grid-template-columns: 30px 1fr;
			padding-right: 8px;
		}
	}
	@media print {
		.sidemap {
			display: none !important;
		}
	}
	@media (max-width: 720px) {
		.sidemap {
			/* Start the drawer just below the sticky header so its top items (logo,
			   first links) aren't hidden behind it. --nav-h is published by Nav.svelte. */
			top: var(--nav-h, 56px);
			transform: translateX(-100%);
			transition: transform 280ms var(--ease-out);
			width: 240px !important;
			/* No shadow while parked off-screen; its rightward offset would otherwise
			   bleed a faint shadow onto the left edge of the page. Only shadow when open. */
			box-shadow: none;
			padding-top: 14px;
			overflow-y: auto;
		}
		.sidemap.is-open {
			transform: translateX(0);
			box-shadow: 24px 0 48px -16px rgba(0, 0, 0, 0.35);
		}
		/* The header already shows the brand/home, so drop the drawer's logo block. */
		.sidemap .sm-head {
			display: none;
		}
		.sidemap:hover,
		.sidemap:focus-within {
			width: 240px !important;
		}
		.sidemap.is-open .sm-label,
		.sidemap.is-open .sm-code,
		.sidemap.is-open .sm-foot,
		.sidemap.is-open .sm-node,
		.sidemap.is-open .sm-meta {
			opacity: 1 !important;
		}
		.sidemap.is-open .sm-label {
			transform: translateX(0) !important;
		}
		.sidemap.is-open.is-collapsed:hover,
		.sidemap.is-open.is-collapsed:focus-within {
			width: 240px !important;
		}
		.sidemap-backdrop {
			display: block;
		}
	}
	.sidemap-backdrop {
		display: none;
		position: fixed;
		inset: 0;
		z-index: 49;
		background: color-mix(in oklab, var(--bg), transparent 25%);
		backdrop-filter: blur(2px);
		-webkit-backdrop-filter: blur(2px);
		border: 0;
		cursor: pointer;
	}
	@media (hover: none) {
		[data-hover]:hover {
			transform: none;
		}
	}
</style>
