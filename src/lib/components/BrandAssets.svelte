<script lang="ts">
	import { onMount, tick, untrack } from 'svelte';
	import { browser } from '$app/env';
	import {
		BANNER_PRESETS,
		bannerFilename,
		carriesMotto,
		isTransparent,
		layoutBanner,
		MARK_PAINT,
		MARK_VARIANTS,
		sweepBar,
		type BannerKey,
		type Box,
		type MarkVariant
	} from '#lib/brand/banners.ts';
	import { CARD_SIZES } from '#lib/brand/cards.ts';
	import { BRAND_FONT_STACK, downloadPng, downloadSvg, readThemeColor } from '#lib/brand/export.ts';
	import { fill, t } from '#lib/i18n.ts';
	import { showToast } from '#lib/stores/toast.ts';
	import { tweaks, theme } from '#lib/tweaks.ts';
	import BusinessCardGenerator from './BusinessCardGenerator.svelte';
	import LogoMark from './LogoMark.svelte';
	import Eyebrow from './Eyebrow.svelte';
	import PageHeader from './PageHeader.svelte';
	import Button from './Button.svelte';

	type AssetKey = 'card' | BannerKey;

	interface Props {
		/** The /card compatibility route, which stays out of search. */
		legacy?: boolean;
	}

	let { legacy = false }: Props = $props();

	const CARD_ASSET = {
		key: 'card' as const,
		labelKey: 'brand.asset.card',
		groupKey: 'brand.group.print',
		noteKey: 'brand.note.card'
	};

	/** How the hero marks a run of the motto, mirrored here so a banner matches it. */
	type Mark = 'accent' | 'sweep' | null;

	interface MottoLine {
		before: string;
		run: string;
		after: string;
		mark: Mark;
		text: string;
	}

	/** Index of the line the hero underlines. */
	const SWEEP_LINE = 3;

	// The card is the asset people come here for; the banners follow it.
	let selectedKey: AssetKey = $state('card');
	let bannerEl: SVGSVGElement | undefined = $state();
	let lineEls: SVGTextElement[] = $state([]);
	let accent = $state('#7c5cff');
	let showSafeArea = $state(false);
	let exporting = $state(false);
	// Only a mascot-only asset offers this, so it never applies to the selection.
	let markVariant: MarkVariant = $state('gradient');

	/**
	 * SVG collapses whitespace that falls between two tspans, so a segment that
	 * ends or starts with a space (the Italian "deve essere ") would lose it and
	 * run into the tinted word. Non-breaking spaces are not collapsed.
	 */
	function segment(before: string, run: string, after: string, mark: Mark): MottoLine {
		const keepSpaces = (value: string) => value.replaceAll(' ', '\u00a0');
		return {
			before: mark ? keepSpaces(before) : before,
			run,
			after: mark ? keepSpaces(after) : after,
			mark,
			text: `${before}${run}${after}`
		};
	}

	/**
	 * Replace the estimated bar with the real glyph advances. The estimate is a
	 * character-count approximation, which is close enough to lay a banner out but
	 * visibly off for a bar that has to sit under one specific word. Exports
	 * serialize whatever is in the DOM, so the measured value is what ships.
	 */
	async function measureSweep() {
		if (!browser || !hasMotto) return;
		// Before the display face loads, the fallback would be measured instead.
		await document.fonts?.ready;
		await tick();

		const line = mottoLines[SWEEP_LINE];
		const element = lineEls[SWEEP_LINE];
		if (!line.run || !element?.getSubStringLength) return;

		try {
			const offset = line.before.length ? element.getSubStringLength(0, line.before.length) : 0;
			const width = element.getSubStringLength(line.before.length, line.run.length);
			const full = element.getComputedTextLength();
			const start = layout.sloganAnchor === 'middle' ? layout.sloganX - full / 2 : layout.sloganX;
			sweep = { ...sweep, x: start + offset, width };
		} catch {
			// Not measurable yet: the estimate stands.
		}
	}

	function readColors() {
		accent = readThemeColor('--accent', accent);
	}

	/** Shared wrapper so both export buttons report success or failure the same way. */
	async function runExport(run: (banner: SVGSVGElement) => Promise<void>) {
		if (exporting || !bannerEl) return;
		const banner = bannerEl;
		exporting = true;
		try {
			await run(banner);
			showToast($t('brand.toast.exported'), { tone: 'success' });
		} catch {
			showToast($t('brand.toast.failed'), { tone: 'error' });
		} finally {
			exporting = false;
		}
	}

	function exportOptions() {
		return {
			width: preset.width,
			height: preset.height,
			filename: bannerFilename(preset, variant)
		};
	}

	onMount(readColors);
	let isCard = $derived(selectedKey === 'card');
	let preset = $derived(
		BANNER_PRESETS.find((item) => item.key === selectedKey) ?? BANNER_PRESETS[0]
	);
	let hasMotto = $derived(carriesMotto(preset));
	let variant = $derived(hasMotto ? 'gradient' : markVariant);
	let clear = $derived(isTransparent(variant));
	let markPaint = $derived(MARK_PAINT[variant]);
	let assetCount = $derived(BANNER_PRESETS.length + 1);
	// The motto is the one piece of copy a banner carries, so it is read straight
	// from the hero keys: the banner and the home page can never say different
	// things, and the tinted word and the underlined word are the same ones.
	let mottoLines = $derived([
		segment($t('hero.motto.l1'), '', '', null),
		segment(
			$t('hero.motto.l2.before'),
			$t('hero.motto.l2.accent'),
			$t('hero.motto.l2.after'),
			'accent'
		),
		segment($t('hero.motto.l3'), '', '', null),
		segment(
			$t('hero.motto.l4.before'),
			$t('hero.motto.l4.sweep'),
			$t('hero.motto.l4.after'),
			'sweep'
		)
	]);
	let layout = $derived(
		layoutBanner(
			preset,
			mottoLines.map((line) => line.text)
		)
	);
	let portrait = $derived(preset.height > preset.width);
	let wide = $derived(preset.width / preset.height > 2.5);
	let glowX = $derived(`${((layout.mascotX + layout.mascotSize / 2) / preset.width) * 100}%`);
	let glowY = $derived(`${((layout.mascotY + layout.mascotSize / 2) / preset.height) * 100}%`);
	let sweep: Box = $derived.by(() => {
		if (!hasMotto) return { x: 0, y: 0, width: 0, height: 0 };
		const line = mottoLines[SWEEP_LINE];
		return sweepBar(layout, line.text, line.before, line.run, SWEEP_LINE);
	});
	$effect(() => {
		void [layout, mottoLines, hasMotto];
		void measureSweep();
	});
	$effect(() => {
		void [$tweaks, $theme];
		untrack(readColors);
	});
</script>

<svelte:head>
	{#if legacy}
		<meta name="robots" content="noindex" />
	{/if}
</svelte:head>

<div class="page-anim brand-page">
	<PageHeader
		meta={$t('brand.meta')}
		title={$t('brand.title')}
		lede={$t('brand.lede')}
		variant="brand"
	/>

	<section class="section brand-section">
		<div class="brand-assets-layout">
			<aside class="brand-assets" aria-label={$t('brand.assets')}>
				<div class="brand-panel-title">
					<span>{$t('brand.assets')}</span>
					<span>{String(assetCount).padStart(2, '0')}</span>
				</div>
				<div class="brand-asset-list">
					<button
						type="button"
						class:is-active={selectedKey === 'card'}
						onclick={() => (selectedKey = 'card')}
						aria-pressed={selectedKey === 'card'}
						data-hover
					>
						<span class="brand-asset-index">01</span>
						<span class="brand-asset-copy">
							<strong>{$t(CARD_ASSET.labelKey)}</strong>
							<small>{$t(CARD_ASSET.groupKey)}</small>
						</span>
						<span class="brand-asset-ratio">
							{fill($t('brand.asset.multi'), { count: CARD_SIZES.length })}
						</span>
					</button>
					{#each BANNER_PRESETS as banner, index (banner.key)}
						<button
							type="button"
							class:is-active={selectedKey === banner.key}
							onclick={() => (selectedKey = banner.key)}
							aria-pressed={selectedKey === banner.key}
							data-hover
						>
							<span class="brand-asset-index">{String(index + 2).padStart(2, '0')}</span>
							<span class="brand-asset-copy">
								<strong>{$t(banner.labelKey)}</strong>
								<small>{$t(banner.groupKey)}</small>
							</span>
							<span class="brand-asset-ratio">{banner.width}×{banner.height}</span>
						</button>
					{/each}
				</div>
			</aside>

			<div class="brand-workspace">
				<div class="brand-workspace-head">
					<div>
						<Eyebrow>{$t(isCard ? CARD_ASSET.labelKey : preset.labelKey)}</Eyebrow>
						<p>{$t(isCard ? CARD_ASSET.noteKey : preset.noteKey)}</p>
					</div>
					<div class="brand-export-actions">
						<!-- Only an avatar offers this: it is uploaded once and then shown on
						     surfaces this site does not control. -->
						{#if !isCard && !hasMotto}
							<div class="brand-variants" role="group" aria-label={$t('brand.variant')}>
								{#each MARK_VARIANTS as option (option.key)}
									<button
										type="button"
										class:is-active={markVariant === option.key}
										onclick={() => (markVariant = option.key)}
										aria-pressed={markVariant === option.key}
										data-hover
									>
										{$t(option.labelKey)}
									</button>
								{/each}
							</div>
						{/if}
						<!-- One toggle for the whole workspace: a card's print margin and a
						     banner's platform safe area are the same idea. -->
						<label class="brand-safe-toggle">
							<input type="checkbox" bind:checked={showSafeArea} />
							<span>{$t('brand.safearea')}</span>
						</label>
						{#if !isCard}
							<Button
								size="sm"
								busy={exporting}
								caption="{preset.width}×{preset.height}"
								onclick={() => runExport((banner) => downloadPng(banner, exportOptions()))}
							>
								PNG
							</Button>
							<Button
								size="sm"
								busy={exporting}
								caption={$t('brand.vector')}
								onclick={() => runExport((banner) => downloadSvg(banner, exportOptions()))}
							>
								SVG
							</Button>
						{/if}
					</div>
				</div>

				{#if isCard}
					<div class="brand-card-workspace">
						<BusinessCardGenerator {showSafeArea} />
					</div>
				{:else}
					<div class="brand-preview-stage" class:is-portrait={portrait} class:is-wide={wide}>
						<div class="brand-preview-meta">
							<span>{$t('brand.preview')}</span>
							<span>
								{preset.width} × {preset.height} px{clear ? ` · ${$t('brand.variant.clear')}` : ''}
							</span>
						</div>
						<svg
							bind:this={bannerEl}
							class="brand-canvas"
							class:is-clear={clear}
							viewBox="0 0 {preset.width} {preset.height}"
							style="aspect-ratio: {preset.width} / {preset.height};"
							xmlns="http://www.w3.org/2000/svg"
							role="img"
							aria-label={$t(preset.labelKey)}
						>
							<!-- A transparent export ships no background at all, so the gradients
							     and the grain that paint it are not defined either. -->
							{#if !clear}
								<defs>
									<linearGradient id="bannerBase" x1="0" y1="0" x2="1" y2="1">
										<stop offset="0%" stop-color="#0d0e13" />
										<stop offset="52%" stop-color="#0a0b0f" />
										<stop offset="100%" stop-color="#08090c" />
									</linearGradient>
									<radialGradient id="bannerGlow" cx={glowX} cy={glowY} r="82%">
										<stop offset="0%" stop-color={accent} stop-opacity="0.34" />
										<stop offset="55%" stop-color={accent} stop-opacity="0.08" />
										<stop offset="100%" stop-color={accent} stop-opacity="0" />
									</radialGradient>
									<filter id="bannerGrain" x="0" y="0" width="100%" height="100%">
										<feTurbulence
											type="fractalNoise"
											baseFrequency="0.9"
											numOctaves="2"
											stitchTiles="stitch"
											result="noise"
										/>
										<feColorMatrix in="noise" type="saturate" values="0" />
									</filter>
								</defs>

								<rect width={preset.width} height={preset.height} fill="url(#bannerBase)" />
								<rect width={preset.width} height={preset.height} fill="url(#bannerGlow)" />
								<rect
									width={preset.width}
									height={preset.height}
									filter="url(#bannerGrain)"
									opacity="0.035"
								/>
							{/if}

							<LogoMark
								embedded
								x={layout.mascotX}
								y={layout.mascotY}
								width={layout.mascotSize}
								height={layout.mascotSize}
								paint={markPaint}
							/>

							<!-- An avatar is the mascot and the background, nothing else. -->
							{#if hasMotto}
								<!-- The hero's .sweep highlight, drawn before the text so it sits behind it. -->
								{#if sweep.width > 0}
									<rect
										x={sweep.x}
										y={sweep.y}
										width={sweep.width}
										height={sweep.height}
										fill={accent}
									/>
								{/if}

								{#each mottoLines as motto, index (index)}
									<text
										bind:this={lineEls[index]}
										x={layout.sloganX}
										y={layout.sloganY + layout.sloganStep * index}
										text-anchor={layout.sloganAnchor}
										font-family={BRAND_FONT_STACK}
										font-size={layout.sloganSize}
										font-weight="600"
										font-style="italic"
										fill="#ffffff"
										letter-spacing={-layout.sloganSize * 0.04}
									>
										{#if motto.mark === 'accent'}
											<tspan>{motto.before}</tspan><tspan fill={accent} font-weight="700">
												{motto.run}
											</tspan><tspan>{motto.after}</tspan>
										{:else}
											{motto.text}
										{/if}
									</text>
								{/each}
							{/if}

							<!-- Preview-only guide: serializeSvg drops every data-noexport node. -->
							{#if showSafeArea}
								<g data-noexport>
									<rect
										x={layout.safe.x}
										y={layout.safe.y}
										width={layout.safe.width}
										height={layout.safe.height}
										fill="none"
										stroke={accent}
										stroke-width={Math.max(1, preset.width * 0.0018)}
										stroke-dasharray="{preset.width * 0.012} {preset.width * 0.008}"
										opacity="0.85"
									/>
								</g>
							{/if}
						</svg>
					</div>
				{/if}
			</div>
		</div>
	</section>
</div>

<style>
	.brand-section {
		padding-top: var(--sp-5);
	}
	.brand-assets-layout {
		display: grid;
		grid-template-columns: 260px minmax(0, 1fr);
		align-items: start;
		overflow: hidden;
		border: 1px solid var(--line);
		border-radius: var(--r-lg);
		background: var(--bg-elev);
		box-shadow: var(--shadow);
	}
	.brand-assets {
		min-width: 0;
		border-right: 1px solid var(--line);
		background: color-mix(in oklab, var(--bg-elev), var(--bg) 30%);
	}
	.brand-panel-title {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		padding: 13px 14px;
		border-bottom: 1px solid var(--line);
		color: var(--muted);
		font-family: var(--font-mono);
		font-size: 9.5px;
		font-weight: 700;
		letter-spacing: 0.12em;
		text-transform: uppercase;
	}
	.brand-asset-list {
		display: grid;
	}
	.brand-asset-list button {
		min-width: 0;
		display: grid;
		grid-template-columns: 24px minmax(0, 1fr) auto;
		align-items: center;
		gap: 3px 10px;
		padding: 12px 14px;
		position: relative;
		border: 0;
		border-bottom: 1px solid var(--line);
		background: transparent;
		color: var(--muted);
		text-align: left;
		cursor: pointer;
	}
	.brand-asset-list button::after {
		content: '';
		width: 3px;
		position: absolute;
		inset: 0 auto 0 0;
		background: var(--accent);
		transform: scaleY(0);
		transition: transform var(--t-fast) var(--ease);
	}
	.brand-asset-list button:hover,
	.brand-asset-list button:focus-visible,
	.brand-asset-list button.is-active {
		background: color-mix(in oklab, var(--accent), transparent 94%);
		color: var(--ink);
		outline: 0;
	}
	.brand-asset-list button.is-active::after {
		transform: scaleY(1);
	}
	.brand-asset-index {
		color: var(--accent);
		font-family: var(--font-mono);
		font-size: 10px;
		font-variant-numeric: tabular-nums;
	}
	.brand-asset-copy {
		min-width: 0;
		display: grid;
		gap: 3px;
	}
	.brand-asset-copy strong {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-family: var(--font-display);
		font-size: 13px;
		font-weight: 600;
	}
	.brand-asset-copy small,
	.brand-asset-ratio {
		color: var(--muted);
		font-family: var(--font-mono);
		font-size: 9px;
		letter-spacing: 0.06em;
		text-transform: uppercase;
	}
	.brand-asset-ratio {
		grid-column: 3;
		margin: 0;
		white-space: nowrap;
		text-align: right;
	}
	.brand-workspace {
		min-width: 0;
	}
	.brand-workspace-head {
		min-height: 70px;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 18px;
		padding: 12px 16px;
		border-bottom: 1px solid var(--line);
	}
	.brand-workspace-head > :first-child {
		min-width: 0;
	}
	.brand-workspace-head p {
		max-width: 62ch;
		margin: 5px 0 0;
		color: var(--muted);
		font-family: var(--font-mono);
		font-size: 10px;
		line-height: 1.45;
	}
	.brand-export-actions {
		display: flex;
		flex: 0 0 auto;
		align-items: center;
		gap: 7px;
	}
	.brand-safe-toggle {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		margin-right: 4px;
		color: var(--muted);
		font-family: var(--font-mono);
		font-size: 9px;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		cursor: pointer;
	}
	.brand-safe-toggle input {
		width: 13px;
		height: 13px;
		accent-color: var(--accent);
		cursor: pointer;
	}
	.brand-safe-toggle:hover {
		color: var(--ink-2);
	}
	.brand-variants {
		display: inline-flex;
		overflow: hidden;
		border: 1px solid var(--line);
		border-radius: var(--r-sm);
	}
	.brand-variants button {
		padding: 7px 10px;
		border: 0;
		border-left: 1px solid var(--line);
		background: transparent;
		color: var(--muted);
		font-family: var(--font-mono);
		font-size: 9px;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		cursor: pointer;
		transition: background var(--t-fast) var(--ease);
	}
	.brand-variants button:first-child {
		border-left: 0;
	}
	.brand-variants button:hover,
	.brand-variants button:focus-visible {
		background: color-mix(in oklab, var(--accent), transparent 92%);
		color: var(--ink);
	}
	.brand-variants button.is-active {
		background: color-mix(in oklab, var(--accent), transparent 86%);
		color: var(--ink);
	}
	.brand-preview-stage {
		min-width: 0;
		min-height: 520px;
		display: grid;
		align-content: center;
		gap: 10px;
		overflow: hidden;
		padding: clamp(18px, 3vw, 34px);
		background: var(--bg);
	}
	.brand-preview-stage.is-portrait {
		min-height: 720px;
	}
	.brand-preview-meta {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		color: var(--muted);
		font-family: var(--font-mono);
		font-size: 9px;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}
	.brand-canvas {
		width: 100%;
		max-width: 100%;
		max-height: 620px;
		height: auto;
		display: block;
		margin: auto;
		overflow: hidden;
		border-radius: 14px;
		box-shadow: 0 30px 80px -40px rgba(0, 0, 0, 0.75);
	}
	/**
	 * A transparent asset needs something behind it in the preview or there is
	 * nothing to look at. The checkerboard is mid-grey so the light mark and the
	 * dark one are both legible on it, and it is a background of the preview only:
	 * the SVG itself stays empty, which is what an export serializes.
	 */
	.brand-canvas.is-clear {
		--check: 24px;
		background-color: #9aa0a6;
		background-image:
			linear-gradient(45deg, #babec4 25%, transparent 25%, transparent 75%, #babec4 75%),
			linear-gradient(45deg, #babec4 25%, transparent 25%, transparent 75%, #babec4 75%);
		background-position:
			0 0,
			calc(var(--check) / 2) calc(var(--check) / 2);
		background-size: var(--check) var(--check);
		box-shadow: none;
	}
	.brand-preview-stage.is-portrait .brand-canvas {
		width: min(100%, 440px);
		height: auto;
		max-height: none;
	}
	.brand-preview-stage.is-wide .brand-canvas {
		border-radius: 8px;
	}
	.brand-card-workspace {
		padding: clamp(18px, 3vw, 32px);
		background: var(--bg);
	}
	@media (max-width: 800px) {
		.brand-assets-layout {
			grid-template-columns: 1fr;
		}
		.brand-assets {
			border-right: 0;
			border-bottom: 1px solid var(--line);
		}
		.brand-asset-list {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.brand-asset-list button {
			border-right: 1px solid var(--line);
		}
		.brand-preview-stage {
			min-height: 420px;
		}
		.brand-preview-stage.is-portrait {
			min-height: 620px;
		}
	}
	@media (max-width: 560px) {
		.brand-asset-list {
			grid-template-columns: 1fr;
		}
		.brand-workspace-head {
			align-items: flex-start;
			flex-direction: column;
		}
		.brand-export-actions {
			width: 100%;
			display: grid;
			grid-template-columns: 1fr 1fr;
		}
		.brand-variants {
			grid-column: 1 / -1;
			justify-self: start;
		}
		.brand-safe-toggle {
			grid-column: 1 / -1;
			width: 100%;
			margin: 0 0 2px;
		}
		.brand-preview-stage {
			min-height: 320px;
			padding: 14px;
		}
		.brand-preview-stage.is-portrait {
			min-height: 560px;
		}
		.brand-card-workspace {
			padding: 14px;
		}
	}
</style>
