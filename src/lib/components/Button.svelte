<script lang="ts">
	import type { Snippet } from 'svelte';
	import { isAbsoluteUrl, lhref } from '#lib/paths.ts';

	interface Props {
		/** default: outlined; primary: filled with the accent; ghost: no fill. */
		variant?: 'default' | 'primary' | 'ghost';
		/** sm: the header's contact button and the tool panels. */
		size?: 'md' | 'sm';
		/**
		 * Makes it a link: an app path such as /contact/, resolved in the current
		 * language, or an absolute URL such as mailto:..., used as given. A link
		 * ignores type, onclick, disabled and busy.
		 */
		href?: string;
		type?: 'button' | 'submit';
		onclick?: (event: MouseEvent) => void;
		disabled?: boolean;
		/** Disabled while an action runs, shown dimmed with a progress cursor. */
		busy?: boolean;
		/** The arrow after the label, which moves on hover. */
		arrow?: boolean;
		/** A second, smaller line under the label, such as an export size. */
		caption?: string;
		/** Keeps the label on one line. */
		nowrap?: boolean;
		/** On phones: as on wider screens, at least 240 px wide (a call to action), or hidden. */
		phone?: 'auto' | 'wide' | 'hidden';
		children: Snippet;
	}

	let {
		variant = 'default',
		size = 'md',
		href,
		type = 'button',
		onclick,
		disabled = false,
		busy = false,
		arrow = false,
		caption,
		nowrap = false,
		phone = 'auto',
		children
	}: Props = $props();

	let classes = $derived([
		'btn',
		variant !== 'default' && `btn--${variant}`,
		size === 'sm' && 'btn--sm',
		caption !== undefined && 'btn--caption',
		busy && 'btn--busy',
		nowrap && 'btn--nowrap',
		phone !== 'auto' && `btn--phone-${phone}`
	]);
</script>

{#snippet label()}
	{@render children()}
	{#if caption !== undefined}<span class="caption">{caption}</span>{/if}
	{#if arrow}<span class="arrow">↗</span>{/if}
{/snippet}

{#if href}
	<!-- eslint-disable svelte/no-navigation-without-resolve -- an absolute URL as given, an app path through lhref -->
	<a
		class={classes}
		href={isAbsoluteUrl(href) ? href : $lhref(href)}
		rel={isAbsoluteUrl(href) && !href.startsWith('mailto:') ? 'noopener' : undefined}
		data-hover
	>
		{@render label()}
	</a>
	<!-- eslint-enable svelte/no-navigation-without-resolve -->
{:else}
	<button class={classes} {type} {onclick} disabled={disabled || busy} data-hover>
		{@render label()}
	</button>
{/if}

<style>
	.btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 10px;
		text-align: center;
		padding: 11px 18px;
		border-radius: var(--r-pill);
		font-family: var(--font-mono);
		font-size: var(--fs-sm);
		letter-spacing: -0.01em;
		border: 1px solid var(--line);
		background: var(--bg-elev);
		color: var(--ink);
		transition:
			transform var(--t-med) var(--ease-out),
			background var(--t-med) var(--ease-out),
			border-color var(--t-med) var(--ease-out),
			color var(--t-med) var(--ease-out),
			filter var(--t-med) var(--ease-out);
		will-change: transform;
	}
	.btn:hover {
		border-color: var(--ink);
	}
	@media (hover: hover) {
		.btn:hover {
			transform: translateY(-1px);
		}
	}
	.arrow {
		display: inline-block;
		transition: transform var(--t-med) var(--ease-out);
	}
	.btn:hover .arrow {
		transform: translate(2px, -2px);
	}

	.btn--primary {
		background: var(--accent);
		color: var(--accent-ink);
		border-color: var(--accent);
	}
	.btn--primary:hover {
		background: var(--accent);
		filter: brightness(1.08);
	}

	.btn--ghost {
		background: transparent;
	}

	.btn--sm {
		padding: 7px 12px;
		font-size: 12px;
	}

	.btn--caption {
		height: auto;
		display: grid;
		gap: 1px;
		padding: 7px 11px;
		line-height: 1.2;
	}
	.caption {
		color: var(--muted);
		font-size: 8px;
	}
	.btn--busy:disabled {
		opacity: 0.55;
		cursor: progress;
	}

	.btn--nowrap {
		white-space: nowrap;
	}

	@media (max-width: 720px) {
		.btn--phone-hidden {
			display: none;
		}
		.btn--phone-wide {
			min-width: min(240px, 100%);
		}
	}
</style>
