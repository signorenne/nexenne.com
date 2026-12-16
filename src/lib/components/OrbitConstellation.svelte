<script lang="ts">
	import { onMount } from 'svelte';
	import { SITE } from '#lib/data.ts';
	import LoadingCube from './LoadingCube.svelte';

	interface Orbit {
		r: string;
		speed: number;
		dir: 'cw' | 'ccw';
		labels: string[];
	}

	const orbits: Orbit[] = [
		{ r: '20cqw', speed: 22, dir: 'cw', labels: ['Android', 'Kotlin'] },
		{ r: '32cqw', speed: 38, dir: 'ccw', labels: ['NimBLE', 'CAN · bus', 'Embedded'] },
		{ r: '44cqw', speed: 64, dir: 'cw', labels: ['C · C++', 'Qt · QML', 'LVGL', 'ESP32'] }
	];

	const items = orbits.flatMap((orbit, ringIdx) =>
		orbit.labels.map((text, i) => {
			const angle = (i / orbit.labels.length) * 360;
			const delay = -orbit.speed * (angle / 360);
			return {
				text,
				orbitR: orbit.r,
				speed: orbit.speed,
				dir: orbit.dir,
				delay,
				ringIdx
			};
		})
	);

	let stageEl: HTMLDivElement | undefined = $state();

	onMount(() => {
		const el = stageEl;
		if (!el) return;
		const onMove = (e: MouseEvent) => {
			const r = el.getBoundingClientRect();
			const x = (e.clientX - r.left) / r.width - 0.5;
			const y = (e.clientY - r.top) / r.height - 0.5;
			el.style.setProperty('--mx', x.toFixed(3));
			el.style.setProperty('--my', y.toFixed(3));
		};
		const onLeave = () => {
			el.style.setProperty('--mx', '0');
			el.style.setProperty('--my', '0');
		};
		el.addEventListener('mousemove', onMove);
		el.addEventListener('mouseleave', onLeave);
		return () => {
			el.removeEventListener('mousemove', onMove);
			el.removeEventListener('mouseleave', onLeave);
		};
	});
</script>

<div class="constel-stage" bind:this={stageEl}>
	<div class="constel-bg" aria-hidden="true"></div>

	<div class="constel-readout tl">
		<span class="k">NODE</span><span class="v">{SITE.short}</span>
		<span class="k">DOMAIN</span><span class="v">EMBEDDED · AUTO · HMI</span>
	</div>
	<div class="constel-readout tr">
		<span class="k">CTX</span><span class="v">Bergamo · IT</span>
		<span class="k">REV</span><span class="v">{SITE.revision}</span>
	</div>
	<div class="constel-readout br">
		<span class="k">EDGES</span><span class="v">{items.length}</span>
		<span class="k">SYS</span><span class="v">LIVE</span>
	</div>
	<div class="constel-readout bl">
		<span class="k">CORE</span><span class="v">SOFTWARE ARCH</span>
	</div>

	<div class="constel-frame">
		<span class="constel-ring r1" aria-hidden="true"></span>
		<span class="constel-ring r2" aria-hidden="true"></span>
		<span class="constel-ring r3" aria-hidden="true"></span>

		<div class="constel-core">
			<LoadingCube size={70} halo={110} />
		</div>

		{#each items as item, i (item.text)}
			<span
				class="constel-label orbit-{item.dir}"
				style="--orbit-r: {item.orbitR}; animation-duration: {item.speed}s; animation-delay: {item.delay}s;"
				data-hover
			>
				<span class="label-dot" aria-hidden="true"></span>
				<span class="label-text">{item.text}</span>

				<span
					class="satellite"
					style="animation-duration: {3.6 + (i % 3) * 0.7}s; animation-delay: {-i * 0.4}s;"
					aria-hidden="true"
				></span>
			</span>
		{/each}
	</div>
</div>

<style>
	@media (max-width: 1280px) {
		.constel-stage {
			max-width: 600px;
		}
	}

	.constel-stage {
		position: relative;
		width: 100%;
		aspect-ratio: 1 / 1;
		--mx: 0;
		--my: 0;
		perspective: 1200px;
		perspective-origin: 50% 50%;
		isolation: isolate;
		container-type: inline-size;

		overflow: hidden;
		border-radius: var(--r-lg);

		clip-path: inset(0 round var(--r-lg));
	}
	.constel-stage::before {
		content: '';
		position: absolute;
		inset: -1px;
		border: 1px dashed var(--line);
		border-radius: var(--r-lg);
		pointer-events: none;
		z-index: 0;
	}
	.constel-bg {
		position: absolute;
		inset: 0;
		border: 1px solid var(--line);
		border-radius: var(--r-lg);
		background:
			radial-gradient(
				120% 80% at 50% 50%,
				color-mix(in oklab, var(--accent), transparent 84%),
				transparent 70%
			),
			linear-gradient(to right, var(--grid) 1px, transparent 1px) 0 0/40px 40px,
			linear-gradient(to bottom, var(--grid) 1px, transparent 1px) 0 0/40px 40px;
		z-index: 0;
	}
	.constel-readout {
		position: absolute;
		z-index: 5;
		font-family: var(--font-mono);
		font-size: 9.5px;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--muted);
		display: grid;
		grid-template-columns: auto auto;
		column-gap: 10px;
		row-gap: 2px;
		padding: 8px 10px;
		background: color-mix(in oklab, var(--bg), transparent 40%);
		border: 1px solid var(--line);
		border-radius: 4px;
		backdrop-filter: blur(4px);
	}
	.constel-readout .k {
		color: var(--muted);
	}
	.constel-readout .v {
		color: var(--ink-2);
		font-weight: 600;
	}
	.constel-readout.tl {
		top: 12px;
		left: 12px;
	}
	.constel-readout.tr {
		top: 12px;
		right: 12px;
	}
	.constel-readout.bl {
		bottom: 12px;
		left: 12px;
	}
	.constel-readout.br {
		bottom: 12px;
		right: 12px;
	}
	.constel-frame {
		position: absolute;
		inset: 0;
		transform-style: preserve-3d;
		transform: rotateX(calc(var(--my) * -10deg)) rotateY(calc(var(--mx) * 10deg));
		transition: transform 280ms var(--ease-out);
		z-index: 2;
	}
	.constel-ring {
		position: absolute;
		top: 50%;
		left: 50%;
		transform: translate(-50%, -50%);
		border: 1px dashed var(--line-2);
		border-radius: 50%;
		aspect-ratio: 1;
		pointer-events: none;
	}
	.constel-ring.r1 {
		width: 40cqw;
		border-style: solid;
		border-color: color-mix(in oklab, var(--accent), transparent 78%);
	}
	.constel-ring.r2 {
		width: 64cqw;
	}
	.constel-ring.r3 {
		width: 88cqw;
		border-color: var(--line);
	}
	.constel-core {
		position: absolute;
		top: 50%;
		left: 50%;
		transform: translate(-50%, -50%);
		width: 110px;
		height: 110px;
		z-index: 4;
		display: grid;
		place-items: center;
	}
	.constel-label {
		position: absolute;
		top: 50%;
		left: 50%;
		display: inline-flex;
		align-items: center;
		gap: 8px;
		padding: 6px 11px;
		background: var(--bg-elev);
		border: 1px solid var(--line);
		border-radius: 999px;
		font-family: var(--font-mono);
		font-size: 10.5px;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--ink-2);
		white-space: nowrap;
		z-index: 5;
		cursor: default;
		animation-timing-function: linear;
		animation-iteration-count: infinite;
		animation-fill-mode: both;
		transition:
			border-color var(--t-med) var(--ease-out),
			color var(--t-med) var(--ease-out),
			background var(--t-med) var(--ease-out);
	}
	.constel-label.orbit-cw {
		animation-name: orbit-cw;
	}
	.constel-label.orbit-ccw {
		animation-name: orbit-ccw;
	}
	.constel-label:hover {
		border-color: var(--accent);
		color: var(--accent);
		background: color-mix(in oklab, var(--bg-elev), var(--accent) 8%);

		animation-play-state: paused;
	}
	.label-dot {
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: var(--accent);
		box-shadow: 0 0 8px color-mix(in oklab, var(--accent), transparent 30%);
		flex: none;
	}
	.constel-label .satellite {
		position: absolute;
		top: 50%;
		left: 50%;
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: var(--accent);
		box-shadow: 0 0 10px color-mix(in oklab, var(--accent), transparent 10%);
		pointer-events: none;
		animation-name: satellite-orbit;
		animation-timing-function: linear;
		animation-iteration-count: infinite;
	}
	@keyframes satellite-orbit {
		from {
			transform: translate(-50%, -50%) rotate(0deg) translate(0, -62px);
		}
		to {
			transform: translate(-50%, -50%) rotate(360deg) translate(0, -62px);
		}
	}
	:global(.motion-off) .constel-label .satellite {
		animation-play-state: paused;
	}
	@keyframes orbit-cw {
		from {
			transform: translate(-50%, -50%) rotate(0deg) translate(0, calc(-1 * var(--orbit-r)))
				rotate(0deg);
		}
		to {
			transform: translate(-50%, -50%) rotate(360deg) translate(0, calc(-1 * var(--orbit-r)))
				rotate(-360deg);
		}
	}
	@keyframes orbit-ccw {
		from {
			transform: translate(-50%, -50%) rotate(0deg) translate(0, calc(-1 * var(--orbit-r)))
				rotate(0deg);
		}
		to {
			transform: translate(-50%, -50%) rotate(-360deg) translate(0, calc(-1 * var(--orbit-r)))
				rotate(360deg);
		}
	}
	:global(.motion-off) .constel-label {
		animation-play-state: paused;
	}
	@media (max-width: 880px) {
		.constel-stage {
			aspect-ratio: 5 / 4;
		}
		.constel-label {
			font-size: 9.5px;
			padding: 5px 9px;
		}
		.constel-core {
			width: 58px;
			height: 58px;
		}
	}
	@media (max-width: 720px) {
		.constel-stage {
			overflow: hidden !important;
			clip-path: inset(0 round var(--r-md)) !important;
			max-width: 100% !important;
		}
		.constel-ring.r3 {
			width: 84cqw !important;
		}
		.constel-ring.r2 {
			width: 62cqw !important;
		}
		.constel-ring.r1 {
			width: 38cqw !important;
		}
	}
</style>
