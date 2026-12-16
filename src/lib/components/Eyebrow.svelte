<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		/** sm: the settings panel; md: the default; lg: the hero's pill. */
		size?: 'sm' | 'md' | 'lg';
		/**
		 * On phones: flow inline with the text, sit as a box of its own (a page
		 * header, where it is centred above the title), or hide (the hero).
		 */
		phone?: 'inline' | 'box' | 'hidden';
		children: Snippet;
	}

	let { size = 'md', phone = 'inline', children }: Props = $props();
</script>

<span
	class="eyebrow"
	class:eyebrow-sm={size === 'sm'}
	class:eyebrow-lg={size === 'lg'}
	class:phone-box={phone === 'box'}
	class:phone-hidden={phone === 'hidden'}
>
	<span class="dot"></span>{@render children()}
</span>

<style>
	.eyebrow {
		font-family: var(--font-mono);
		text-transform: uppercase;
		letter-spacing: 0.14em;
		font-size: var(--fs-xs);
		color: var(--muted);
	}
	.eyebrow .dot {
		display: inline-block;
		width: 6px;
		height: 6px;
		background: var(--accent);
		border-radius: 50%;
		margin-right: 10px;
		vertical-align: middle;
		transform: translateY(-1px);
	}
	.eyebrow-sm {
		font-size: 9.5px;
	}
	.eyebrow-lg {
		display: inline-flex;
		align-items: center;
		align-self: flex-start;
		font-size: 11px;
		letter-spacing: 0.16em;
		padding: 8px 16px;
		border: 1px solid var(--line);
		border-radius: var(--r-pill);
		white-space: nowrap;
		background: color-mix(in oklab, var(--bg-elev), transparent 35%);
	}
	.eyebrow-lg .dot {
		flex: none;
		width: 7px;
		height: 7px;
		margin-right: 9px;
		transform: none;
	}
	@media (max-width: 720px) {
		.phone-box {
			display: inline-block;
		}
		.phone-hidden {
			display: none;
		}
	}
</style>
