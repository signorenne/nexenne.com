<script lang="ts">
	/**
	 * Article table-of-contents rail (the outline beside a post or case study).
	 *
	 * Positioning is driven by JavaScript on purpose. CSS position: sticky does
	 * not work here because the rail sits inside the flex .post-body layout, so
	 * instead we keep an in-flow placeholder (slotEl) and move the real rail
	 * (asideEl) through three states as the reader scrolls. See updatePin for
	 * those states. The reading-progress indicator and the active heading are
	 * recomputed on scroll, coalesced into one run per frame.
	 */
	import { onMount, tick, untrack } from 'svelte';
	import { afterNavigate, goto } from '$app/navigation';
	import { t } from '#lib/i18n.ts';
	import { isSameDocumentUpdate } from '#lib/navigation.ts';
	import { sharePage } from '#lib/share.ts';
	import type { TocItem } from '#lib/content/types.ts';

	interface Props {
		items?: TocItem[];
		// When set, a persistent Share control is shown at the foot of the rail.
		title?: string;
	}

	let { items = [], title = '' }: Props = $props();

	let activeId = $state(untrack(() => items[0]?.id ?? ''));
	// The rail expands on hover, or stays expanded when the reader locks it open
	// with the mark toggle. open is derived from both.
	let hovering = $state(false);
	let lockedOpen = $state(false);
	let open = $derived(hovering || lockedOpen);
	let progressPx = $state(0);
	// Whole-article completion (0-100), independent of station spacing: answers
	// "how far to the end", which the section-to-section line alone cannot.
	let pct = $state(0);
	let bodyEl: HTMLElement | undefined = $state();
	let slotEl: HTMLDivElement | undefined = $state();
	let asideEl: HTMLElement | undefined = $state();

	let pinned = $state(false);
	let parked = $state(false);
	let pinLeft = $state(0);
	let parkedTop = $state(0);

	const READING_LINE = 110;
	// Breathing room left around the pinned rail: the same value above and below,
	// so the rail reads as an evenly inset band rather than hanging low.
	const RAIL_GAP = 24;
	// Distance from the viewport top to the pinned rail, published to CSS as
	// --an-pin-top so the max-height calc stays in sync.
	let pinTop = $state(RAIL_GAP);
	let headerEl: HTMLElement | null = null;

	/**
	 * Measure the top gap from whatever actually covers the top of the viewport.
	 *
	 * Assuming a fixed header height was wrong: the gap has to be measured live,
	 * because the header only eats into the viewport while it is stuck there. We
	 * read how far its bottom edge currently reaches into the viewport (0 when it
	 * has scrolled out of the way) and add RAIL_GAP, which is the same gap the
	 * max-height calc leaves under the rail. Equal gaps, whether or not the header
	 * is on screen.
	 */
	function measurePinTop() {
		if (!headerEl?.isConnected) headerEl = document.querySelector<HTMLElement>('header.nav');
		const covered = headerEl ? Math.max(0, headerEl.getBoundingClientRect().bottom) : 0;
		pinTop = covered + RAIL_GAP;
	}

	function jumpTo(id: string, e: Event) {
		e.preventDefault();
		const el = document.getElementById(id);
		if (!el) return;
		const top = el.getBoundingClientRect().top + window.scrollY - 96;
		window.scrollTo({ top, behavior: 'smooth' });
		// Update the hash through SvelteKit so its router/scroll-restoration state
		// survives. A raw history.replaceState(null, ...) wipes that state, which
		// left the reader stranded after navigating away and back.
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- a fragment of the current page
		void goto(`#${id}`, { shallow: true, replace: true });
	}

	function onPointerEnter() {
		hovering = true;
	}
	function onPointerLeave() {
		hovering = false;
	}
	function toggleLock() {
		lockedOpen = !lockedOpen;
	}

	function recomputeProgress() {
		if (!bodyEl || !items.length) {
			progressPx = 0;
			pct = 0;
			return;
		}
		const stations = bodyEl.querySelectorAll<HTMLElement>('.an-station');
		if (!stations.length) {
			progressPx = 0;
			pct = 0;
			return;
		}

		const heads = items.map((it) => {
			const el = document.getElementById(it.id);
			if (!el) return { id: it.id, y: Number.POSITIVE_INFINITY };
			return { id: it.id, y: el.getBoundingClientRect().top + window.scrollY };
		});
		if (!isFinite(heads[0].y) || !isFinite(heads[heads.length - 1].y)) {
			progressPx = 0;
			pct = 0;
			return;
		}

		const scrollLine = window.scrollY + READING_LINE;
		let nextActiveIdx = 0;
		for (let i = 0; i < heads.length; i++) {
			if (heads[i].y <= scrollLine) nextActiveIdx = i;
			else break;
		}
		activeId = heads[nextActiveIdx].id;

		// Whole-article completion: how far the reading line has travelled from the
		// first heading to the end of the article body. Falls back to the heading
		// span when the .prose container is not found.
		const prose = document.querySelector<HTMLElement>('.prose');
		const articleTop = heads[0].y;
		const articleBottom = prose
			? prose.getBoundingClientRect().top + window.scrollY + prose.offsetHeight
			: heads[heads.length - 1].y;
		const articleSpan = Math.max(1, articleBottom - articleTop);
		pct = Math.round(Math.min(1, Math.max(0, (scrollLine - articleTop) / articleSpan)) * 100);

		// Station centers are measured relative to the rail's scrollable content
		// origin (not its viewport), so adding scrollTop keeps them stable while
		// the rail scrolls internally. This matches how .an-progress is drawn.
		const bodyTop = bodyEl.getBoundingClientRect().top - bodyEl.scrollTop;
		const stationCenters: number[] = [];
		for (const s of stations) {
			const r = s.getBoundingClientRect();
			stationCenters.push(r.top + r.height / 2 - bodyTop);
		}

		let target: number;
		if (nextActiveIdx >= heads.length - 1) {
			target = stationCenters[stationCenters.length - 1] ?? 0;
		} else {
			const yA = heads[nextActiveIdx].y;
			const yB = heads[nextActiveIdx + 1].y;
			const span = Math.max(1, yB - yA);
			const t = Math.min(1, Math.max(0, (scrollLine - yA) / span));
			const cA = stationCenters[nextActiveIdx] ?? 0;
			const cB = stationCenters[nextActiveIdx + 1] ?? cA;
			target = cA + (cB - cA) * t;
		}
		progressPx = Math.max(0, target);

		followProgress();
	}

	/**
	 * Scroll the rail's own scroll area so the reading tip stays visible.
	 *
	 * When the outline is taller than the rail box it must scroll internally;
	 * otherwise the active heading and progress tip run off the bottom and the
	 * reader loses their place. The tip is kept inside a comfortable band rather
	 * than snapped to an edge, so short outlines never scroll.
	 */
	function followProgress() {
		if (!bodyEl) return;
		const view = bodyEl.clientHeight;
		const overflow = bodyEl.scrollHeight - view;
		if (overflow <= 0) return;
		const tip = 4 + progressPx;
		const margin = Math.min(64, view * 0.3);
		let next = bodyEl.scrollTop;
		if (tip < next + margin) next = tip - margin;
		else if (tip > next + view - margin) next = tip - view + margin;
		next = Math.max(0, Math.min(overflow, next));
		if (Math.abs(next - bodyEl.scrollTop) > 0.5) bodyEl.scrollTop = next;
	}

	/**
	 * Choose the rail's positioning state from the placeholder's position.
	 *
	 * Three states, based on the in-flow placeholder (slotEl):
	 * - flowing: the placeholder top is still below pinTop, so the rail scrolls
	 *   normally with the page (neither pinned nor parked).
	 * - pinned: the placeholder has scrolled under pinTop but the article is
	 *   still tall enough, so the rail is fixed at pinTop while reading.
	 * - parked: the article is ending and a fixed rail would overflow past it, so
	 *   the rail is absolutely placed at the bottom of the placeholder instead.
	 *
	 * pinLeft mirrors the placeholder's left edge so a fixed rail stays aligned.
	 */
	function updatePin() {
		if (!slotEl || !asideEl) return;

		measurePinTop();
		const slotRect = slotEl.getBoundingClientRect();
		const asideHeight = asideEl.offsetHeight;

		pinLeft = slotRect.left;

		if (slotRect.top >= pinTop) {
			pinned = false;
			parked = false;
		} else if (slotRect.bottom - pinTop < asideHeight) {
			pinned = false;
			parked = true;
			parkedTop = Math.max(0, slotEl.clientHeight - asideHeight);
		} else {
			pinned = true;
			parked = false;
		}
	}

	let rafId = 0;
	// Coalesce scroll/resize work into one run per frame so the layout reads
	// (getBoundingClientRect) can't thrash the main thread on heavy pages.
	function onScroll() {
		if (rafId) return;
		rafId = requestAnimationFrame(() => {
			rafId = 0;
			recomputeProgress();
			updatePin();
		});
	}

	onMount(() => {
		window.addEventListener('scroll', onScroll, { passive: true });
		window.addEventListener('resize', onScroll);
		recomputeProgress();
		updatePin();
		return () => {
			window.removeEventListener('scroll', onScroll);
			window.removeEventListener('resize', onScroll);
			if (rafId) cancelAnimationFrame(rafId);
		};
	});

	afterNavigate(async (nav) => {
		if (isSameDocumentUpdate(nav)) return;
		await tick();
		activeId = items[0]?.id ?? '';
		recomputeProgress();
		updatePin();
	});

	$effect(() => {
		void [items, open];
		tick().then(() => {
			recomputeProgress();
			updatePin();
		});
	});
</script>

{#if items.length || title}
	<div class="article-nav-slot" class:is-open={open} bind:this={slotEl}>
		<aside
			bind:this={asideEl}
			class="article-nav"
			class:is-open={open}
			class:is-pinned={pinned}
			class:is-parked={parked}
			style:--an-pin-top="{pinTop}px"
			style:--an-gap="{RAIL_GAP}px"
			style:left={pinned ? `${pinLeft}px` : null}
			style:top={parked ? `${parkedTop}px` : null}
			aria-label={$t('article.outline.aria')}
		>
			<div
				class="an-shell"
				onmouseenter={onPointerEnter}
				onmouseleave={onPointerLeave}
				onfocusin={onPointerEnter}
				onfocusout={onPointerLeave}
				role="presentation"
			>
				{#if items.length}
					<div class="an-head">
						<button
							type="button"
							class="an-mark"
							class:is-locked={lockedOpen}
							style="--an-p: {pct}"
							onclick={toggleLock}
							aria-pressed={lockedOpen}
							aria-label={$t('article.outline.toggle')}
							data-hover
						>
							<span class="an-mark-glyph" aria-hidden="true">¶</span>
						</button>
						<span class="an-title">{$t('article.outline.title')}</span>
						<span
							class="an-pct"
							role="progressbar"
							aria-valuemin="0"
							aria-valuemax="100"
							aria-valuenow={pct}
							aria-label={$t('article.progress')}
						>
							{pct}%
						</span>
					</div>
					<div class="an-body" bind:this={bodyEl}>
						<span class="an-line" aria-hidden="true"></span>
						<span class="an-progress" aria-hidden="true" style="height: {progressPx}px"></span>
						{#each items as it (it.id)}
							<a
								class="an-station"
								class:is-active={activeId === it.id}
								class:is-l2={it.level === 2}
								class:is-l3={it.level === 3}
								href="#{it.id}"
								onclick={(e) => jumpTo(it.id, e)}
								data-hover
								aria-current={activeId === it.id ? 'true' : undefined}
							>
								<span class="an-node" aria-hidden="true"><span class="an-node-inner"></span></span>
								<span class="an-label">{it.text}</span>
							</a>
						{/each}
					</div>
				{/if}
				{#if title}
					<button
						type="button"
						class="an-share"
						onclick={() => sharePage(title)}
						data-hover
						aria-label={$t('share.label')}
					>
						<span class="an-share-icon" aria-hidden="true">
							<svg
								viewBox="0 0 24 24"
								width="14"
								height="14"
								fill="none"
								stroke="currentColor"
								stroke-width="1.8"
							>
								<circle cx="18" cy="5" r="3" />
								<circle cx="6" cy="12" r="3" />
								<circle cx="18" cy="19" r="3" />
								<path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4" />
							</svg>
						</span>
						<span class="an-share-label">{$t('share.label')}</span>
					</button>
				{/if}
			</div>
		</aside>
	</div>
{/if}

<style>
	.article-nav-slot {
		--an-slot-w: 56px;
		--an-open-w: 280px;

		position: relative;
		flex: 0 0 var(--an-slot-w);
		width: var(--an-slot-w);
		align-self: stretch;
		transition:
			flex-basis var(--t-med) var(--ease),
			width var(--t-med) var(--ease);
		z-index: 5;
	}
	.article-nav-slot.is-open {
		flex-basis: var(--an-open-w);
		width: var(--an-open-w);
	}
	.article-nav {
		--an-slot-w: 56px;
		--an-open-w: 280px;
		--an-rail-x: 28px;
		--an-station-h: 30px;
		/* Both published by ArticleNav.svelte, which owns the pinning math:
		   --an-pin-top is however far the header currently covers the viewport plus
		   --an-gap, and the same gap is left under the rail so the pinned band reads
		   as evenly inset. */
		--an-pin-top: 24px;
		--an-gap: 24px;
		--an-max-h: calc(100vh - var(--an-pin-top) - var(--an-gap));

		position: absolute;
		top: 0;
		left: 0;
		width: var(--an-slot-w);
		height: max-content;
		max-height: var(--an-max-h);
		transition: width var(--t-med) var(--ease);
	}
	.article-nav.is-open {
		width: var(--an-open-w);
	}
	.article-nav.is-pinned {
		position: fixed;
		top: var(--an-pin-top);
	}
	.article-nav.is-parked {
		position: absolute;
		top: 0;
	}
	.an-shell {
		width: 100%;
		max-height: var(--an-max-h);
		display: flex;
		flex-direction: column;
		background: color-mix(in oklab, var(--bg), transparent 18%);
		border: 1px solid var(--line);
		border-radius: var(--r-md);
		backdrop-filter: blur(10px) saturate(140%);
		-webkit-backdrop-filter: blur(10px) saturate(140%);
		overflow: hidden;
	}
	.an-head {
		position: relative;
		height: 44px;
		flex: 0 0 auto;
		border-bottom: 1px dashed var(--line);
	}
	.an-mark {
		position: absolute;
		left: var(--an-rail-x);
		top: 50%;
		transform: translate(-50%, -50%);
		width: 26px;
		height: 26px;
		padding: 0;
		display: grid;
		place-items: center;
		overflow: hidden;
		background: var(--accent);
		color: var(--accent-ink);
		border: 0;
		border-radius: 6px;
		font-family: var(--font-mono);
		font-weight: 700;
		font-size: 14px;
		line-height: 1;
		cursor: pointer;
		transition: box-shadow var(--t-fast) var(--ease);
	}
	/* Locked-open state: a ring flags that the reader pinned the outline open. */
	.an-mark.is-locked {
		box-shadow:
			0 0 0 2px var(--bg),
			0 0 0 3px var(--accent);
	}
	/* Reading progress fills the mark box from the bottom: a scrim dims the unread
	   top (100 - --an-p)%, so the accent square visibly fills as the reader
	   advances while the glyph stays legible through the translucent overlay. */
	.an-mark::before {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		top: 0;
		height: calc((100 - var(--an-p, 0)) * 1%);
		background: color-mix(in oklab, var(--bg), transparent 12%);
		transition: height 60ms linear;
		pointer-events: none;
	}
	.an-mark-glyph {
		position: relative;
	}
	.an-pct {
		position: absolute;
		right: 14px;
		top: 50%;
		transform: translateY(-50%);
		font-family: var(--font-mono);
		font-size: 11px;
		font-weight: 600;
		letter-spacing: 0.02em;
		color: var(--accent);
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
		opacity: 0;
		transition: opacity var(--t-med) var(--ease);
	}
	.article-nav.is-open .an-pct {
		opacity: 1;
	}
	.an-title {
		position: absolute;
		left: calc(var(--an-rail-x) + 22px);
		top: 50%;
		transform: translateY(-50%);
		font-family: var(--font-mono);
		font-size: 11px;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--muted);
		white-space: nowrap;
		opacity: 0;
		transition: opacity var(--t-med) var(--ease);
	}
	.article-nav.is-open .an-title {
		opacity: 1;
	}
	.an-body {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: 0;
		padding: 8px 0;
		overflow-y: auto;
		overflow-x: hidden;
		scrollbar-width: none;
		flex: 1;
	}
	.an-body::-webkit-scrollbar {
		display: none;
	}
	.an-line {
		position: absolute;
		top: 4px;
		bottom: 4px;
		left: var(--an-rail-x);
		transform: translateX(-50%);
		width: 1px;
		background: linear-gradient(
			180deg,
			transparent,
			var(--line) 8px,
			var(--line) calc(100% - 8px),
			transparent
		);
	}
	.an-progress {
		position: absolute;
		top: 4px;
		left: var(--an-rail-x);
		transform: translateX(-50%);
		width: 2px;
		background: linear-gradient(180deg, var(--accent), var(--accent-2));
		transition: height 60ms linear;
		pointer-events: none;
	}
	.an-station {
		position: relative;
		display: grid;

		grid-template-columns: var(--an-slot-w) 1fr;
		align-items: center;
		min-height: var(--an-station-h);
		padding: 0 12px 0 0;
		text-align: left;
		background: transparent;
		border: 0;
		color: var(--muted);
		font-family: var(--font-mono);
		font-size: 12px;
		cursor: pointer;
		text-decoration: none;
		transition:
			color var(--t-fast) var(--ease),
			background var(--t-fast) var(--ease);
	}
	.an-station:hover {
		color: var(--ink);
		background: color-mix(in oklab, var(--bg-elev), transparent 50%);
	}
	.an-node {
		position: relative;
		width: 18px;
		height: 18px;

		margin-left: calc(var(--an-rail-x) - 9px);
		display: grid;
		place-items: center;
		z-index: 1;
	}
	.an-node::before {
		content: '';
		width: 10px;
		height: 10px;
		border-radius: 50%;
		border: 1px solid var(--line-2);
		background: var(--bg);
	}
	.an-node-inner {
		position: absolute;
		width: 4px;
		height: 4px;
		border-radius: 50%;
		background: transparent;
	}
	.an-station.is-l2 .an-node::before {
		width: 8px;
		height: 8px;
	}
	.an-station.is-l3 .an-node::before {
		width: 6px;
		height: 6px;
		border-style: dashed;
	}
	.an-station.is-active {
		color: var(--ink);
	}
	.an-station.is-active .an-node::before {
		border-color: var(--accent);
	}
	.an-station.is-active .an-node-inner {
		background: var(--accent);
	}
	.an-label {
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
		opacity: 0;
		transition: opacity var(--t-med) var(--ease);
		padding-right: 4px;
	}
	.article-nav.is-open .an-label {
		opacity: 1;
	}
	.an-station.is-l2 .an-label {
		padding-left: 6px;
	}
	.an-station.is-l3 .an-label {
		padding-left: 14px;
		opacity: 0.75;
	}
	.article-nav.is-open .an-station.is-l3 .an-label {
		opacity: 0.85;
	}
	/**
	 * Persistent Share control at the foot of the article rail. Mirrors the station
	 * layout: icon centred in the collapsed 56px column, label revealed on expand.
	 */
	.an-share {
		position: relative;
		display: grid;
		grid-template-columns: var(--an-slot-w) 1fr;
		align-items: center;
		/* Centred the same way a station row is: no vertical padding, so the row
		   stretches to the min-height and the icon and label centre inside it. The
		   separator is drawn as a pseudo-element because a real border-top sits
		   inside the box and pushes the contents a pixel down, which is what made
		   this row read as off-centre next to the stations above it. */
		min-height: calc(var(--an-station-h) + 6px);
		padding: 0 12px 0 0;
		margin-top: 2px;
		border: 0;
		background: transparent;
		color: var(--muted);
		font-family: var(--font-mono);
		font-size: 12px;
		text-transform: uppercase;
		letter-spacing: 0.06em;
		cursor: pointer;
		text-align: left;
		transition:
			color var(--t-fast) var(--ease),
			background var(--t-fast) var(--ease);
	}
	.an-share::before {
		content: '';
		position: absolute;
		inset: 0 0 auto 0;
		border-top: 1px dashed var(--line);
		pointer-events: none;
	}
	.an-share:hover {
		color: var(--accent);
		background: color-mix(in oklab, var(--bg-elev), transparent 50%);
	}
	.an-share-icon {
		display: grid;
		place-items: center;
	}
	.an-share-label {
		white-space: nowrap;
		opacity: 0;
		transition: opacity var(--t-med) var(--ease);
	}
	.article-nav.is-open .an-share-label {
		opacity: 1;
	}
	@media (max-width: 980px) {
		.article-nav-slot,
		.article-nav {
			display: none;
		}
	}
	@media (hover: none) {
		[data-hover]:hover {
			transform: none;
		}
	}
</style>
