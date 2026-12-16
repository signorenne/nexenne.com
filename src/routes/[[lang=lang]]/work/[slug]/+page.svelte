<script lang="ts">
	import { lang, t } from '#lib/i18n.ts';
	import { lhref, staticUrl } from '#lib/paths.ts';
	import { proseEnhance } from '#lib/actions/proseEnhance.ts';
	import { recoverBody } from '#lib/content/article-body.ts';
	import ArticleNav from '#lib/components/ArticleNav.svelte';
	import TranslatedBanner from '#lib/components/TranslatedBanner.svelte';
	import Eyebrow from '#lib/components/Eyebrow.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import Button from '#lib/components/Button.svelte';
	import Chip from '#lib/components/Chip.svelte';
	import type { ContentLang } from '#lib/content/types.ts';
	import type { PageData } from './$types';

	interface Props {
		data: PageData;
	}

	let { data }: Props = $props();
	let { next } = $derived(data);

	let current = $derived(data.caseStudy);
	let nextMeta = $derived(next.byLang[$lang as ContentLang] ?? next.byLang[next.sourceLang]);
	let related = $derived(
		data.related.map((r) => {
			const m = r.byLang[$lang as ContentLang] ?? r.byLang[r.sourceLang];
			return { slug: r.slug, title: m?.title ?? '', client: m?.client ?? '' };
		})
	);
</script>

<div class="page-anim">
	<PageHeader
		meta="/work/{current.slug}"
		eyebrow="{current.year} · {current.client} · {current.role}"
		title={current.title}
		lede={current.summary}
		variant="case"
	/>

	<section class="section pad-top">
		<figure
			class="case-cover accent-{current.color}"
			class:is-contain={current.coverFit === 'contain'}
		>
			{#if current.cover}
				<img
					src={staticUrl(current.cover)}
					width={current.coverWidth}
					height={current.coverHeight}
					alt=""
					aria-hidden="true"
				/>
			{/if}
			<figcaption class="cc-readout" aria-hidden="true">
				<span>
					<span class="k">{$t('case.k.case')}</span><span class="v">/{current.slug}</span>
				</span>
				<span><span class="k">{$t('case.k.year')}</span><span class="v">{current.year}</span></span>
				<span>
					<span class="k">{$t('case.k.client')}</span><span class="v">{current.client}</span>
				</span>
				<span><span class="k">{$t('case.k.role')}</span><span class="v">{current.role}</span></span>
			</figcaption>
		</figure>

		<div class="case-body">
			<ArticleNav items={current.toc} title={current.title} />
			<div class="case-body-grid">
				<div class="prose case-prose" use:proseEnhance={data.html} use:recoverBody>
					{#if current.autoTranslated && current.translatedFrom}
						<TranslatedBanner originalLang={current.translatedFrom} />
					{/if}
					<!-- svelte-ignore hydration_html_changed -->
					{@html data.html}
				</div>

				<aside class="col case-aside">
					<div class="uses-box">
						<h2>{$t('case.facts')}</h2>
						<ul class="plain-list">
							<li><span class="k">{$t('case.facts.client')}</span> · {current.client}</li>
							<li><span class="k">{$t('case.facts.role')}</span> · {current.role}</li>
							<li><span class="k">{$t('case.facts.year')}</span> · {current.year}</li>
							{#each current.metrics as m (m.k)}
								<li><span class="k">{m.k}</span> · {m.v}</li>
							{/each}
						</ul>
					</div>
					<div class="uses-box">
						<h2>{$t('case.stack')}</h2>
						<div class="row case-tags">
							{#each current.tags as tag (tag)}
								<Chip href={`/work/?tag=${encodeURIComponent(tag)}`}>{tag}</Chip>
							{/each}
						</div>
					</div>
				</aside>
			</div>
		</div>
	</section>

	<section class="section pad-top">
		<div class="case-next">
			<a class="case-next-link" href={$lhref(`/work/${next.slug}/`)} data-hover>
				<Eyebrow>{$t('case.next')}</Eyebrow>
				<h3 class="next-title">{nextMeta?.title}</h3>
				<p class="next-meta">
					{nextMeta?.client} · {nextMeta?.year}
				</p>
			</a>
			<div class="row">
				<Button variant="ghost" href="/work/">{$t('case.all')}</Button>
				<Button variant="primary" href={`/work/${next.slug}/`} arrow>
					{$t('case.read')}
					{nextMeta?.title}
				</Button>
			</div>
		</div>
	</section>

	{#if related.length}
		<section class="section flush-top">
			<h2 class="related-h">{$t('case.related')}</h2>
			<div class="related-grid">
				{#each related as r (r.slug)}
					<a class="uses-box uses-box--link" href={$lhref(`/work/${r.slug}/`)} data-hover>
						<div class="mono muted rel-date">{r.client}</div>
						<div class="rel-title">{r.title}</div>
					</a>
				{/each}
			</div>
		</section>
	{/if}
</div>

<style>
	.case-body {
		display: flex;
		align-items: flex-start;
		gap: var(--sp-5);
	}
	@media (max-width: 720px) {
		.case-body {
			display: block !important;
		}
	}

	.case-body-grid {
		flex: 1;
		min-width: 0;
		display: grid;
		grid-template-columns: 1.4fr 1fr;
		gap: var(--sp-7);
	}
	@media (max-width: 980px) {
		.case-body-grid {
			grid-template-columns: 1fr;
		}
	}
	/* The project cover reads like the blog's, then earns its own identity back from
	   the accent tint and the technical readout across the foot. */
	.case-cover {
		position: relative;
		width: 100%;
		margin: 0;
		aspect-ratio: 21 / 9;
		border-radius: var(--r-lg);
		overflow: hidden;
		border: 1px solid var(--line);
		background: color-mix(in oklab, var(--bg-elev), var(--accent) 6%);
	}
	.case-cover img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
	}
	/* A portrait screenshot or a diagram cropped to a landscape frame shows a
	   useless slice of itself, so it is contained instead and matted on the
	   project's own accent. */
	.case-cover.is-contain {
		background: color-mix(in oklab, var(--bg-elev), var(--accent) 10%);
	}
	.case-cover.is-contain img {
		object-fit: contain;
		padding: clamp(14px, 2.4vw, 28px);
	}
	/* A wash of the project's own accent, so two covers never read the same. */
	.case-cover::before {
		content: '';
		position: absolute;
		inset: 0;
		z-index: 1;
		pointer-events: none;
		background:
			radial-gradient(
				circle at 22% 12%,
				color-mix(in oklab, var(--accent), transparent 78%),
				transparent 58%
			),
			linear-gradient(
				to top,
				color-mix(in oklab, #05060a, transparent 12%) 0%,
				color-mix(in oklab, #05060a, transparent 62%) 34%,
				transparent 68%
			);
	}
	.case-cover .cc-readout {
		position: absolute;
		inset: auto 0 0 0;
		z-index: 2;
		display: flex;
		flex-wrap: wrap;
		gap: 6px 22px;
		padding: 14px clamp(14px, 2.4vw, 24px);
		font-family: var(--font-mono);
		font-size: 10px;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}
	.case-cover .cc-readout > span {
		display: inline-flex;
		align-items: baseline;
		gap: 7px;
		min-width: 0;
	}
	.case-cover .cc-readout .k {
		color: var(--accent);
		font-weight: 700;
	}
	.case-cover .cc-readout .v {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		color: #e8ebf2;
	}
	@media (max-width: 720px) {
		.case-cover {
			aspect-ratio: 4 / 3;
		}
		.case-cover .cc-readout {
			max-width: 46%;
			font-size: 9px;
		}
	}
	.case-next {
		display: grid;
		grid-template-columns: 1fr auto;
		align-items: center;
		gap: var(--sp-5);
		padding: var(--sp-5);
		border: 1px solid var(--line);
		border-radius: var(--r-md);
		background: var(--bg-elev);
		transition:
			border-color var(--t-med) var(--ease-out),
			background var(--t-med) var(--ease-out);
	}
	.case-next:hover {
		border-color: var(--ink);
	}
	.case-next-link {
		color: inherit;
		text-decoration: none;
		display: block;
	}
	.case-next-link:hover h3 {
		color: var(--accent);
	}
	@media (max-width: 720px) {
		.case-body-grid {
			grid-template-columns: 1fr !important;
			gap: var(--sp-6);
		}
		.case-cover {
			aspect-ratio: 4 / 3;
		}
		.case-cover .cc-readout {
			gap: 4px 14px;
			padding: 10px 12px;
			font-size: 8.5px;
		}
		.case-next {
			grid-template-columns: 1fr !important;
			text-align: center !important;
			gap: var(--sp-4) !important;
		}
		.case-next .row {
			justify-content: center;
			flex-wrap: wrap;
		}
		.case-next-link {
			text-align: center;
		}
	}

	.pad-top {
		padding-top: var(--sp-6);
	}
	.case-body {
		margin-top: var(--sp-6);
	}
	.case-prose {
		margin: 0;
	}
	.case-aside {
		gap: 16px;
	}
	.case-tags {
		gap: 6px;
		flex-wrap: wrap;
	}
	.next-title {
		margin-top: 8px;
	}
	.next-meta {
		color: var(--ink-2);
		font-size: 13px;
		margin-top: 4px;
	}
</style>
