<script lang="ts">
	import { MASCOT_PATH, MASCOT_VIEWBOX } from '#lib/brand/mascot.ts';

	interface Props {
		embedded?: boolean;
		x?: number | undefined;
		y?: number | undefined;
		width?: number | undefined;
		height?: number | undefined;
		paint?: string;
		/** How much of its box the mark fills, in percent (default 100). */
		size?: number;
		/** Drawn in the accent colour instead of the current text colour. */
		accent?: boolean;
		/** A soft accent glow around the mark, as on the loading cube. */
		glow?: boolean;
	}

	let {
		embedded = false,
		x = undefined,
		y = undefined,
		width = undefined,
		height = undefined,
		paint = 'currentColor',
		size = 100,
		accent = false,
		glow = false
	}: Props = $props();

	let extent = $derived(size === 100 ? undefined : `${size}%`);
</script>

<!-- "Marco" (pipotto) logo, using currentColor by default or an SVG paint supplied by its parent. -->
<svg
	class:logo-mark={!embedded}
	class:logo-mark-embedded={embedded}
	class:logo-mark--accent={accent}
	class:logo-mark--glow={glow}
	style:width={extent}
	style:height={extent}
	{x}
	{y}
	{width}
	{height}
	viewBox={MASCOT_VIEWBOX}
	xmlns="http://www.w3.org/2000/svg"
	aria-hidden="true"
	focusable="false"
>
	<path fill={paint} d={MASCOT_PATH} />
</svg>

<style>
	.logo-mark {
		display: block;
		width: 100%;
		height: 100%;
	}

	.logo-mark--accent {
		color: var(--accent);
	}
	.logo-mark--glow {
		filter: drop-shadow(0 0 6px color-mix(in oklab, var(--accent), transparent 50%));
	}
</style>
