<script lang="ts">
	import { t } from '#lib/i18n.ts';

	interface Props {
		/** The search text, bound by the page that filters with it. */
		q?: string;
		/** The selected tag, or null for every entry. */
		activeTag: string | null;
		/** Each tag with its count, in the order the buttons show them. */
		tags: [string, number][];
		/** How many entries "all" stands for. */
		total: number;
		onTag: (tag: string | null) => void;
		/** Empties the search and the tag. */
		onClear: () => void;
	}

	let { q = $bindable(''), activeTag, tags, total, onTag, onClear }: Props = $props();
</script>

<div class="blog-filter">
	<div class="bf-search">
		<span class="bf-search-icon" aria-hidden="true">⌕</span>
		<input
			type="search"
			bind:value={q}
			placeholder={$t('blog.search.placeholder')}
			aria-label={$t('blog.search.placeholder')}
		/>
		{#if q || activeTag}
			<button
				type="button"
				class="bf-clear"
				onclick={onClear}
				aria-label={$t('blog.filter.reset')}
				data-hover
			>
				×
			</button>
		{/if}
	</div>
	<div class="bf-tags">
		<button
			type="button"
			class="bf-tag"
			class:is-active={activeTag === null}
			onclick={() => onTag(null)}
			data-hover
		>
			{$t('blog.filter.all')} <span class="bf-count">{total}</span>
		</button>
		{#each tags as [tag, count] (tag)}
			<button
				type="button"
				class="bf-tag"
				class:is-active={activeTag === tag}
				onclick={() => onTag(tag)}
				data-hover
			>
				{tag} <span class="bf-count">{count}</span>
			</button>
		{/each}
	</div>
</div>

<style>
	.blog-filter {
		display: flex;
		flex-direction: column;
		gap: 14px;
		padding: 16px;
		margin-bottom: var(--sp-5);
		border: 1px dashed var(--line);
		border-radius: var(--r-md);
		background: color-mix(in oklab, var(--bg-elev), transparent 60%);
	}
	.bf-search {
		position: relative;
		display: flex;
		align-items: center;
		gap: 8px;
		border: 1px solid var(--line);
		border-radius: 999px;
		padding: 0 12px;
		background: var(--bg);
		transition: border-color var(--t-fast) var(--ease);
	}
	.bf-search:focus-within {
		border-color: var(--accent);
	}
	.bf-search-icon {
		font-size: 14px;
		color: var(--muted);
		font-family: var(--font-mono);
		user-select: none;
	}
	.bf-search input {
		flex: 1;
		/* Allow the field to shrink below its intrinsic ~20ch size so a tight row
		   (icon + input + clear button) never forces overflow on narrow phones. */
		min-width: 0;
		border: 0;
		background: transparent;
		padding: 10px 0;
		font-family: var(--font-mono);
		font-size: 13px;
		color: var(--ink);
	}
	.bf-search input::placeholder {
		color: var(--muted);
	}
	.bf-clear {
		border: 0;
		background: transparent;
		color: var(--muted);
		font-size: 18px;
		line-height: 1;
		cursor: pointer;
		padding: 4px 6px;
		transition: color var(--t-fast) var(--ease);
	}
	.bf-clear:hover {
		color: var(--accent);
	}
	.bf-tags {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}
	.bf-tag {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding: 5px 12px;
		border: 1px solid var(--line);
		border-radius: 999px;
		background: var(--bg);
		color: var(--ink-2);
		font-family: var(--font-mono);
		font-size: 11px;
		letter-spacing: 0.04em;
		cursor: pointer;
		transition:
			border-color var(--t-fast) var(--ease),
			background var(--t-fast) var(--ease),
			color var(--t-fast) var(--ease);
	}
	.bf-tag:hover {
		border-color: var(--accent);
		color: var(--ink);
	}
	.bf-tag.is-active {
		border-color: var(--accent);
		background: color-mix(in oklab, var(--accent), transparent 80%);
		color: var(--accent);
	}
	.bf-count {
		font-size: 10px;
		color: var(--muted);
		padding-left: 4px;
		border-left: 1px solid var(--line);
	}
	.bf-tag.is-active .bf-count {
		color: var(--accent);
		border-left-color: color-mix(in oklab, var(--accent), transparent 50%);
	}
	@media (max-width: 720px) {
		.blog-filter {
			padding: 12px;
			gap: 10px;
		}
		.bf-tag {
			padding: 4px 9px;
			font-size: 10.5px;
		}
	}
</style>
