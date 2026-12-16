<script lang="ts">
	import { t } from '#lib/i18n.ts';
	import ModKey from '#lib/components/ModKey.svelte';
	import LoadingCube from '#lib/components/LoadingCube.svelte';
	import Eyebrow from '#lib/components/Eyebrow.svelte';
	import Button from '#lib/components/Button.svelte';

	interface Props {
		/** The HTTP status the page reports: 404 on the not-found page, the error's on the error page. */
		status: number;
	}

	let { status }: Props = $props();
</script>

<svelte:head>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="page-anim notfound">
	<Eyebrow>HTTP {status} · {$t('404.eyebrow').replace(/^HTTP 404 · /, '')}</Eyebrow>
	<h1 class="big">{status}</h1>
	<h2 class="display notfound-title">{$t('404.title')}</h2>
	<p class="lede notfound-lede">
		{$t('404.body')}
		(<span class="kbd"><ModKey /></span> + <span class="kbd">K</span>)
	</p>
	<div class="row notfound-actions">
		<Button variant="primary" href="/">{$t('404.home')}</Button>
		<Button href="/work/">{$t('404.browse')}</Button>
	</div>
	<div class="notfound-orb">
		<LoadingCube size={110} halo={200} />
		<span class="core-orb-mark">{status}</span>
		<span class="core-orb-dots" aria-hidden="true">
			<span></span><span></span><span></span>
		</span>
	</div>
</div>

<style>
	.kbd {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		border: 1px solid var(--line);
		background: var(--bg-elev);
		padding: 2px 6px;
		border-radius: 4px;
		font-family: var(--font-mono);
		font-size: 10.5px;
	}
	.notfound {
		padding: var(--sp-10) 0;
		display: grid;
		place-items: center;
		text-align: center;
		gap: var(--sp-5);
	}
	.notfound .big {
		font-family: var(--font-display);
		font-weight: inherit;
		font-size: clamp(8rem, 20vw, 16rem);
		line-height: 0.85;
		letter-spacing: -0.06em;
		color: var(--accent);
	}
	.notfound-orb {
		position: relative;
		width: 200px;
		height: 200px;
		margin-top: var(--sp-5);
		margin-bottom: 56px;
		display: grid;
		place-items: center;
	}
	.notfound-orb .core-orb-mark {
		bottom: -28px;
		font-size: 12px;
	}
	.notfound-orb .core-orb-dots {
		bottom: -52px;
	}
	.notfound .notfound-title {
		max-width: 24ch;
		text-align: center;
	}
	.notfound .notfound-lede {
		text-align: center;
	}
	.notfound .notfound-actions {
		margin-top: 8px;
	}
	.core-orb-mark {
		position: absolute;
		left: 50%;
		bottom: 8px;
		transform: translateX(-50%);
		font-family: var(--font-mono);
		font-size: 10px;
		font-weight: 700;
		letter-spacing: 0.18em;
		color: var(--accent);
		text-shadow: 0 0 8px color-mix(in oklab, var(--accent), transparent 60%);
		pointer-events: none;
		z-index: 2;
	}
	.core-orb-dots {
		position: absolute;
		left: 50%;
		bottom: -6px;
		transform: translateX(-50%);
		display: inline-flex;
		gap: 4px;
		z-index: 2;
		pointer-events: none;
	}
	.core-orb-dots span {
		width: 4px;
		height: 4px;
		border-radius: 50%;
		background: var(--accent);
		opacity: 0.4;
		animation: core-orb-dot 1.2s var(--ease) infinite;
	}
	.core-orb-dots span:nth-child(2) {
		animation-delay: 0.15s;
	}
	.core-orb-dots span:nth-child(3) {
		animation-delay: 0.3s;
	}
	:global(.motion-off) .core-orb-dots span {
		animation: none;
		opacity: 0.6;
	}
	@keyframes core-orb-dot {
		0%,
		60%,
		100% {
			opacity: 0.3;
			transform: translateY(0);
		}
		30% {
			opacity: 1;
			transform: translateY(-2px);
		}
	}
</style>
