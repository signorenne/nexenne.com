<script lang="ts">
	import { onMount } from 'svelte';
	import { get } from 'svelte/store';
	import { theme, tweaks } from '#lib/tweaks.ts';
	import { readThemeColor } from '#lib/colors.ts';
	import LogoMark from './LogoMark.svelte';
	import { faceFrames, REST_POSE } from '#lib/cube.ts';
	import { mountCube } from '#lib/cube-draw.ts';

	interface Props {
		size?: number;
		tempo?: number;
		/** Diameter in CSS pixels of the glow behind the cube, 0 for none. */
		halo?: number;
	}

	let { size = 80, tempo = 1, halo = 0 }: Props = $props();

	const rest = faceFrames(REST_POSE);
	let host: HTMLDivElement | undefined = $state();
	let drawn = $state(false);

	onMount(() => {
		if (!host) return;
		const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
		const motion = () => get(tweaks).motion && !reduced.matches;
		const color = () => readThemeColor('--accent', 'rgb(124, 92, 255)');
		const handle = mountCube(host, { size, tempo, halo, color: color(), motion: motion() });
		if (!handle) return;
		drawn = true;
		const unsubscribers = [
			tweaks.subscribe(() => {
				handle.setMotion(motion());
				handle.setColor(color());
			}),
			theme.subscribe(() => handle.setColor(color()))
		];
		return () => {
			unsubscribers.forEach((unsubscribe) => unsubscribe());
			handle.dispose();
		};
	});
</script>

<div
	class="loading-cube"
	class:is-drawn={drawn}
	style="--cube-size: {size}px"
	bind:this={host}
	aria-hidden="true"
>
	{#each rest as face, i (i)}
		<span style="transform: {face.transform}; opacity: {face.visible ? 1 : 0}">
			<LogoMark size={62} accent glow />
		</span>
	{/each}
</div>

<style>
	.loading-cube {
		--cube-size: 80px;
		position: relative;
		width: var(--cube-size);
		height: var(--cube-size);
	}
	.loading-cube > :global(canvas) {
		position: absolute;
		filter: drop-shadow(0 0 14px color-mix(in oklab, var(--accent), transparent 60%));
		pointer-events: none;
	}
	.loading-cube.is-drawn > span {
		display: none;
	}
	.loading-cube > span {
		position: absolute;
		inset: 0;
		border: 1px solid var(--accent);
		background: color-mix(in oklab, var(--accent), transparent 80%);
		box-shadow:
			0 0 14px color-mix(in oklab, var(--accent), transparent 60%),
			inset 0 0 18px color-mix(in oklab, var(--accent), transparent 80%);
		display: grid;
		place-items: center;
	}
</style>
