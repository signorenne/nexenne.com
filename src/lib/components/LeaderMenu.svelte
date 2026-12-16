<script lang="ts">
	import { onMount } from 'svelte';
	import { get } from 'svelte/store';
	import { lgoto } from '#lib/paths.ts';
	import { cycleTheme } from '#lib/tweaks.ts';
	import { switchLanguage } from '#lib/stores/pageFlash.ts';
	import { showToast } from '#lib/stores/toast.ts';
	import { t } from '#lib/i18n.ts';
	import { contactEmail } from '#lib/contact.ts';

	interface Props {
		open?: boolean;
		paletteOpen?: boolean;
		onOpenPalette?: () => void;
	}

	let { open = $bindable(false), paletteOpen = false, onOpenPalette = () => {} }: Props = $props();

	interface Node {
		key: string;
		label: string;
		glyph?: string;
		run?: () => void;
		children?: Node[];
	}

	function nav(path: string) {
		return () => lgoto(path);
	}
	function copyEmail() {
		try {
			navigator.clipboard?.writeText(contactEmail());
			showToast(get(t)('toast.email'), { tone: 'success' });
		} catch {
			showToast(get(t)('toast.copyfail'), { tone: 'error' });
		}
	}

	// Reactive so the labels follow the active language. Rebuilt on language change;
	// the menu resets to ROOT whenever it opens, so the open stack picks up the
	// new strings on the next open.
	let ROOT = $derived([
		{
			key: 'g',
			label: $t('leader.goto'),
			glyph: '→',
			children: [
				{ key: 'h', label: $t('leader.home'), glyph: '→', run: nav('/') },
				{ key: 'w', label: $t('leader.work'), glyph: '◆', run: nav('/work/') },
				{ key: 'b', label: $t('leader.blog'), glyph: '✎', run: nav('/blog/') },
				{ key: 's', label: $t('leader.services'), glyph: '→', run: nav('/services/') },
				{ key: 'a', label: $t('leader.about'), glyph: '→', run: nav('/about/') },
				{ key: 'r', label: $t('leader.resume'), glyph: '→', run: nav('/resume/') },
				{ key: 'c', label: $t('leader.contact'), glyph: '→', run: nav('/contact/') },
				{ key: 'u', label: $t('leader.uses'), glyph: '→', run: nav('/uses/') },
				{ key: 'n', label: $t('leader.now'), glyph: '→', run: nav('/now/') },
				{ key: 'x', label: $t('leader.terminal'), glyph: '▣', run: nav('/terminal/') },
				{ key: 'k', label: $t('leader.brand'), glyph: '▢', run: nav('/brand/') },
				{ key: 'o', label: $t('leader.colophon'), glyph: '→', run: nav('/colophon/') }
			]
		},
		{ key: 's', label: $t('leader.search'), glyph: '⌕', run: () => onOpenPalette() },
		{ key: 't', label: $t('leader.theme'), glyph: '○', run: cycleTheme },
		{ key: 'l', label: $t('leader.lang'), glyph: '⇄', run: switchLanguage },
		{ key: 'e', label: $t('leader.email'), glyph: '@', run: copyEmail }
	] satisfies Node[]);

	// Stack of menu levels; first entry is always ROOT.
	// Reset to [ROOT] whenever the menu opens (see onKey/reset), so this initial
	// value is never rendered; kept empty to avoid reading ROOT before it's built.
	let levels: Node[][] = $state([]);
	let crumbs: string[] = $state([]);
	let current = $derived(levels[levels.length - 1]);

	function reset() {
		open = false;
		levels = [ROOT];
		crumbs = [];
	}

	function back() {
		if (levels.length > 1) {
			levels = levels.slice(0, -1);
			crumbs = crumbs.slice(0, -1);
		} else {
			reset();
		}
	}

	function choose(node: Node) {
		if (node.children) {
			levels = [...levels, node.children];
			crumbs = [...crumbs, node.key];
		} else if (node.run) {
			node.run();
			reset();
		}
	}

	function isTyping(target: EventTarget | null): boolean {
		const el = target as HTMLElement | null;
		if (!el) return false;
		const tag = el.tagName;
		return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
	}

	function onKey(e: KeyboardEvent) {
		if (e.metaKey || e.ctrlKey || e.altKey) return;

		if (!open) {
			// Space is the leader, but only when not typing and no other overlay is up.
			if (e.key === ' ' && !paletteOpen && !isTyping(e.target)) {
				e.preventDefault();
				levels = [ROOT];
				crumbs = [];
				open = true;
				(document.activeElement as HTMLElement | null)?.blur?.();
			}
			return;
		}

		// Menu is open, so capture every key.
		e.preventDefault();
		if (e.key === 'Escape' || e.key === ' ') {
			reset();
			return;
		}
		if (e.key === 'Backspace') {
			back();
			return;
		}
		const node = current.find((n) => n.key === e.key.toLowerCase());
		if (node) choose(node);
	}

	onMount(() => {
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	});
</script>

{#if open}
	<div class="leader-overlay" onclick={reset} role="presentation">
		<div class="leader-panel" onclick={(e) => e.stopPropagation()} role="none">
			<div class="leader-head">
				<span class="leader-crumb">
					<kbd>SPC</kbd>
					{#each crumbs as c (c)}
						<span class="leader-sep">›</span><kbd>{c}</kbd>
					{/each}
				</span>
				<span class="leader-tip">
					<kbd>esc</kbd>
					{$t('leader.close')} · <kbd>⌫</kbd>
					{$t('leader.back')}
				</span>
			</div>
			<div class="leader-grid">
				{#each current as n (n.key)}
					<button class="leader-item" onclick={() => choose(n)} data-hover>
						<kbd class="leader-key">{n.key === ' ' ? 'SPC' : n.key}</kbd>
						<span class="leader-glyph">{n.glyph ?? ''}</span>
						<span class="leader-label">{n.label}{n.children ? '' : ''}</span>
						{#if n.children}<span class="leader-more">›</span>{/if}
					</button>
				{/each}
			</div>
		</div>
	</div>
{/if}

<style>
	/* Leader (which-key) menu. */
	.leader-overlay {
		position: fixed;
		inset: 0;
		z-index: 100;
		display: flex;
		align-items: flex-end;
		background: color-mix(in oklab, var(--bg), transparent 55%);
		backdrop-filter: blur(3px);
		-webkit-backdrop-filter: blur(3px);
		animation: fade-in var(--t-fast) var(--ease);
	}
	.leader-panel {
		width: 100%;
		max-width: var(--max-w);
		margin: 0 auto;
		background: var(--bg-elev);
		border: 1px solid var(--line-2);
		border-bottom: 0;
		border-radius: var(--r-md) var(--r-md) 0 0;
		box-shadow: var(--shadow);
		padding: 14px clamp(14px, 3vw, 28px) 18px;
		font-family: var(--font-mono);
		animation: leader-rise 200ms var(--ease-out);
	}
	@keyframes leader-rise {
		from {
			transform: translateY(16px);
			opacity: 0;
		}
		to {
			transform: none;
			opacity: 1;
		}
	}
	.leader-head {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 12px;
		padding-bottom: 12px;
		margin-bottom: 12px;
		border-bottom: 1px dashed var(--line);
		font-size: 11px;
		color: var(--muted);
		letter-spacing: 0.04em;
	}
	.leader-crumb {
		display: inline-flex;
		align-items: center;
		gap: 6px;
	}
	.leader-crumb .leader-sep {
		color: var(--muted);
		opacity: 0.6;
	}
	.leader-tip {
		display: inline-flex;
		align-items: center;
		gap: 4px;
	}
	.leader-head kbd,
	.leader-key {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-width: 18px;
		height: 18px;
		padding: 0 5px;
		border: 1px solid var(--line);
		background: var(--bg);
		border-radius: 4px;
		font-family: var(--font-mono);
		font-size: 10px;
		color: var(--ink);
	}
	.leader-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
		gap: 4px;
	}
	.leader-item {
		display: grid;
		grid-template-columns: auto auto 1fr auto;
		align-items: center;
		gap: 10px;
		padding: 8px 10px;
		background: transparent;
		border: 1px solid transparent;
		border-radius: 8px;
		cursor: pointer;
		text-align: left;
		color: var(--ink-2);
		font-size: 13px;
		transition:
			background var(--t-fast) var(--ease),
			border-color var(--t-fast) var(--ease),
			color var(--t-fast) var(--ease);
	}
	.leader-item:hover,
	.leader-item:focus-visible {
		background: color-mix(in oklab, var(--accent), transparent 90%);
		border-color: color-mix(in oklab, var(--accent), transparent 70%);
		color: var(--ink);
		outline: none;
	}
	.leader-item .leader-key {
		background: color-mix(in oklab, var(--accent), transparent 84%);
		border-color: color-mix(in oklab, var(--accent), transparent 60%);
		color: var(--accent);
		font-weight: 600;
	}
	.leader-item .leader-glyph {
		color: var(--muted);
		font-size: 12px;
		width: 14px;
		text-align: center;
	}
	.leader-item .leader-label {
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.leader-item .leader-more {
		color: var(--muted);
		opacity: 0.7;
	}
	@media (max-width: 600px) {
		.leader-grid {
			grid-template-columns: 1fr 1fr;
		}
		.leader-panel {
			padding: 12px 12px 16px;
		}
	}
</style>
