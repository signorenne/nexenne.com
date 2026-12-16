<script lang="ts">
	import { resolve } from '$app/paths';
	import { SITE } from '#lib/data.ts';
	import { t } from '#lib/i18n.ts';
	import { lhref } from '#lib/paths.ts';
	import { contact } from '#lib/stores/contact.ts';
	import LogoMark from './LogoMark.svelte';
	import Chip from './Chip.svelte';

	const year = new Date().getFullYear();
</script>

<footer class="foot">
	<div class="foot-inner">
		<div>
			<div class="brand foot-brand">
				<div class="brand-mark"><LogoMark size={90} /></div>
				<span>Nicolò Plebani</span>
			</div>
			<p class="muted foot-bio">
				{$t('footer.bio')}
			</p>
			<div class="row foot-contact">
				<Chip href={$contact ? `mailto:${$contact.email}` : '/contact/'} size="lg">
					{$contact?.email ?? $t('common.email')}
				</Chip>
				<Chip size="lg">{$t('footer.location')}</Chip>
			</div>
		</div>
		<div class="foot-cols">
			<div>
				<h2>{$t('footer.sitemap')}</h2>
				<a href={$lhref('/')} data-hover>
					{$t('sidemap.home')}
				</a>
				<a href={$lhref('/work/')} data-hover>
					{$t('sidemap.work')}
				</a>
				<a href={$lhref('/services/')} data-hover>
					{$t('sidemap.services')}
				</a>
				<a href={$lhref('/about/')} data-hover>
					{$t('sidemap.about')}
				</a>
				<a href={$lhref('/resume/')} data-hover>
					{$t('sidemap.resume')}
				</a>
				<a href={$lhref('/blog/')} data-hover>
					{$t('footer.l.writing')}
				</a>
				<a href={$lhref('/contact/')} data-hover>
					{$t('sidemap.contact')}
				</a>
			</div>
			<div>
				<h2>{$t('footer.pages')}</h2>
				<a href={$lhref('/now/')} data-hover> /now </a>
				<a href={$lhref('/uses/')} data-hover> /uses </a>
				<a href={$lhref('/terminal/')} data-hover> /terminal </a>
				<a href={$lhref('/brand/')} data-hover> /brand </a>
				<a href={$lhref('/feed.xml')} target="_blank" rel="noopener" data-hover>
					RSS · /feed.xml ↗
				</a>
				<a href={$lhref('/colophon/')} data-hover>
					{$t('footer.colophon')}
				</a>
			</div>
		</div>
		<div class="foot-channels">
			<h2>{$t('footer.channels')}</h2>
			{#each SITE.socials as s (s.key)}
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- absolute URLs from SITE.socials -->
				<a href={s.href} data-hover>
					{$t(`common.${s.key}`)} ·
					<span class="foot-handle">{s.handle}</span>
				</a>
			{/each}
			<a href={$contact ? `mailto:${$contact.email}` : $lhref('/contact/')} data-hover>
				{$t('common.email')} ·
				<span class="foot-handle">{$contact?.email ?? $t('common.contactForm')}</span>
			</a>
		</div>
	</div>
	<div class="foot-bottom">
		<span>{$t('footer.copy').replace('{year}', String(year))}</span>
		<span>
			{SITE.revision}{#if SITE.commit}
				· {SITE.commit}{/if} · {$t('footer.updated')}
			{SITE.updated}
		</span>
	</div>
	<a hidden rel="nofollow" href={resolve('/directory.html')}>directory</a>
</footer>

<style>
	.foot .row {
		gap: 10px;
		flex-wrap: wrap;
		row-gap: 10px;
	}
	.brand {
		display: inline-flex;
		align-items: center;
		gap: 12px;
		font-family: var(--font-mono);
		font-weight: 600;
		font-size: 15px;
		letter-spacing: -0.01em;
	}
	.brand-mark {
		width: 34px;
		height: 34px;
		border: 0;
		border-radius: 8px;
		background: var(--accent);
		overflow: hidden;
		display: grid;
		place-items: center;
		color: var(--accent-ink);
		box-shadow: 0 0 0 4px color-mix(in oklab, var(--accent), transparent 88%);
	}
	footer.foot {
		margin-top: var(--sp-10);
		border-top: 1px solid var(--line);
		background: var(--bg);
	}
	.foot-inner {
		max-width: var(--max-w);
		margin: 0 auto;
		padding: var(--sp-7) var(--page-x) var(--sp-6);
		display: grid;
		grid-template-columns: 1.6fr 1fr 1fr 1fr;
		gap: var(--sp-7) var(--sp-6);
		align-items: start;
	}
	@media (max-width: 880px) {
		/* Brand spans the full width on top; the three link groups sit in a 3-col row
		   below, instead of the cramped 2-col where the brand got squeezed in half. */
		.foot-inner {
			grid-template-columns: 1fr 1fr 1fr;
		}
		.foot-inner > div:first-child {
			grid-column: 1 / -1;
		}
	}
	/* The two middle link lists are wrapped in .foot-cols. On desktop it's invisible
	   (display: contents) so the four columns still flow into .foot-inner's grid; on
	   mobile it becomes a centered flex pair (see the mobile footer block below). */
	.foot-cols {
		display: contents;
	}
	.foot h2 {
		font-family: var(--font-mono);
		text-transform: uppercase;
		font-size: 11px;
		letter-spacing: 0.18em;
		color: var(--muted);
		font-weight: 500;
		margin-bottom: 16px;
	}
	.foot-cols a,
	.foot-channels a {
		display: block;
		padding: 5px 0;
		font-family: var(--font-mono);
		font-size: 13px;
		color: var(--ink-2);
		transition:
			color var(--t-med) var(--ease-out),
			transform var(--t-med) var(--ease-out);
	}
	.foot-cols a:hover,
	.foot-channels a:hover {
		color: var(--accent);
		transform: translateX(3px);
	}
	.foot > .foot-inner > div > .row {
		margin: 16px 0 0 0;
		padding-left: 0;
		justify-content: flex-start;
	}
	.foot-bottom {
		/* Symmetric gutters so the floating tweaks FAB (46px) never covers the bottom text. */
		padding: 18px max(var(--page-x), 78px);
		border-top: 1px solid var(--line);
		display: flex;
		justify-content: space-between;
		gap: 12px;
		font-family: var(--font-mono);
		font-size: 11px;
		color: var(--muted);
		flex-wrap: wrap;
	}
	/* Below 1786px, center the bottom row (like the mobile view) instead of edge-spreading it. */
	@media (min-width: 721px) and (max-width: 1785px) {
		.foot-bottom {
			justify-content: center;
			text-align: center;
		}
	}
	.foot {
		padding-left: 0;
	}
	@media print {
		.foot {
			display: none !important;
		}
	}
	@media (max-width: 720px) {
		.foot-inner {
			grid-template-columns: 1fr !important;
			gap: 24px !important;
		}
		/* Mobile footer: "Identity + centered 2-col":
		   1. brand / bio / contact: centered identity block
		   2. Navigation + Pages: a centered pair of left-aligned link columns
		   3. Channels: centered row of social chips
		   .foot-inner becomes a centered vertical stack; .foot-cols a centered row. */
		.foot-inner {
			display: flex;
			flex-direction: column;
			align-items: center;
			gap: var(--sp-5);
			text-align: center;
		}
		/* 1: identity block */
		.foot-inner > div:first-child {
			max-width: 100%;
		}
		.foot-inner > div:first-child p {
			margin-left: auto !important;
			margin-right: auto !important;
		}
		.foot .brand {
			justify-content: center;
		}
		.foot-inner > div:first-child > .row {
			justify-content: center !important;
			flex-wrap: wrap !important;
		}
		/* 2: the two link lists, centered as a pair with centered content to match
		   the rest of the (centered) mobile footer */
		.foot-cols {
			display: flex;
			justify-content: center;
			gap: var(--sp-7);
			text-align: center;
		}
		.foot-cols h2 {
			text-align: center !important;
			margin-bottom: 10px;
		}
		.foot-cols a {
			text-align: center;
		}
		/* 3: Channels: centered chip row */
		.foot-inner > div:last-child {
			display: flex;
			flex-wrap: wrap;
			justify-content: center;
			align-items: center;
			gap: 8px;
		}
		.foot-inner > div:last-child h2 {
			flex-basis: 100%;
			text-align: center !important;
			margin-bottom: 4px;
		}
		.foot-inner > div:last-child a {
			/* inline-block (not inline-flex): keeps the "Label · handle" text inline so
			   the · keeps equal spacing on both sides. flex would strip the gap. */
			display: inline-block;
			padding: 7px 12px;
			border: 1px solid var(--line);
			border-radius: var(--r-pill);
			font-size: 12px;
		}
		.foot-inner > div:last-child a:hover {
			transform: translateY(-1px);
			border-color: var(--accent);
		}
		.foot-bottom {
			flex-direction: column;
			align-items: center;
			text-align: center;
			gap: 6px;
		}
	}

	.foot-brand {
		margin-bottom: 14px;
	}
	.foot-bio {
		max-width: 38ch;
		font-size: 13px;
		font-family: var(--font-mono);
		line-height: 1.6;
	}
	.foot-contact {
		margin-top: 16px;
	}
	.foot-handle {
		color: var(--muted);
		white-space: nowrap;
	}
</style>
