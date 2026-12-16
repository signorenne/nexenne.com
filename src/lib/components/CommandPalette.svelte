<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { get } from 'svelte/store';
	import { lgoto, lpath } from '#lib/paths.ts';
	import { cycleTheme } from '#lib/tweaks.ts';
	import { SITE } from '#lib/data.ts';
	import { contactEmail } from '#lib/contact.ts';
	import { t, lang } from '#lib/i18n.ts';
	import type { Lang } from '#lib/i18n.ts';
	import { modKey } from '#lib/stores/platform.ts';
	import { showToast } from '#lib/stores/toast.ts';

	interface Props {
		open?: boolean;
		onClose: () => void;
	}

	let { open = false, onClose }: Props = $props();

	interface Seg {
		t: string;
		hit: boolean;
	}
	interface Item {
		group: string;
		glyph: string;
		label: string;
		hint: string;
		run: () => void;
		// Page or article body text (original case), used to build snippets.
		search?: string;
		// Lowercased body text, precomputed once, for fast matching.
		searchLow?: string;
		// Label split into highlighted segments (when a query is active).
		labelSegs?: Seg[];
		// Contextual excerpt around a body match, highlighted.
		snippet?: Seg[];
	}

	interface IndexEntry {
		text: string;
		low: string;
	}

	interface Article {
		kind: 'post' | 'work';
		path: string;
		lang: string;
		title: string;
		hint: string;
	}

	/**
	 * Split text into highlighted and plain segments for every occurrence of the
	 * needle, so the template can wrap matches without using innerHTML.
	 *
	 * @param text   The text to split.
	 * @param needle The lowercased term to highlight.
	 * @return An ordered list of segments, each flagged as a hit or plain text.
	 */
	function toSegs(text: string, needle: string): Seg[] {
		if (!needle) return [{ t: text, hit: false }];
		const low = text.toLowerCase();
		const out: Seg[] = [];
		let i = 0;
		let idx = low.indexOf(needle);
		while (idx !== -1) {
			if (idx > i) out.push({ t: text.slice(i, idx), hit: false });
			out.push({ t: text.slice(idx, idx + needle.length), hit: true });
			i = idx + needle.length;
			idx = low.indexOf(needle, i);
		}
		if (i < text.length) out.push({ t: text.slice(i), hit: false });
		return out;
	}

	/**
	 * Build a short excerpt (about 100 characters) around the first body match,
	 * with the matched term highlighted, for display under a result.
	 *
	 * @param text   The full body text to excerpt from.
	 * @param low    The same text lowercased, precomputed with the index.
	 * @param needle The lowercased term to locate and highlight.
	 * @return Highlighted segments for the excerpt, or an empty array if no match.
	 */
	function toSnippet(text: string, low: string, needle: string): Seg[] {
		const i = low.indexOf(needle);
		if (i === -1) return [];
		const R = 50;
		const s = Math.max(0, i - R);
		const e = Math.min(text.length, i + needle.length + R);
		let pre = text.slice(s, i);
		let post = text.slice(i + needle.length, e);
		if (s > 0) {
			const sp = pre.indexOf(' ');
			pre = '...' + (sp >= 0 ? pre.slice(sp + 1) : pre);
		}
		if (e < text.length) {
			const sp = post.lastIndexOf(' ');
			post = (sp >= 0 ? post.slice(0, sp) : post) + '...';
		}
		return toSegs(pre + text.slice(i, i + needle.length) + post, needle);
	}

	let q = $state('');
	let active = $state(0);
	let inputEl: HTMLInputElement | undefined = $state();

	// Search text keyed by "lang:path", with a lowercase copy precomputed once so
	// per-keystroke matching never re-lowercases the bodies: pages from a
	// language's index, loaded the first time the palette opens in it, and
	// articles from its text file, loaded on the first query.
	let searchIndex: Record<string, IndexEntry> = $state({});
	let articles: Article[] = $state([]);
	const requested: Record<string, boolean> = {};

	const indexEntry = (text: string): IndexEntry => ({ text, low: text.toLowerCase() });

	function keepHighlight(update: () => void) {
		const highlighted = items[active]?.label;
		update();
		active = Math.max(
			0,
			items.findIndex((it) => it.label === highlighted)
		);
	}

	async function fetchOnce<T>(key: string, url: string): Promise<T | null> {
		if (requested[key]) return null;
		requested[key] = true;
		try {
			const res = await fetch(url);
			if (res.ok) return (await res.json()) as T;
		} catch {
			requested[key] = false;
			return null;
		}
		requested[key] = false;
		return null;
	}

	async function loadIndex(lng: Lang) {
		const entries = await fetchOnce<
			Array<{
				path: string;
				title: string;
				text: string;
				kind: 'page' | Article['kind'];
				hint: string;
			}>
		>(`index:${lng}`, lpath('/search.json', lng));
		if (!entries) return;
		keepHighlight(() => {
			const map = { ...searchIndex };
			const list = articles.filter((a) => a.lang !== lng);
			for (const e of entries) {
				if (e.kind === 'page') map[`${lng}:${e.path}`] = indexEntry(e.text);
				else list.push({ kind: e.kind, path: e.path, lang: lng, title: e.title, hint: e.hint });
			}
			searchIndex = map;
			articles = list;
		});
	}

	async function loadTexts(lng: Lang) {
		const texts = await fetchOnce<Array<{ path: string; text: string }>>(
			`text:${lng}`,
			lpath('/search-text.json', lng)
		);
		if (!texts) return;
		keepHighlight(() => {
			const map = { ...searchIndex };
			for (const { path, text } of texts) map[`${lng}:${path}`] = indexEntry(text);
			searchIndex = map;
		});
	}

	let panelEl: HTMLElement | undefined = $state();
	let prevFocus: HTMLElement | null = null;
	let wasOpen = false;

	function nav(path: string) {
		lgoto(path);
	}

	function copyEmail() {
		try {
			navigator.clipboard?.writeText(contactEmail());
			showToast(get(t)('toast.email'), { tone: 'success' });
		} catch {
			showToast(get(t)('toast.copyfail'), { tone: 'error' });
		}
	}

	function computeItems(
		query: string,
		list: Article[],
		tt: (k: string) => string,
		idx: Record<string, IndexEntry>,
		lng: string,
		mod: string
	): Item[] {
		const GO = tt('cmd.group.go');
		const PROJ = tt('cmd.group.projects');
		const WRITING = tt('cmd.group.writing');
		const ACTIONS = tt('cmd.group.actions');

		// Carry the query so the destination scrolls to / highlights the match.
		const qs = query.trim() ? `?q=${encodeURIComponent(query.trim())}` : '';
		// No hint here: the "G H"-style chords only work with the palette closed,
		// so showing them next to entries was misleading.
		const page = (label: string, path: string): Item => {
			const entry = idx[`${lng}:${path}`];
			return {
				group: GO,
				glyph: '→',
				label,
				hint: '',
				run: () => nav(`${path}${qs}`),
				search: entry?.text,
				searchLow: entry?.low
			};
		};
		const pages: Item[] = [
			page(tt('cmd.go.home'), '/'),
			page(tt('cmd.go.work'), '/work/'),
			page(tt('cmd.go.blog'), '/blog/'),
			page(tt('cmd.go.services'), '/services/'),
			page(tt('cmd.go.about'), '/about/'),
			page(tt('cmd.go.resume'), '/resume/'),
			page(tt('cmd.go.contact'), '/contact/'),
			page(tt('cmd.go.uses'), '/uses/'),
			page(tt('cmd.go.now'), '/now/'),
			page(tt('cmd.go.brand'), '/brand/'),
			page(tt('cmd.go.terminal'), '/terminal/')
		];
		const article = (a: Article, group: string, glyph: string): Item => {
			const entry = idx[`${lng}:${a.path}`];
			return {
				group,
				glyph,
				label: a.title,
				hint: a.hint,
				run: () => nav(`${a.path}${qs}`),
				search: entry?.text,
				searchLow: entry?.low
			};
		};
		const inLang = (kind: Article['kind']) => list.filter((a) => a.kind === kind && a.lang === lng);
		const projects: Item[] = inLang('work').map((a) => article(a, PROJ, '◆'));
		const postItems: Item[] = inLang('post').map((a) => article(a, WRITING, '✎'));
		const actions: Item[] = [
			{
				group: ACTIONS,
				glyph: '○',
				label: tt('cmd.action.theme'),
				hint: `${mod} J`,
				run: cycleTheme
			},
			{
				group: ACTIONS,
				glyph: '○',
				label: tt('cmd.action.email'),
				hint: `${mod} E`,
				run: copyEmail
			}
		];
		const all = [...pages, ...projects, ...postItems, ...actions];
		if (!query.trim()) return all;
		const needle = query.trim().toLowerCase();

		const scored: { item: Item; score: number }[] = [];
		for (const x of all) {
			const label = x.label.toLowerCase();
			const labelMatch = label.includes(needle);
			const bodyMatch = !!x.searchLow && x.searchLow.includes(needle);
			const groupMatch = x.group.toLowerCase().includes(needle);
			if (!labelMatch && !bodyMatch && !groupMatch) continue;

			const score = label.startsWith(needle) ? 3 : labelMatch ? 2 : bodyMatch ? 1 : 0;
			scored.push({
				score,
				item: {
					...x,
					labelSegs: toSegs(x.label, needle),
					// Show context only when the title doesn't already explain the match.
					snippet:
						bodyMatch && !labelMatch
							? toSnippet(x.search ?? '', x.searchLow ?? '', needle)
							: undefined
				}
			});
		}
		// Most relevant first; stable within equal scores (preserves group order).
		scored.sort((a, b) => b.score - a.score);
		return scored.map((s) => s.item);
	}

	let listEl: HTMLElement | undefined = $state();

	// Keep the active row visible as you arrow through a long, scrolling list.
	function scrollActiveIntoView() {
		tick().then(() => {
			listEl?.querySelector<HTMLElement>(`[data-idx="${active}"]`)?.scrollIntoView({
				block: 'nearest'
			});
		});
	}

	function onKey(e: KeyboardEvent) {
		if (!open) return;
		if (e.key === 'Tab') {
			// Trap focus inside the panel.
			const f = panelEl?.querySelectorAll<HTMLElement>(
				'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])'
			);
			if (f && f.length) {
				const first = f[0];
				const last = f[f.length - 1];
				const activeEl = document.activeElement;
				if (e.shiftKey && activeEl === first) {
					e.preventDefault();
					last.focus();
				} else if (!e.shiftKey && activeEl === last) {
					e.preventDefault();
					first.focus();
				}
			}
			return;
		}
		if (e.key === 'Escape') {
			e.preventDefault();
			onClose();
		} else if (e.key === 'ArrowDown') {
			e.preventDefault();
			active = Math.min(active + 1, items.length - 1);
			scrollActiveIntoView();
		} else if (e.key === 'ArrowUp') {
			e.preventDefault();
			active = Math.max(active - 1, 0);
			scrollActiveIntoView();
		} else if (e.key === 'Enter') {
			e.preventDefault();
			items[active]?.run();
			onClose();
		}
	}

	onMount(() => {
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	});

	function buildGroups(list: Item[]) {
		const grouped: Record<string, (Item & { _idx: number })[]> = {};
		list.forEach((it, i) => {
			(grouped[it.group] ??= []).push({ ...it, _idx: i });
		});
		return Object.entries(grouped);
	}

	$effect(() => {
		if (open) loadIndex($lang);
	});

	// On open: remember focus, reset, focus the input. On close: restore focus to
	// wherever the user was (e.g. the Nav search button) for keyboard/SR users.
	$effect.pre(() => {
		if (open !== wasOpen) {
			if (open) {
				prevFocus =
					typeof document !== 'undefined' ? (document.activeElement as HTMLElement) : null;
				q = '';
				active = 0;
				tick().then(() => inputEl?.focus());
			} else {
				prevFocus?.focus?.();
			}
			wasOpen = open;
		}
	});
	let items = $derived(computeItems(q, articles, $t, searchIndex, $lang, $modKey));
	// While searching, show one flat ranked list (so arrow-keys follow the visual
	// order and the best match is on top); when idle, show grouped shortcuts.
	let groups = $derived(
		q.trim()
			? [['', items.map((it, i) => ({ ...it, _idx: i }))] as [string, (Item & { _idx: number })[]]]
			: buildGroups(items)
	);
</script>

{#if open}
	<div
		class="cmd-overlay"
		onclick={onClose}
		onkeydown={(e) => e.key === 'Escape' && onClose()}
		role="dialog"
		aria-modal="true"
		tabindex="-1"
	>
		<div class="cmd-panel" onclick={(e) => e.stopPropagation()} role="none" bind:this={panelEl}>
			<input
				bind:this={inputEl}
				class="cmd-input"
				placeholder={$t('cmd.placeholder')}
				bind:value={q}
				oninput={() => {
					active = 0;
					loadTexts(get(lang));
				}}
			/>
			<div class="cmd-list" bind:this={listEl}>
				{#if items.length === 0}
					<div
						style="padding: 22px; font-family: var(--font-mono); color: var(--muted); font-size: 13px;"
					>
						{$t('cmd.empty')} "{q}". {$t('cmd.empty.hint')}
					</div>
				{:else}
					{#each groups as [group, list] (group)}
						<div>
							{#if group}<div class="cmd-group-title">{group}</div>{/if}
							{#each list as it (it.label)}
								<div
									class="cmd-item"
									data-idx={it._idx}
									class:is-active={it._idx === active}
									onmouseenter={() => (active = it._idx)}
									onclick={() => {
										it.run();
										onClose();
									}}
									role="button"
									tabindex="0"
									onkeydown={(e) => {
										if (e.key === 'Enter') {
											it.run();
											onClose();
										}
									}}
								>
									<span class="glyph">{it.glyph}</span>
									<span class="cmd-main">
										<span class="cmd-label">
											{#if it.labelSegs}{#each it.labelSegs as s, i (i)}{#if s.hit}<mark>
															{s.t}
														</mark>{:else}{s.t}{/if}{/each}{:else}{it.label}{/if}
										</span>
										{#if it.snippet && it.snippet.length}
											<span class="cmd-snippet">
												{#each it.snippet as s, i (i)}{#if s.hit}<mark>
															{s.t}
														</mark>{:else}{s.t}{/if}{/each}
											</span>
										{/if}
									</span>
									{#if it.hint}<span class="hint">{it.hint}</span>{/if}
								</div>
							{/each}
						</div>
					{/each}
				{/if}
			</div>
			<div class="cmd-footer">
				<span>
					<kbd>↑</kbd><kbd>↓</kbd>
					{$t('cmd.foot.nav')} · <kbd>↵</kbd>
					{$t('cmd.foot.select')} ·
					<kbd>esc</kbd>
					{$t('cmd.foot.close')}
				</span>
				<span>nexenne · {SITE.revision}</span>
			</div>
		</div>
	</div>
{/if}

<style>
	.cmd-overlay {
		position: fixed;
		inset: 0;
		background: color-mix(in oklab, var(--bg), transparent 35%);
		backdrop-filter: blur(8px);
		z-index: 100;
		display: grid;
		place-items: center;
		padding: 10vh 20px 20vh;
		animation: fade-in var(--t-fast) var(--ease);
	}
	.cmd-panel {
		width: min(680px, 100%);
		background: var(--bg-elev);
		border: 1px solid var(--line-2);
		border-radius: var(--r-md);
		box-shadow: var(--shadow);
		overflow: hidden;
		animation: cmd-pop 220ms var(--ease-out);
	}
	@keyframes cmd-pop {
		from {
			transform: translateY(6px) scale(0.98);
			opacity: 0;
		}
		to {
			transform: none;
			opacity: 1;
		}
	}
	.cmd-input {
		width: 100%;
		border: 0;
		padding: 18px 22px;
		font-family: var(--font-mono);
		font-size: 15px;
		background: transparent;
		color: var(--ink);
		border-bottom: 1px solid var(--line);
	}
	.cmd-input::placeholder {
		color: var(--muted);
	}
	.cmd-list {
		max-height: 56vh;
		overflow-y: auto;
	}
	.cmd-group-title {
		font-family: var(--font-mono);
		font-size: 10.5px;
		text-transform: uppercase;
		letter-spacing: 0.14em;
		color: var(--muted);
		padding: 14px 22px 6px;
	}
	.cmd-item {
		display: grid;
		grid-template-columns: 22px 1fr auto;
		gap: 12px;
		align-items: center;
		padding: 11px 22px;
		cursor: pointer;
		font-family: var(--font-mono);
		font-size: 13px;
		color: var(--ink-2);
	}
	.cmd-item .glyph {
		color: var(--muted);
	}
	.cmd-item .hint {
		font-size: 10.5px;
		color: var(--muted);
		align-self: center;
	}
	.cmd-main {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}
	.cmd-label {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.cmd-snippet {
		font-size: 11px;
		color: var(--muted);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.cmd-item mark {
		background: color-mix(in oklab, var(--accent) 30%, transparent);
		color: inherit;
		border-radius: 2px;
		padding: 0;
	}
	.cmd-item.is-active mark {
		background: color-mix(in oklab, var(--accent) 45%, transparent);
	}
	.cmd-item.is-active {
		background: color-mix(in oklab, var(--accent), transparent 88%);
		color: var(--ink);
	}
	.cmd-item.is-active .glyph {
		color: var(--accent);
	}
	.cmd-footer {
		display: flex;
		justify-content: space-between;
		gap: 12px;
		padding: 10px 22px;
		font-family: var(--font-mono);
		font-size: 10.5px;
		color: var(--muted);
		border-top: 1px solid var(--line);
	}
	.cmd-footer kbd {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		border: 1px solid var(--line);
		background: var(--bg);
		padding: 1px 5px;
		border-radius: 4px;
		font-family: var(--font-mono);
		font-size: 10px;
		color: var(--ink);
		margin: 0 4px;
	}
	@media print {
		.cmd-overlay {
			display: none !important;
		}
	}
</style>
