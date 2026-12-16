<script lang="ts">
	import { beforeNavigate, afterNavigate } from '$app/navigation';
	import { onMount } from 'svelte';
	import LoadingCube from './LoadingCube.svelte';
	import { isSameDocumentUpdate, snapToTarget } from '#lib/navigation.ts';
	import { pageFlash, transitionVisible } from '#lib/stores/pageFlash.ts';
	import {
		browserTimers,
		CONTENT_OUT_MS,
		createLoader,
		FADE_IN_MS,
		SCRIM_DELAY_MS,
		SCRIM_FADE_MS
	} from '#lib/transition.ts';

	const timing = `--pt-in: ${FADE_IN_MS}ms; --pt-out: ${CONTENT_OUT_MS}ms; --pt-scrim: ${SCRIM_FADE_MS}ms; --pt-scrim-delay: ${SCRIM_DELAY_MS}ms`;

	let active = $state(false);
	let outgoing = $state(false);
	let target = $state('');
	let frame = $state('0x00');
	let isPopstate = false;
	let lastFlashId = 0;

	function randHex(): string {
		const v = Math.floor(Math.random() * 0xffff);
		return '0x' + v.toString(16).toUpperCase().padStart(4, '0');
	}

	function motionEnabled(): boolean {
		if (typeof document === 'undefined') return false;
		return !document.documentElement.classList.contains('motion-off');
	}

	/**
	 * Raise the overlay and hand the page underneath to it: it covers the whole
	 * viewport, so it takes the pointer, and the app is marked inert so it takes
	 * the keyboard too. Only ever called once the motion check has passed, since
	 * the overlay is not rendered at all when motion is off.
	 */
	function cover() {
		document.documentElement.classList.add('is-transitioning');
		transitionVisible.set(true);
	}

	function dismiss() {
		active = false;
		outgoing = false;
		document.documentElement.classList.remove('is-transitioning');
		transitionVisible.set(false);
	}

	const loader = createLoader(
		{
			show() {
				active = true;
				outgoing = false;
				if (motionEnabled()) cover();
			},
			fadeOut() {
				outgoing = true;
				document.documentElement.classList.remove('is-transitioning');
			},
			hide: dismiss,
			motion: motionEnabled
		},
		browserTimers
	);

	// Manual flash with no navigation, e.g. a language switch hidden behind the loader.
	function startFlash(midAction?: () => void) {
		frame = randHex();
		target = '·';
		loader.flash(midAction);
	}

	const CUBE_TEMPO = 0.75;

	onMount(() => {
		const unsub = pageFlash.subscribe((req) => {
			if (!req || req.id === lastFlashId) return;
			lastFlashId = req.id;
			startFlash(req.midAction);
		});
		// A page restored from the back/forward cache comes back exactly as it was
		// left, pending timers and all. If the overlay was up when the document was
		// frozen, clear it now instead of waiting out whatever timer was mid-flight.
		const onPageShow = (e: PageTransitionEvent) => {
			if (!e.persisted) return;
			loader.cancel();
		};
		window.addEventListener('pageshow', onPageShow);
		return () => {
			unsub();
			window.removeEventListener('pageshow', onPageShow);
		};
	});

	beforeNavigate(({ type, to, from, willUnload, shallow }) => {
		if (isSameDocumentUpdate({ type, shallow })) return;
		const sameDoc =
			!!from && !!to && from.url.pathname === to.url.pathname && from.url.search === to.url.search;
		if (sameDoc) return;
		if (type !== 'link' && type !== 'goto' && type !== 'popstate') return;
		// External links fire type 'link' too, but they unload the document, so
		// afterNavigate never runs to dismiss the loader. Worse, the browser can
		// restore this page from the back/forward cache with the overlay still up
		// and its timers frozen mid-flight. Never show the loader for a navigation
		// that leaves the app.
		if (willUnload) return;
		target = to?.url?.pathname ?? '/';
		frame = randHex();
		isPopstate = type === 'popstate';
		loader.navigate();
	});

	afterNavigate((nav) => {
		if (isSameDocumentUpdate(nav)) return;
		if (!loader.isActive()) return;
		if (!isPopstate) snapToTarget(nav.to?.url.hash ?? '');
		loader.arrived();
	});
</script>

{#if active}
	<div class="page-transition" class:is-out={outgoing} style={timing} aria-hidden="true">
		<span class="pt-scrim" onanimationend={(e) => loader.animationEnded(e.animationName)}></span>
		<span class="pt-grid"></span>
		<div class="pt-stage">
			<span class="pt-ring r1"></span>
			<span class="pt-ring r2"></span>
			<span class="pt-ring r3"></span>
			<div class="pt-cube"><LoadingCube size={80} tempo={CUBE_TEMPO} /></div>
		</div>
		<div class="pt-readout">
			<span class="pt-frame">
				<span class="pt-k">FRAME</span>
				<span class="pt-v pt-hex">{frame}</span>
				<span class="pt-sep">·</span>
			</span>
			<span class="pt-k">→</span>
			<span class="pt-v pt-target">{target}</span>
		</div>
		<div class="pt-bar"><span class="pt-bar-fill"></span></div>
		<span class="pt-corner tl"></span>
		<span class="pt-corner tr"></span>
		<span class="pt-corner bl"></span>
		<span class="pt-corner br"></span>
	</div>
{/if}

<style>
	/* The loader covers the viewport while a navigation is in flight, so it also
	   swallows the input aimed at it. Without this the page underneath is opaque but
	   still live: a click during the transition lands on whatever happens to sit at
	   those coordinates (a side map entry, a nav link) and starts a second
	   navigation the visitor never asked for. .app opens its own stacking context at
	   z-index 1, so this single fixed layer is above every one of its children. The
	   app is also marked inert while it is up, which is what stops the keyboard from
	   reaching the page below. */
	.page-transition {
		position: fixed;
		inset: 0;
		z-index: 999;
		display: grid;
		place-items: center;
		pointer-events: auto;
		touch-action: none;
		overflow: hidden;
	}

	.pt-scrim {
		position: absolute;
		inset: 0;
		background: var(--bg);
		z-index: -1;
	}
	.page-transition.is-out .pt-scrim {
		animation: pt-scrim-out var(--pt-scrim) var(--ease-in) var(--pt-scrim-delay) both;
	}
	@keyframes -global-pt-scrim-out {
		from {
			opacity: 1;
		}
		to {
			opacity: 0;
		}
	}

	.pt-stage,
	.pt-readout,
	.pt-bar,
	.pt-corner,
	.pt-grid {
		animation: pt-content-in var(--pt-in) var(--ease-out) both;
	}
	.page-transition.is-out .pt-stage,
	.page-transition.is-out .pt-readout,
	.page-transition.is-out .pt-bar,
	.page-transition.is-out .pt-corner,
	.page-transition.is-out .pt-grid {
		animation: pt-content-out var(--pt-out) var(--ease-in) both;
	}
	@keyframes pt-content-in {
		from {
			opacity: 0;
		}
		to {
			opacity: 1;
		}
	}
	@keyframes pt-content-out {
		from {
			opacity: 1;
		}
		to {
			opacity: 0;
		}
	}
	.pt-grid {
		position: absolute;
		inset: 0;
		background-image:
			linear-gradient(
				to right,
				color-mix(in oklab, var(--accent), transparent 88%) 1px,
				transparent 1px
			),
			linear-gradient(
				to bottom,
				color-mix(in oklab, var(--accent), transparent 88%) 1px,
				transparent 1px
			);
		background-size: 48px 48px;
		-webkit-mask: url('/masks/radial-fade.png') center / 82vmax no-repeat;
		mask: url('/masks/radial-fade.png') center / 82vmax no-repeat;
		-webkit-mask-size: calc(hypot(100vw, 100vh) / 1.4142);
		mask-size: calc(hypot(100vw, 100vh) / 1.4142);
		opacity: 0.8;
		animation: pt-grid-pan 6s linear infinite;
	}
	@keyframes pt-grid-pan {
		from {
			background-position:
				0 0,
				0 0;
		}
		to {
			background-position:
				48px 48px,
				48px 48px;
		}
	}

	.pt-stage {
		position: relative;
		width: 280px;
		height: 280px;
		perspective: 800px;
		transform-style: preserve-3d;
	}

	.pt-ring {
		position: absolute;
		inset: 0;
		border: 1px solid color-mix(in oklab, var(--accent), transparent 55%);
		border-radius: 50%;
		box-shadow:
			0 0 24px color-mix(in oklab, var(--accent), transparent 70%) inset,
			0 0 12px color-mix(in oklab, var(--accent), transparent 80%);
	}
	.pt-ring.r1 {
		animation: pt-ring-1 5s linear infinite;
	}
	.pt-ring.r2 {
		animation: pt-ring-2 7s linear infinite reverse;
	}
	.pt-ring.r3 {
		animation: pt-ring-3 9s linear infinite;
		border-color: color-mix(in oklab, var(--accent), transparent 60%);
	}
	@keyframes pt-ring-1 {
		from {
			transform: rotateX(70deg) rotateZ(0deg);
		}
		to {
			transform: rotateX(70deg) rotateZ(360deg);
		}
	}
	@keyframes pt-ring-2 {
		from {
			transform: rotateY(70deg) rotateZ(0deg);
		}
		to {
			transform: rotateY(70deg) rotateZ(360deg);
		}
	}
	@keyframes pt-ring-3 {
		from {
			transform: rotateX(60deg) rotateZ(30deg);
		}
		to {
			transform: rotateX(60deg) rotateZ(390deg);
		}
	}

	.pt-cube {
		position: absolute;
		top: 50%;
		left: 50%;
		width: 80px;
		height: 80px;
		margin: -40px 0 0 -40px;
	}

	.pt-readout {
		position: absolute;
		top: calc(50% + 180px);
		left: 50%;
		transform: translateX(-50%);
		display: flex;
		gap: 10px;
		align-items: center;
		font-family: var(--font-mono);
		font-size: 11px;
		letter-spacing: 0.16em;
		text-transform: uppercase;
		color: var(--muted);
		white-space: nowrap;
		/* The overlay clips at the viewport, and the destination path is the one part
		   with no length bound: a long slug under /it/ runs past 700px and loses its
		   ends off both sides. Bound the row and let the path itself give way. */
		max-width: min(90vw, 760px);
		padding: 0 var(--page-x);
		box-sizing: border-box;
	}
	.pt-frame {
		display: inline-flex;
		align-items: center;
		gap: 10px;
		flex: none;
	}
	.pt-readout .pt-k {
		color: var(--muted);
	}
	.pt-readout .pt-v {
		color: var(--ink);
	}
	.pt-readout .pt-hex {
		color: var(--accent);
		letter-spacing: 0.1em;
	}
	.pt-readout .pt-sep {
		opacity: 0.45;
	}
	.pt-readout .pt-target {
		color: var(--accent);
		/* min-width: 0 is what actually lets a flex child shrink below its content. */
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	@media (max-width: 560px) {
		/* Give the whole row to the path: the frame counter is decoration. */
		.pt-frame {
			display: none;
		}
		.pt-readout {
			font-size: 10px;
			letter-spacing: 0.1em;
		}
	}

	.pt-bar {
		position: absolute;
		top: calc(50% + 220px);
		left: 50%;
		transform: translateX(-50%);
		width: 240px;
		height: 2px;
		background: color-mix(in oklab, var(--ink), transparent 88%);
		overflow: hidden;
	}
	.pt-bar-fill {
		position: absolute;
		top: 0;
		bottom: 0;
		left: -40%;
		width: 40%;
		background: linear-gradient(90deg, transparent, var(--accent), transparent);
		animation: pt-bar-sweep 1.4s ease-in-out infinite;
	}
	@keyframes pt-bar-sweep {
		0% {
			left: -40%;
		}
		100% {
			left: 100%;
		}
	}

	.pt-corner {
		position: absolute;
		width: 24px;
		height: 24px;
		border: 1px solid var(--accent);
		opacity: 0.7;
	}
	.pt-corner.tl {
		top: 24px;
		left: 24px;
		border-right: 0;
		border-bottom: 0;
	}
	.pt-corner.tr {
		top: 24px;
		right: 24px;
		border-left: 0;
		border-bottom: 0;
	}
	.pt-corner.bl {
		bottom: 24px;
		left: 24px;
		border-right: 0;
		border-top: 0;
	}
	.pt-corner.br {
		bottom: 24px;
		right: 24px;
		border-left: 0;
		border-top: 0;
	}

	:global(.motion-off) .page-transition {
		display: none;
	}

	@media print {
		.page-transition {
			display: none !important;
		}
	}
</style>
