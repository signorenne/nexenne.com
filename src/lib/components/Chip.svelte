<script lang="ts">
	import type { Snippet } from 'svelte';
	import { isAbsoluteUrl, lhref } from '#lib/paths.ts';

	interface Props {
		/**
		 * Makes it a link: an app path such as /work/?tag=x, resolved in the
		 * current language, or an absolute URL such as mailto:..., used as given.
		 */
		href?: string;
		/** Makes it a filter button. */
		onclick?: (event: MouseEvent) => void;
		/** A filter button whose filter is on. */
		active?: boolean;
		/** md: the default; lg: the footer's slightly larger label. */
		size?: 'md' | 'lg';
		/** Label in the accent colour, as the tag links under an article. */
		accent?: boolean;
		children: Snippet;
	}

	let { href, onclick, active = false, size = 'md', accent = false, children }: Props = $props();

	let classes = $derived(['chip', size === 'lg' && 'chip--lg', accent && 'chip--accent']);
	let rel = $derived(href?.startsWith('mailto:') ? undefined : 'noopener');
</script>

{#if href}
	<!-- eslint-disable svelte/no-navigation-without-resolve -- an absolute URL as given, an app path through lhref -->
	<a
		class={classes}
		href={isAbsoluteUrl(href) ? href : $lhref(href)}
		rel={isAbsoluteUrl(href) ? rel : undefined}
		data-hover
	>
		{@render children()}
	</a>
	<!-- eslint-enable svelte/no-navigation-without-resolve -->
{:else if onclick}
	<button
		type="button"
		class={[...classes, 'chip--clickable', active && 'is-active']}
		{onclick}
		data-hover
	>
		{@render children()}
	</button>
{:else}
	<span class={classes}>{@render children()}</span>
{/if}

<style>
	.chip {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		padding: 7px 14px;
		border: 1px solid var(--line);
		border-radius: var(--r-pill);
		font-family: var(--font-mono);
		font-size: var(--fs-xs);
		line-height: 1.2;
		color: var(--ink-2);
		background: var(--bg-elev);
		text-decoration: none;
		white-space: nowrap;
		transition:
			border-color var(--t-med) var(--ease-out),
			color var(--t-med) var(--ease-out),
			background var(--t-med) var(--ease-out),
			transform var(--t-med) var(--ease-out);
	}
	a.chip,
	button.chip {
		pointer-events: auto;
	}
	a.chip:hover,
	button.chip:hover {
		border-color: var(--accent);
		color: var(--accent);
		transform: translateY(-1px);
	}
	.chip--lg {
		font-size: 12px;
	}
	.chip--accent {
		color: var(--accent);
	}

	.chip--clickable {
		cursor: pointer;
		transition:
			border-color var(--t-fast) var(--ease),
			color var(--t-fast) var(--ease),
			background var(--t-fast) var(--ease);
	}
	.chip--clickable.is-active {
		border-color: var(--accent);
		background: color-mix(in oklab, var(--accent), transparent 80%);
		color: var(--accent);
	}
</style>
