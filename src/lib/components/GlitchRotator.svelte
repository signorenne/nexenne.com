<script lang="ts">
	import { onMount } from 'svelte';

	interface Props {
		words?: string[];
		interval?: number;
	}

	let { words = [], interval = 2400 }: Props = $props();

	let i = $state(0);
	let phase: 'in' | 'glitch' = $state('in');

	onMount(() => {
		if (!words.length) return;
		let alive = true;
		const tick = () => {
			if (!alive) return;
			phase = 'glitch';
			setTimeout(() => {
				if (!alive) return;
				i = (i + 1) % words.length;
				phase = 'in';
			}, 360);
		};
		const id = setInterval(tick, interval);
		return () => {
			alive = false;
			clearInterval(id);
		};
	});

	let w = $derived(words[i] || '');
</script>

<span class="glitch {phase === 'glitch' ? 'is-glitch' : 'is-in'}" data-text={w} aria-live="polite">
	<span class="glitch-main">{w}</span>
	<span class="glitch-r" aria-hidden="true">{w}</span>
	<span class="glitch-b" aria-hidden="true">{w}</span>
	<span class="glitch-caret" aria-hidden="true">▍</span>
</span>

<style>
	.glitch {
		position: relative;
		display: inline-block;
		color: var(--ink);
		font-weight: 600;
		min-width: 18ch;
		white-space: nowrap;
		overflow: hidden;
	}
	.glitch .glitch-main {
		position: relative;
		z-index: 2;
	}
	.glitch .glitch-r,
	.glitch .glitch-b {
		position: absolute;
		left: 0;
		top: 0;
		opacity: 0;
		pointer-events: none;
		mix-blend-mode: screen;
	}
	.glitch .glitch-r {
		color: #ff4d6d;
		transform: translate(-2px, 0);
	}
	.glitch .glitch-b {
		color: #34d2ff;
		transform: translate(2px, 0);
	}
	.glitch .glitch-caret {
		display: inline-block;
		color: var(--accent);
		margin-left: 2px;
		animation: caret-blink 1s steps(2) infinite;
	}
	@keyframes caret-blink {
		0%,
		49% {
			opacity: 1;
		}
		50%,
		100% {
			opacity: 0;
		}
	}
	.glitch.is-in .glitch-main {
		animation: glitch-in 460ms var(--ease-out) both;
	}
	.glitch.is-glitch .glitch-main {
		animation: glitch-shake 360ms steps(8) both;
	}
	.glitch.is-glitch .glitch-r {
		opacity: 0.85;
		animation: glitch-r 360ms steps(8) both;
	}
	.glitch.is-glitch .glitch-b {
		opacity: 0.85;
		animation: glitch-b 360ms steps(8) both;
	}
	@keyframes glitch-in {
		0% {
			clip-path: inset(0 100% 0 0);
			opacity: 0;
		}
		60% {
			clip-path: inset(0 0 0 0);
			opacity: 1;
		}
		100% {
			clip-path: inset(0 0 0 0);
			opacity: 1;
		}
	}
	@keyframes glitch-shake {
		0% {
			transform: translate(0, 0);
		}
		20% {
			transform: translate(-2px, 1px);
		}
		40% {
			transform: translate(1px, -1px) skewX(-3deg);
		}
		60% {
			transform: translate(-1px, 2px);
		}
		80% {
			transform: translate(2px, 0) skewX(2deg);
		}
		100% {
			transform: translate(0, 0);
		}
	}
	@keyframes glitch-r {
		0% {
			transform: translate(0, 0);
		}
		25% {
			transform: translate(-3px, 2px);
		}
		50% {
			transform: translate(-5px, -1px);
		}
		75% {
			transform: translate(-2px, 1px);
		}
		100% {
			transform: translate(0, 0);
			opacity: 0;
		}
	}
	@keyframes glitch-b {
		0% {
			transform: translate(0, 0);
		}
		25% {
			transform: translate(3px, -2px);
		}
		50% {
			transform: translate(5px, 1px);
		}
		75% {
			transform: translate(2px, -1px);
		}
		100% {
			transform: translate(0, 0);
			opacity: 0;
		}
	}
	:global(.motion-off) .glitch.is-in .glitch-main,
	:global(.motion-off) .glitch.is-glitch .glitch-main,
	:global(.motion-off) .glitch .glitch-r,
	:global(.motion-off) .glitch .glitch-b {
		animation: none;
	}
	:global(.motion-off) .glitch-caret {
		animation: none;
		opacity: 1;
	}
</style>
