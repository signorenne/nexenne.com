<script lang="ts">
	import { contact } from '#lib/stores/contact.ts';
	import { t } from '#lib/i18n.ts';
	import OrbitConstellation from './OrbitConstellation.svelte';
	import GlitchRotator from './GlitchRotator.svelte';
	import Eyebrow from './Eyebrow.svelte';
	import Button from './Button.svelte';
	import Chip from './Chip.svelte';

	let iAmWords = $derived($t('hero.iam.words').split('|'));
	let heroChips = $derived($t('hero.chips').split('|'));
</script>

<section class="hero hero-pro">
	<div class="hero-left stagger">
		<div class="hero-tags">
			<span class="status-pill">
				{$t('hero.available')}
			</span>

			<Eyebrow size="lg" phone="hidden">{$t('hero.role')}</Eyebrow>
		</div>

		<h1 class="display hero-display hero-motto">
			<span class="line">{$t('hero.motto.l1')}</span>
			<span class="line">
				{$t('hero.motto.l2.before')}<span class="accent-word">
					{$t('hero.motto.l2.accent')}
				</span>{$t('hero.motto.l2.after')}
			</span>
			<span class="line">{$t('hero.motto.l3')}</span>
			<span class="line">
				{$t('hero.motto.l4.before')}<span class="sweep">{$t('hero.motto.l4.sweep')}</span>{$t(
					'hero.motto.l4.after'
				)}
			</span>
		</h1>
		<p class="hero-attribution">- {$t('hero.motto.author')}</p>

		<div class="hero-iam">
			<span class="iam-pre">{$t('hero.io_sono')}</span>
			<GlitchRotator words={iAmWords} />
		</div>

		<p class="lede">
			{@html $t('hero.lede.html')}
		</p>

		<div class="hero-cta">
			<Button variant="primary" href="/work/" arrow phone="wide">{$t('hero.cta.work')}</Button>
			<Button href="/contact/" phone="wide">{$t('hero.cta.contact')}</Button>
			<Button
				variant="ghost"
				href={$contact ? `mailto:${$contact.email}` : '/contact/'}
				phone="wide"
			>
				{$contact?.email ?? $t('common.email')}
			</Button>
		</div>

		<div class="hero-meta">
			{#each heroChips as chip (chip)}
				<Chip>{chip}</Chip>
			{/each}
		</div>
	</div>

	<div class="hero-right">
		<OrbitConstellation />
		<div class="telemetry">
			<div class="row">
				<span>{$t('hero.tele.firmware')}</span>
				<span class="tele-good">{$t('hero.tele.ok')}</span>
			</div>

			<div class="bar" style="--w: 82%;"></div>
			<div class="row">
				<span>{$t('hero.tele.bond')}</span>
				<span class="tele-good">{$t('hero.tele.synced')}</span>
			</div>
			<div class="bar" style="--w: 100%;"></div>
			<div class="row">
				<span>{$t('hero.tele.can')}</span>
				<span class="tele-idle">{$t('hero.tele.live')}</span>
			</div>
			<div class="bar" style="--w: 63%;"></div>
		</div>

		<div class="hero-decor" aria-hidden="true">
			<span class="decor-portal decor-portal--top" aria-hidden="true"></span>
			<span class="decor-portal decor-portal--bot" aria-hidden="true"></span>
			{#each Array(128) as _, i (i)}
				{@const CODE = '01ABCDEF#&|;<>{}()[]=*+-/?$_~^%'}
				{@const ch = CODE[(i * 7) % CODE.length]}
				{@const x = (i * 23 + 5) % 100}
				{@const dur = 6 + ((i * 17) % 110) / 10}
				{@const delay = -((i * 13) % 180) / 10}
				{@const op = 0.55 + ((i * 11) % 45) / 100}
				{@const size = 11 + ((i * 5) % 6)}
				<span
					class="decor-char"
					style={`left:${x}%;animation-duration:${dur.toFixed(2)}s;animation-delay:${delay.toFixed(2)}s;opacity:${op.toFixed(2)};font-size:${size}px;`}
				>
					{ch}
				</span>
			{/each}
		</div>
	</div>
</section>

<style>
	.status-pill {
		display: inline-flex;
		align-items: center;
		align-self: flex-start;
		gap: 9px;
		padding: 8px 16px;
		border: 1px solid var(--line);
		border-radius: var(--r-pill);
		font-family: var(--font-mono);
		font-size: var(--fs-xs);
		letter-spacing: 0.03em;
		white-space: nowrap;
		color: var(--ink-2);
		background: color-mix(in oklab, var(--bg-elev), var(--accent) 4%);
	}
	.status-pill::before {
		content: '';
		flex: none;
		width: 7px;
		height: 7px;
		border-radius: 50%;
		background: oklch(80% 0.18 145);
		box-shadow: 0 0 0 3px color-mix(in oklab, oklch(80% 0.18 145), transparent 75%);
		animation: pulse 2.2s var(--ease) infinite;
	}
	.hero {
		padding-top: clamp(40px, 5vw, 80px);
		padding-bottom: clamp(40px, 5vw, 80px);
		display: grid;
		grid-template-columns: 1.1fr 0.9fr;
		gap: clamp(20px, 3vw, 64px);

		align-items: stretch;
		min-height: min(86vh, 820px);
		min-height: clamp(540px, 78vh, 820px);
	}
	@media (max-width: 1280px) {
		.hero {
			grid-template-columns: 1fr;
		}
		.hero-right {
			align-items: center;
		}
		.hero-right > * {
			width: 100%;
			max-width: 600px;
		}
		.hero-meta,
		.hero-cta {
			flex-wrap: wrap;
		}
	}
	.hero h1 {
		font-size: clamp(2.6rem, 8vw, 5.6rem);
		line-height: 0.98;
		letter-spacing: -0.035em;
	}
	.hero h1 .accent-word {
		color: var(--accent);
		font-style: italic;
	}
	.hero h1 .sweep {
		position: relative;
		display: inline-block;
		white-space: nowrap;
	}
	.hero h1 .sweep::after {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0.1em;
		height: 0.12em;
		background: var(--accent);
		transform-origin: left;
		animation: sweep 1.4s var(--ease-out) 0.4s both;
	}
	@keyframes sweep {
		0% {
			transform: scaleX(0);
		}
		100% {
			transform: scaleX(1);
		}
	}
	.hero-meta {
		display: flex;
		gap: var(--sp-3);
		flex-wrap: wrap;
		margin-top: var(--sp-5);
	}
	.hero-cta {
		display: flex;
		gap: var(--sp-3);
		margin-top: var(--sp-6);
		flex-wrap: wrap;
	}
	.hero-pro {
		position: relative;
		isolation: isolate;
	}
	.hero-left {
		display: flex;
		flex-direction: column;
		gap: 18px;
		min-width: 0;
	}
	.hero-right {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: 14px;
		min-width: 0;

		padding-top: 88px;
	}
	@media (max-width: 1280px) {
		.hero-right {
			padding-top: 0;
		}
	}
	.hero-tags {
		display: flex;
		flex-direction: column;
		gap: 18px;
		align-self: flex-start;
	}
	.hero-display {
		font-family: var(--font-display);
		font-size: clamp(2.6rem, 7vw, 5.4rem);
		line-height: 0.95;
		letter-spacing: -0.04em;
		font-weight: 700;
		display: block;
	}
	.hero-display .line {
		display: block;
		text-wrap: balance;
	}
	.hero-display .accent-word {
		color: var(--accent);
		font-style: italic;
	}
	.hero-display .sweep {
		position: relative;
		display: inline-block;
	}
	.hero-display .sweep::after {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0.08em;
		height: 0.18em;
		background: color-mix(in oklab, var(--accent), transparent 60%);
		z-index: -1;
	}
	.telemetry {
		border: 1px solid var(--line);
		border-radius: var(--r-md);
		padding: 14px 16px;
		background: var(--bg-elev);
		font-family: var(--font-mono);
		font-size: 11.5px;
		color: var(--ink-2);
		display: grid;
		gap: 10px;
		transition:
			border-color var(--t-med) var(--ease-out),
			background var(--t-med) var(--ease-out);
	}
	.telemetry:hover {
		border-color: var(--line-2);
		background: color-mix(in oklab, var(--bg-elev), var(--accent) 3%);
	}
	.telemetry .row {
		display: grid;
		grid-template-columns: 1fr auto;
		gap: 12px;
		align-items: center;
	}
	.telemetry .row > span:last-child {
		transition: text-shadow var(--t-med) var(--ease-out);
	}
	.telemetry:hover .row > span:last-child {
		animation: tele-blink 1.4s steps(2) infinite;
		text-shadow: 0 0 8px color-mix(in oklab, var(--accent), transparent 50%);
	}
	@keyframes tele-blink {
		0%,
		70%,
		100% {
			opacity: 1;
		}
		72%,
		78% {
			opacity: 0.55;
		}
	}
	.telemetry .bar {
		height: 6px;
		background: var(--bg-soft);
		border: 1px solid var(--line);
		border-radius: 99px;
		overflow: hidden;
		position: relative;
	}
	.telemetry .bar::after {
		content: '';
		position: absolute;
		left: 0;
		top: 0;
		bottom: 0;
		background: linear-gradient(90deg, var(--accent), var(--accent-2));
		width: var(--w, 60%);
		border-radius: inherit;
		animation: barpulse 4s var(--ease) infinite;
		transition: filter var(--t-med) var(--ease-out);
	}
	.telemetry:hover .bar::after {
		animation-duration: 1.6s;
		filter: brightness(1.15) saturate(1.2);
	}
	.telemetry .bar::before {
		content: '';
		position: absolute;
		top: 0;
		bottom: 0;
		width: 35%;
		background: linear-gradient(
			90deg,
			transparent 0%,
			color-mix(in oklab, white, transparent 60%) 50%,
			transparent 100%
		);
		transform: translateX(-110%);
		pointer-events: none;
		z-index: 2;
		border-radius: inherit;
	}
	.telemetry:hover .bar::before {
		animation: tele-scan 1.8s linear infinite;
	}
	.telemetry .bar:nth-child(4)::before {
		animation-delay: 0.25s;
	}
	.telemetry .bar:nth-child(6)::before {
		animation-delay: 0.5s;
	}
	@keyframes tele-scan {
		from {
			transform: translateX(-110%);
		}
		to {
			transform: translateX(320%);
		}
	}
	@keyframes barpulse {
		0%,
		100% {
			opacity: 1;
		}
		50% {
			opacity: 0.7;
		}
	}
	:global(.motion-off) .telemetry .bar::after,
	:global(.motion-off) .telemetry .bar::before,
	:global(.motion-off) .telemetry .row > span:last-child {
		animation: none !important;
	}
	.hero-decor {
		flex: 1 1 auto;
		min-height: 200px;
		position: relative;
		overflow: hidden;
		pointer-events: none;
		mask-image: linear-gradient(
			to bottom,
			transparent 0%,
			rgba(0, 0, 0, 0.6) 6%,
			black 18%,
			black 82%,
			rgba(0, 0, 0, 0.6) 94%,
			transparent 100%
		);
		-webkit-mask-image: linear-gradient(
			to bottom,
			transparent 0%,
			rgba(0, 0, 0, 0.6) 6%,
			black 18%,
			black 82%,
			rgba(0, 0, 0, 0.6) 94%,
			transparent 100%
		);
	}
	.decor-portal {
		position: absolute;
		left: 8%;
		right: 8%;
		height: 1px;
		background: linear-gradient(
			90deg,
			transparent 0%,
			color-mix(in oklab, var(--accent), transparent 20%) 25%,
			color-mix(in oklab, var(--accent), white 30%) 50%,
			color-mix(in oklab, var(--accent), transparent 20%) 75%,
			transparent 100%
		);
		box-shadow:
			0 0 6px color-mix(in oklab, var(--accent), transparent 40%),
			0 0 18px color-mix(in oklab, var(--accent), transparent 72%);
		pointer-events: none;
		z-index: 2;
		animation: decor-portal-pulse 3.2s var(--ease) infinite;
	}
	.decor-portal--top {
		top: 0;
	}
	.decor-portal--bot {
		bottom: 0;
		animation-delay: -1.6s;
	}
	@keyframes decor-portal-pulse {
		0%,
		100% {
			opacity: 0.45;
			filter: brightness(1);
		}
		50% {
			opacity: 1;
			filter: brightness(1.4);
		}
	}
	:global(.motion-off) .decor-portal {
		animation: none;
		opacity: 0.6;
	}
	.decor-char {
		position: absolute;
		top: -2em;
		font-family: var(--font-mono);
		font-size: 14px;
		line-height: 1;
		font-weight: 500;

		color: var(--accent);
		user-select: none;
		white-space: pre;
		will-change: transform;
		animation: decor-fall linear infinite;
	}
	@keyframes decor-fall {
		to {
			transform: translateY(1100px);
		}
	}
	:global(.motion-off) .decor-char {
		animation: none !important;
		opacity: 0 !important;
	}
	@media (max-width: 1280px) {
		.hero-decor {
			display: none;
		}
	}
	.stagger > * {
		opacity: 0;
		transform: translateY(10px);
		animation: stag 600ms var(--ease-out) forwards;
	}
	.stagger > *:nth-child(1) {
		animation-delay: 60ms;
	}
	.stagger > *:nth-child(2) {
		animation-delay: 130ms;
	}
	.stagger > *:nth-child(3) {
		animation-delay: 200ms;
	}
	.stagger > *:nth-child(4) {
		animation-delay: 270ms;
	}
	.stagger > *:nth-child(5) {
		animation-delay: 340ms;
	}
	.stagger > *:nth-child(6) {
		animation-delay: 410ms;
	}
	.stagger > *:nth-child(7) {
		animation-delay: 480ms;
	}
	.stagger > *:nth-child(8) {
		animation-delay: 550ms;
	}
	@keyframes stag {
		to {
			opacity: 1;
			transform: none;
		}
	}
	:global(.motion-off) .stagger > * {
		opacity: 1;
		transform: none;
		animation: none;
	}
	.hero-motto {
		font-size: clamp(2rem, 5vw, 4rem);
		line-height: 1.02;
		letter-spacing: -0.04em;
		text-wrap: balance;
		font-style: italic;
		font-weight: 600;
	}
	.hero-motto .line {
		display: block;
	}
	.hero-motto .accent-word {
		font-style: italic;
		font-weight: 700;
	}
	.hero-attribution {
		font-family: var(--font-mono);
		font-size: clamp(11px, 1.1vw, 13px);
		font-style: italic;
		color: var(--muted);
		letter-spacing: 0.08em;
		text-transform: lowercase;
		margin: 8px 0 0;
		padding-left: 2px;
	}
	.hero-iam {
		display: inline-flex;
		align-items: baseline;
		gap: 12px;
		margin-top: 6px;
		font-family: var(--font-mono);
		font-size: clamp(13px, 1.3vw, 15px);
		letter-spacing: 0.02em;
		color: var(--ink-2);
		padding: 10px 14px;
		border: 1px solid var(--line);
		border-radius: 999px;
		background: var(--bg-elev);
		align-self: flex-start;
		max-width: 100%;
		position: relative;
	}
	.hero-iam .iam-pre {
		text-transform: lowercase;
		color: var(--muted);
		padding-left: 8px;
		letter-spacing: 0.14em;
		font-size: 11px;
	}
	.hero-pro::before {
		content: '';
		position: absolute;
		inset: 0;
		pointer-events: none;
		background: repeating-linear-gradient(
			to bottom,
			transparent 0 3px,
			color-mix(in oklab, var(--ink), transparent 96%) 3px 4px
		);
		mix-blend-mode: overlay;
		opacity: 0.5;
		mask-image: linear-gradient(to bottom, transparent, black 20%, black 80%, transparent);
	}
	:global(.motion-off) .hero-pro::before {
		opacity: 0.25;
	}
	@media print {
		.hero-pro {
			display: none !important;
		}
		.telemetry {
			display: none !important;
		}
	}
	@media (max-width: 720px) {
		.hero h1,
		.hero .display {
			font-size: clamp(2.4rem, 11vw, 4rem) !important;
		}
		.hero {
			text-align: center;
		}
		.hero h1,
		.hero .display,
		.hero-meta,
		.hero-cta,
		.hero p,
		.hero .lede {
			margin-left: auto !important;
			margin-right: auto !important;
		}
		.hero-cta {
			justify-content: center !important;
			flex-wrap: wrap;
		}
		.hero-meta {
			justify-content: center !important;
			flex-wrap: wrap;
		}
		.hero-left {
			align-items: center !important;
		}
		.hero-iam {
			align-self: center !important;
		}
		.hero-tags {
			align-self: stretch;
			width: 100%;
		}
		.hero-tags > .status-pill {
			display: block;
			align-self: stretch;
			white-space: normal;
			border: none;
			background: none;
			padding: 0;
			border-radius: 0;
		}
		.hero-tags > .status-pill::before {
			display: inline-block;
			vertical-align: middle;
			margin-right: 8px;
		}
	}

	.tele-good {
		color: var(--accent);
	}
	.tele-idle {
		color: var(--muted);
	}
</style>
