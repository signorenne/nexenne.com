<script lang="ts">
	import { lhref, staticUrl } from '#lib/paths.ts';
	import Hero from '#lib/components/Hero.svelte';
	import Marquee from '#lib/components/Marquee.svelte';
	import { contact } from '#lib/stores/contact.ts';
	import { lang, t } from '#lib/i18n.ts';
	import { marqueeOverflow } from '#lib/actions/marqueeOverflow.ts';
	import Eyebrow from '#lib/components/Eyebrow.svelte';
	import SectionHead from '#lib/components/SectionHead.svelte';
	import Button from '#lib/components/Button.svelte';
	import Chip from '#lib/components/Chip.svelte';
	import PostRow from '#lib/components/PostRow.svelte';
	import type { ContentLang } from '#lib/content/types.ts';
	import type { PageData } from './$types';

	interface Props {
		data: PageData;
	}

	let { data }: Props = $props();
	let { posts, works, worksTotal, postsTotal } = $derived(data);

	let sourcePosts = $derived(posts.map((b) => b.byLang[$lang as ContentLang] ?? b.source));
	let localizedWorks = $derived(works.map((b) => b.byLang[$lang as ContentLang] ?? b.source));
</script>

<div class="page-anim">
	<Hero />

	<Marquee items={$t('home.marquee.items').split('|')} />

	<section class="section stats-section">
		<div class="stats">
			<div class="stat">
				<div class="v">5<span class="unit">{$t('home.stats.year.unit')}</span></div>
				<div class="k">{$t('home.stats.year.k')}</div>
			</div>
			<div class="stat">
				<div class="v">{worksTotal}</div>
				<div class="k">{$t('home.stats.projects.k')}</div>
			</div>
			<div class="stat">
				<div class="v">{postsTotal}</div>
				<div class="k">{$t('home.stats.writings.k')}</div>
			</div>
			<div class="stat">
				<div class="v">1<span class="unit">{$t('home.stats.award.unit')}</span></div>
				<div class="k">{$t('home.stats.award.k')}</div>
			</div>
		</div>
	</section>

	<section class="section">
		<SectionHead eyebrow={$t('home.work.eyebrow')} title={$t('home.work.title')}>
			{#snippet action()}
				<Button variant="ghost" href="/work/" arrow>{$t('home.work.all')}</Button>
			{/snippet}
		</SectionHead>

		<div class="bento bento--spotlight">
			{#each localizedWorks as w, i (w.slug)}
				<div class="bento-item" class:has-cover={!!w.cover} class:is-feature={w.feature} data-hover>
					<a class="card-link" href={$lhref(`/work/${w.slug}/`)} aria-label={w.title}></a>
					{#if w.cover}
						<figure
							class="bento-cover accent-{w.color}"
							class:is-contain={w.coverFit === 'contain'}
						>
							<img
								src={staticUrl(w.cover)}
								width={w.coverWidth}
								height={w.coverHeight}
								alt=""
								aria-hidden="true"
								loading="lazy"
								decoding="async"
							/>
						</figure>
					{/if}
					<div class="bento-copy">
						<div class="meta" use:marqueeOverflow>
							<div class="meta-track">
								<span>
									{String(i + 1).padStart(2, '0')} / {String(worksTotal).padStart(2, '0')}
								</span>
								<span>·</span>
								<span>{w.year}</span>
								<span>·</span>
								<span>{w.client}</span>
							</div>
						</div>
						<h3 class="work-title">{w.title}</h3>
						<div class="summary" use:marqueeOverflow={{ axis: 'y' }}>
							<p class="marquee-track-y">{w.summary}</p>
						</div>
					</div>
					<div class="tags">
						{#each w.tags.slice(0, 3) as t (t)}
							<Chip>{t}</Chip>
						{/each}
					</div>
				</div>
			{/each}
		</div>
	</section>

	<section class="section">
		<SectionHead eyebrow={$t('home.services.eyebrow')} title={$t('home.services.title')}>
			{#snippet action()}
				<Button variant="ghost" href="/services/" arrow>{$t('home.services.details')}</Button>
			{/snippet}
		</SectionHead>
		<div class="svc-grid">
			{#each ['01', '02', '03', '04', '05'] as num (num)}
				<div class="svc" data-hover>
					<a class="card-link" href={$lhref('/services/')} aria-label={$t(`services.${num}.title`)}
					></a>
					<span class="num">{num}</span>
					<div>
						<h3>{$t(`services.${num}.title`)}</h3>
						<p>{$t(`services.${num}.body`)}</p>
					</div>
					<span class="price">{$t(`services.${num}.price`)}</span>
				</div>
			{/each}
		</div>
	</section>

	<section class="section">
		<SectionHead eyebrow={$t('home.writing.eyebrow')} title={$t('home.writing.title')}>
			{#snippet action()}
				<Button variant="ghost" href="/blog/" arrow>{$t('home.writing.archive')}</Button>
			{/snippet}
		</SectionHead>
		<div>
			{#each sourcePosts as p (p.slug)}
				<PostRow post={p} />
			{/each}
		</div>
	</section>

	<section class="section">
		<div class="home-cta-grid">
			<div class="cta-glow"></div>
			<div class="cta-copy">
				<Eyebrow>{$t('home.cta.eyebrow')}</Eyebrow>
				<h2 class="display cta-title">
					{$t('home.cta.title')}
				</h2>
			</div>
			<div class="col cta-side">
				<p class="lede cta-lede">{$t('home.cta.body')}</p>
				<div class="row cta-buttons">
					<Button variant="primary" href="/contact/" arrow phone="wide">
						{$t('home.cta.book')}
					</Button>
					<Button href={$contact ? `mailto:${$contact.email}` : '/contact/'} phone="wide">
						{$contact?.email ?? $t('common.email')}
					</Button>
				</div>
			</div>
		</div>
	</section>
</div>

<style>
	.stats {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 1px;
		background: var(--line);
		border: 1px solid var(--line);
		border-radius: var(--r-md);
		overflow: hidden;
	}
	@media (max-width: 780px) {
		.stats {
			grid-template-columns: 1fr 1fr;
		}
	}
	.stat {
		padding: var(--sp-5);
		background: var(--bg-elev);
		cursor: default;
		transition:
			background var(--t-med) var(--ease-out),
			color var(--t-med) var(--ease-out);
	}
	.stat:hover {
		background: color-mix(in oklab, var(--bg-elev), var(--accent) 6%);
	}
	.stat .v {
		font-family: var(--font-display);
		font-size: var(--fs-2xl);
		letter-spacing: -0.04em;
		transition: color var(--t-med) var(--ease-out);
	}
	.stat .v .unit {
		color: var(--accent);
		font-size: 0.45em;
		vertical-align: top;
		line-height: 1.4;
		margin-left: 3px;
		font-family: var(--font-mono);
		letter-spacing: 0;
	}
	.stat:hover .v {
		color: var(--accent);
	}
	.stat .k {
		font-family: var(--font-mono);
		font-size: 11px;
		color: var(--muted);
		letter-spacing: 0.12em;
		text-transform: uppercase;
		margin-top: 6px;
		transition: color var(--t-med) var(--ease-out);
	}
	.stat:hover .k {
		color: var(--ink-2);
	}
	@media (max-width: 720px) {
		.stats {
			grid-template-columns: 1fr 1fr !important;
			gap: 1px;
		}
		.stat {
			aspect-ratio: auto !important;
			padding: 12px 14px !important;
			min-height: 0;
			display: flex;
			flex-direction: column;
			gap: 6px;
			overflow: hidden;
		}
		.stat .v {
			font-size: clamp(1.25rem, 6vw, 1.6rem) !important;
			line-height: 1.1;
			flex: 0 0 auto;
		}
		.stat .v .unit {
			font-size: 0.45em !important;
			margin-left: 3px;
			vertical-align: top;
			line-height: 1.4;
		}
		.stat .k {
			font-size: 9px !important;
			letter-spacing: 0.06em;
			line-height: 1.3;
			display: -webkit-box;
			-webkit-line-clamp: 3;
			line-clamp: 3;
			-webkit-box-orient: vertical;
			overflow: hidden;
			flex: 0 0 auto;
		}
		.home-cta-grid > div {
			text-align: center;
		}
		.home-cta-grid h2,
		.home-cta-grid .display {
			margin-left: auto !important;
			margin-right: auto !important;
			text-align: center !important;
		}
		.home-cta-grid .lede,
		.home-cta-grid p {
			margin-left: auto !important;
			margin-right: auto !important;
			text-align: center !important;
		}
		.home-cta-grid .row {
			justify-content: center;
			flex-wrap: wrap;
		}
		.home-cta-grid .col {
			align-items: center !important;
		}
	}
	@media (max-width: 420px) {
		.stats {
			/* Keep the stat boxes as a 2-column grid (not a single-column list) even on
			   narrow phones like the Pixel 7 (412px), which fall under this breakpoint. */
			grid-template-columns: 1fr 1fr !important;
		}
	}
	@media (max-width: 720px) {
		.home-cta-grid {
			grid-template-columns: 1fr !important;
			gap: var(--sp-5) !important;
			padding: clamp(20px, 5vw, 32px) !important;
			align-items: start !important;
		}
		.home-cta-grid h2 {
			font-size: clamp(1.7rem, 7vw, 2.4rem) !important;
		}
	}

	.stats-section {
		padding-top: var(--sp-7);
		padding-bottom: var(--sp-7);
	}
	.work-title {
		margin-top: 12px;
	}
	.home-cta-grid {
		border: 1px solid var(--line);
		border-radius: var(--r-lg);
		padding: clamp(32px, 6vw, 72px);
		background: var(--bg-elev);
		display: grid;
		grid-template-columns: 1.4fr 1fr;
		gap: var(--sp-6);
		align-items: center;
		position: relative;
		overflow: hidden;
	}
	.cta-glow {
		position: absolute;
		inset: 0;
		opacity: 0.4;
		background: radial-gradient(
			80% 60% at 100% 0,
			color-mix(in oklab, var(--accent), transparent 70%),
			transparent 70%
		);
		pointer-events: none;
	}
	.cta-copy {
		position: relative;
		min-width: 0;
	}
	.cta-title {
		margin-top: 14px;
		font-size: clamp(1.8rem, 3.4vw, 2.8rem);
		max-width: 24ch;
		text-wrap: balance;
	}
	.cta-side {
		position: relative;
		gap: var(--sp-4);
		min-width: 0;
	}
	.cta-lede {
		margin: 0;
	}
	.cta-buttons {
		flex-wrap: wrap;
	}
</style>
