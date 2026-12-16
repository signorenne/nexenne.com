<script lang="ts">
	import { onMount } from 'svelte';
	import { tweaks, type Tweaks } from '#lib/tweaks.ts';
	import { SITE } from '#lib/data.ts';
	import { fill, t } from '#lib/i18n.ts';
	import { modKey } from '#lib/stores/platform.ts';
	import Eyebrow from './Eyebrow.svelte';
	import { nextFab, type FabScroll } from '#lib/fab.ts';

	let open = $state(false);
	let panelEl: HTMLDivElement | undefined = $state();
	let fabEl: HTMLButtonElement | undefined = $state();

	// The button steps out of the way while the page scrolls down (src/lib/fab.ts);
	// data-gear on html lets the buttons and panels above it drop into its slot.
	let fab: FabScroll = { hidden: false, lastY: 0, peakY: 0 };
	let away = $state(false);
	const STACK = '.tweaks-fab, .guide-fab, .totop-fab';
	let held = false;

	/** Keyboard focus on the button; an engine without :focus-visible counts none. */
	function keyboardFocused(): boolean {
		try {
			return !!fabEl?.matches(':focus-visible');
		} catch {
			return false;
		}
	}

	function placeFab() {
		const root = document.documentElement;
		fab = nextFab(fab, {
			y: window.scrollY,
			maxY: root.scrollHeight - window.innerHeight,
			open,
			focused: keyboardFocused(),
			held
		});
		if (fab.hidden === away) return;
		away = fab.hidden;
		if (away) root.setAttribute('data-gear', 'away');
		else root.removeAttribute('data-gear');
	}

	$effect(() => {
		void open;
		placeFab();
	});

	function onPointerOver(e: PointerEvent) {
		if ((e.target as Element).closest?.(STACK)) held = true;
	}

	function onPointerOut(e: PointerEvent) {
		if (!held || (e.relatedTarget as Element | null)?.closest?.(STACK)) return;
		held = false;
		placeFab();
	}

	const THEMES = [
		{ value: 'system' as const, labelKey: 'tweaks.theme.auto' },
		{ value: 'dark' as const, labelKey: 'tweaks.theme.dark' },
		{ value: 'light' as const, labelKey: 'tweaks.theme.light' }
	];

	const ACCENTS: { value: Tweaks['accent']; hex: string; labelKey: string }[] = [
		{ value: 'violet', hex: '#7c5cff', labelKey: 'tweaks.accent.violet' },
		{ value: 'cyan', hex: '#5ad8ff', labelKey: 'tweaks.accent.cyan' },
		{ value: 'coral', hex: '#ff5b3a', labelKey: 'tweaks.accent.coral' },
		{ value: 'lime', hex: '#b6ff3a', labelKey: 'tweaks.accent.lime' },
		{ value: 'amber', hex: '#f3a635', labelKey: 'tweaks.accent.amber' }
	];

	const FONTS: { value: Tweaks['font']; labelKey: string; hintKey: string }[] = [
		{ value: 'mono-sans', labelKey: 'tweaks.font.mono-sans', hintKey: 'tweaks.font.default' },
		{ value: 'serif-sans', labelKey: 'tweaks.font.serif-sans', hintKey: 'tweaks.font.editorial' },
		{ value: 'all-sans', labelKey: 'tweaks.font.all-sans', hintKey: 'tweaks.font.technical' },
		{ value: 'serif-mono', labelKey: 'tweaks.font.serif-mono', hintKey: 'tweaks.font.literary' }
	];

	function set<K extends keyof Tweaks>(key: K, value: Tweaks[K]) {
		tweaks.update((t) => ({ ...t, [key]: value }));
	}

	function onKey(e: KeyboardEvent) {
		if (e.key === 'Escape' && open) {
			e.preventDefault();
			open = false;
		}
	}

	onMount(() => {
		window.addEventListener('keydown', onKey);
		window.addEventListener('scroll', placeFab, { passive: true });
		return () => {
			window.removeEventListener('keydown', onKey);
			window.removeEventListener('scroll', placeFab);
			document.documentElement.removeAttribute('data-gear');
		};
	});

	function onClickOutside(e: MouseEvent) {
		if (!open || !panelEl) return;
		const target = e.target as Node | null;
		if (target && !panelEl.contains(target)) open = false;
	}
</script>

<svelte:window onclick={onClickOutside} onpointerover={onPointerOver} onpointerout={onPointerOut} />

<button
	bind:this={fabEl}
	class="tweaks-fab"
	class:is-open={open}
	class:is-away={away}
	onfocusin={placeFab}
	onclick={(e) => {
		e.stopPropagation();
		open = !open;
	}}
	aria-label={$t('a11y.tweaksOpen')}
	aria-expanded={open}
	data-hover
>
	<svg
		width="18"
		height="18"
		viewBox="0 0 24 24"
		fill="none"
		stroke="currentColor"
		stroke-width="2"
		stroke-linecap="round"
		stroke-linejoin="round"
		aria-hidden="true"
	>
		<line x1="4" y1="6" x2="11" y2="6" />
		<line x1="15" y1="6" x2="20" y2="6" />
		<line x1="4" y1="12" x2="6" y2="12" />
		<line x1="10" y1="12" x2="20" y2="12" />
		<line x1="4" y1="18" x2="14" y2="18" />
		<line x1="18" y1="18" x2="20" y2="18" />
		<circle cx="13" cy="6" r="2" />
		<circle cx="8" cy="12" r="2" />
		<circle cx="16" cy="18" r="2" />
	</svg>
</button>

{#if open}
	<div
		bind:this={panelEl}
		class="tweaks-panel"
		role="dialog"
		aria-modal="false"
		aria-label={$t('a11y.tweaks')}
	>
		<header class="tw-head">
			<Eyebrow size="sm">{$t('tweaks.title')} · {SITE.revision}</Eyebrow>
			<button class="tw-close" onclick={() => (open = false)} aria-label={$t('a11y.close')}>
				×
			</button>
		</header>

		<section class="tw-section">
			<div class="tw-label">{$t('tweaks.theme')}</div>
			<div class="tw-row">
				{#each THEMES as opt (opt.value)}
					<button
						class="tw-chip"
						class:is-on={$tweaks.theme === opt.value}
						onclick={() => set('theme', opt.value)}
						data-hover
					>
						{$t(opt.labelKey)}
					</button>
				{/each}
			</div>
		</section>

		<section class="tw-section">
			<div class="tw-label">{$t('tweaks.accent')}</div>
			<div class="tw-row">
				{#each ACCENTS as a (a.value)}
					<button
						class="tw-swatch"
						class:is-on={$tweaks.accent === a.value}
						style="background: {a.hex};"
						onclick={() => set('accent', a.value)}
						aria-label={$t(a.labelKey)}
						title={$t(a.labelKey)}
						data-hover
					>
						<span class="tw-swatch-ring" aria-hidden="true"></span>
					</button>
				{/each}
			</div>
		</section>

		<section class="tw-section">
			<div class="tw-label">{$t('tweaks.font')}</div>
			<div class="tw-col">
				{#each FONTS as f (f.value)}
					<button
						class="tw-row-item"
						class:is-on={$tweaks.font === f.value}
						onclick={() => set('font', f.value)}
						data-hover
					>
						<span>{$t(f.labelKey)}</span>
						<span class="tw-hint">{$t(f.hintKey)}</span>
					</button>
				{/each}
			</div>
		</section>

		<section class="tw-section">
			<div class="tw-label">{$t('tweaks.motion')}</div>
			<button
				class="tw-toggle"
				class:is-on={$tweaks.motion}
				onclick={() => set('motion', !$tweaks.motion)}
				data-hover
				aria-pressed={$tweaks.motion}
			>
				<span class="tw-toggle-track"><span class="tw-toggle-knob"></span></span>
				<span>{$tweaks.motion ? $t('tweaks.motion.on') : $t('tweaks.motion.off')}</span>
			</button>
		</section>

		<section class="tw-section">
			<div class="tw-label">{$t('tweaks.resizehud')}</div>
			<button
				class="tw-toggle"
				class:is-on={$tweaks.resizeHud}
				onclick={() => set('resizeHud', !$tweaks.resizeHud)}
				data-hover
				aria-pressed={$tweaks.resizeHud}
			>
				<span class="tw-toggle-track"><span class="tw-toggle-knob"></span></span>
				<span>{$tweaks.resizeHud ? $t('tweaks.motion.on') : $t('tweaks.motion.off')}</span>
			</button>
		</section>

		<footer class="tw-foot">
			<span class="mono small muted">{fill($t('tweaks.foot'), { mod: $modKey })}</span>
		</footer>
	</div>
{/if}

<style>
	@media print {
		.tweaks-fab {
			display: none !important;
		}
		.tweaks-panel {
			display: none !important;
		}
	}
	.tweaks-fab {
		position: fixed;
		right: var(--fab-edge);
		bottom: var(--fab-edge);
		z-index: 80;
		width: var(--fab-size);
		height: var(--fab-size);
		display: grid;
		place-items: center;
		background: var(--accent);
		color: var(--accent-ink);
		border: 1px solid var(--accent);
		border-radius: 50%;
		cursor: pointer;
		box-shadow:
			0 8px 24px -8px color-mix(in oklab, var(--accent), transparent 60%),
			0 0 0 4px color-mix(in oklab, var(--accent), transparent 88%);
		/* Same layer pin and hover curve as the other two FABs: see NavGuide.svelte
		   for why --ease-out is wrong here and why the layer has to be held. */
		will-change: transform, translate;
		transition:
			transform var(--t-fast) var(--ease),
			translate var(--t-med) var(--ease),
			box-shadow var(--t-fast) var(--ease),
			filter var(--t-fast) var(--ease);
	}
	/* Away while the page scrolls down: below the edge, ring and shadow included. */
	.tweaks-fab.is-away {
		translate: 0 calc(100% + var(--fab-edge) + 32px);
	}
	:global(.motion-off) .tweaks-fab {
		transition-property: transform, box-shadow, filter;
	}
	/* Mouse-only: on touch the :hover state sticks after a tap, leaving the gear
	   frozen at a slight rotation. Gate the hover transform to hover-capable devices. */
	@media (hover: hover) {
		.tweaks-fab:hover {
			transform: rotate(-12deg) scale(1.05);
			filter: brightness(1.05);
		}
	}
	.tweaks-fab.is-open {
		transform: rotate(45deg);
	}
	.tweaks-panel {
		position: fixed;
		right: var(--fab-edge);
		/* Opens above every stacked FAB so the panel never covers a button. */
		bottom: var(--fab-slot-panel);
		z-index: 79;
		width: min(320px, calc(100vw - 2 * var(--fab-edge)));
		max-height: calc(100vh - 120px);
		overflow-y: auto;
		background: var(--bg-elev);
		border: 1px solid var(--line-2);
		border-radius: var(--r-md);
		box-shadow: var(--shadow);
		padding: 14px;
		display: flex;
		flex-direction: column;
		gap: 14px;
		animation: tw-pop 260ms var(--ease-out);
		font-family: var(--font-mono);
	}
	@keyframes tw-pop {
		from {
			transform: translateY(8px) scale(0.98);
			opacity: 0;
		}
		to {
			transform: none;
			opacity: 1;
		}
	}
	.tw-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding-bottom: 10px;
		border-bottom: 1px dashed var(--line);
	}
	.tw-close {
		width: 26px;
		height: 26px;
		display: grid;
		place-items: center;
		font-size: 18px;
		line-height: 1;
		color: var(--muted);
		border-radius: 6px;
		transition:
			color var(--t-med) var(--ease-out),
			background var(--t-med) var(--ease-out);
	}
	.tw-close:hover {
		color: var(--ink);
		background: var(--bg);
	}
	.tw-section {
		display: grid;
		gap: 8px;
	}
	.tw-label {
		font-size: 10px;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--muted);
	}
	.tw-row {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}
	.tw-col {
		display: flex;
		flex-direction: column;
		gap: 4px;
	}
	.tw-chip {
		padding: 6px 12px;
		border: 1px solid var(--line);
		border-radius: var(--r-pill);
		background: var(--bg);
		color: var(--ink-2);
		font-family: var(--font-mono);
		font-size: 11px;
		letter-spacing: 0.04em;
		cursor: pointer;
		transition:
			border-color var(--t-med) var(--ease-out),
			color var(--t-med) var(--ease-out),
			background var(--t-med) var(--ease-out),
			transform var(--t-med) var(--ease-out);
	}
	.tw-chip:hover {
		border-color: var(--ink);
		color: var(--ink);
		transform: translateY(-1px);
	}
	.tw-chip.is-on {
		border-color: var(--accent);
		color: var(--accent);
		background: color-mix(in oklab, var(--accent), transparent 90%);
	}
	.tw-swatch {
		width: 30px;
		height: 30px;
		border-radius: 50%;
		border: 1px solid var(--line);
		cursor: pointer;
		position: relative;
		transition:
			transform var(--t-med) var(--ease-out),
			border-color var(--t-med) var(--ease-out);
	}
	.tw-swatch:hover {
		transform: rotate(-12deg) scale(1.08);
	}
	.tw-swatch .tw-swatch-ring {
		position: absolute;
		inset: -5px;
		border-radius: 50%;
		border: 1.5px solid transparent;
		transition: border-color var(--t-med) var(--ease-out);
		pointer-events: none;
	}
	.tw-swatch.is-on .tw-swatch-ring {
		border-color: var(--ink);
	}
	.tw-row-item {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		padding: 9px 12px;
		border: 1px solid var(--line);
		border-radius: 8px;
		background: var(--bg);
		color: var(--ink-2);
		font-family: var(--font-mono);
		font-size: 12px;
		text-align: left;
		cursor: pointer;
		transition:
			border-color var(--t-med) var(--ease-out),
			color var(--t-med) var(--ease-out),
			background var(--t-med) var(--ease-out),
			transform var(--t-med) var(--ease-out);
	}
	.tw-row-item:hover {
		border-color: var(--ink);
		color: var(--ink);
		transform: translateX(2px);
	}
	.tw-row-item.is-on {
		border-color: var(--accent);
		color: var(--accent);
		background: color-mix(in oklab, var(--accent), transparent 92%);
	}
	.tw-row-item .tw-hint {
		font-size: 10px;
		color: var(--muted);
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}
	.tw-toggle {
		display: inline-flex;
		align-items: center;
		gap: 12px;
		padding: 6px 14px 6px 6px;
		border: 1px solid var(--line);
		border-radius: var(--r-pill);
		background: var(--bg);
		color: var(--ink-2);
		font-family: var(--font-mono);
		font-size: 12px;
		cursor: pointer;
		transition:
			border-color var(--t-med) var(--ease-out),
			color var(--t-med) var(--ease-out);
	}
	.tw-toggle:hover {
		border-color: var(--ink);
		color: var(--ink);
	}
	.tw-toggle-track {
		position: relative;
		width: 36px;
		height: 20px;
		border-radius: 999px;
		background: var(--bg-soft);
		border: 1px solid var(--line);
		transition:
			background var(--t-med) var(--ease-out),
			border-color var(--t-med) var(--ease-out);
	}
	.tw-toggle-knob {
		position: absolute;
		top: 1px;
		left: 1px;
		width: 16px;
		height: 16px;
		border-radius: 50%;
		background: var(--muted);
		transition:
			left var(--t-med) var(--ease-out),
			background var(--t-med) var(--ease-out);
	}
	.tw-toggle.is-on .tw-toggle-track {
		background: color-mix(in oklab, var(--accent), transparent 75%);
		border-color: var(--accent);
	}
	.tw-toggle.is-on .tw-toggle-knob {
		left: 17px;
		background: var(--accent);
	}
	.tw-foot {
		padding-top: 10px;
		border-top: 1px dashed var(--line);
		text-align: center;
	}
	@media (max-width: 720px) {
		/* Full-width panel on narrow phones. */
		.tweaks-panel {
			left: var(--fab-edge);
			right: var(--fab-edge);
			width: auto;
		}
	}
	@media (hover: none) {
		[data-hover]:hover {
			transform: none;
		}
	}
	/* The gear's open ("X") rotation is a class state, not a hover effect, so it
	   must survive the touch reset above. */
	.tweaks-fab.is-open {
		transform: rotate(45deg) !important;
	}
</style>
