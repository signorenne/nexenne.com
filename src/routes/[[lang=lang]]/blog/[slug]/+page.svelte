<script lang="ts">
	import { t } from '#lib/i18n.ts';
	import { lpath, staticUrl } from '#lib/paths.ts';
	import { proseEnhance } from '#lib/actions/proseEnhance.ts';
	import { recoverBody } from '#lib/content/article-body.ts';
	import ArticleNav from '#lib/components/ArticleNav.svelte';
	import TranslatedBanner from '#lib/components/TranslatedBanner.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import Button from '#lib/components/Button.svelte';
	import Chip from '#lib/components/Chip.svelte';
	import { tagSlug } from '#lib/content/tags.ts';
	import { coverImages, srcset } from '#lib/srcset.ts';
	import type { ContentLang } from '#lib/content/types.ts';
	import type { PageData } from './$types';

	interface Props {
		data: PageData;
	}

	let { data }: Props = $props();
	let { next, series } = $derived(data);
	let lang = $derived(data.lang as ContentLang);

	let current = $derived(data.post);
	let postEyebrow = $derived(
		[
			current.date,
			current.read,
			...current.categories,
			...(current.tags.length ? [$t('post.tags'), ...current.tags] : [])
		].join(' · ')
	);
	let nextMeta = $derived(next.byLang[lang] ?? next.byLang[next.sourceLang]);
	let related = $derived(
		data.related.map((r) => {
			const m = r.byLang[lang] ?? r.byLang[r.sourceLang];
			return { slug: r.slug, title: m?.title ?? '', date: m?.date ?? '' };
		})
	);
</script>

<div class="page-anim">
	<PageHeader
		meta="/blog/{current.slug}"
		eyebrow={postEyebrow}
		title={current.title}
		variant="post"
	/>

	{#if current.image}
		<figure class="post-cover">
			<img
				src={staticUrl(current.image)}
				srcset={srcset(coverImages(current), staticUrl) || undefined}
				sizes="(max-width: 720px) calc(100vw - 34px), (max-width: 1225px) calc(95vw - 82px), 1080px"
				width={current.imageWidth}
				height={current.imageHeight}
				alt=""
				aria-hidden="true"
				fetchpriority="high"
			/>
		</figure>
	{/if}

	<section class="section post-body">
		<ArticleNav items={current.toc} title={current.title} />
		<div class="prose" use:proseEnhance={data.html} use:recoverBody>
			{#if current.autoTranslated && current.translatedFrom}
				<TranslatedBanner originalLang={current.translatedFrom} />
			{/if}
			{#if series}
				<nav class="post-series" aria-label={$t('post.series.label')}>
					<p class="series-head">
						<span class="series-flag">{$t('post.series.label')}</span>
						<span class="series-name">{series.name}</span>
						<span class="series-count">
							{$t('post.series.part')
								.replace('{n}', String(series.index + 1))
								.replace('{total}', String(series.parts.length))}
						</span>
					</p>
					<ol class="series-parts">
						{#each series.parts as part, i (part.slug)}
							<li>
								{#if i === series.index}
									<span aria-current="page">{part.title}</span>
								{:else}
									<a href={lpath(`/blog/${part.slug}/`, lang)}>{part.title}</a>
								{/if}
							</li>
						{/each}
					</ol>
				</nav>
			{/if}

			<!-- svelte-ignore hydration_html_changed -->
			{@html data.html}

			<div class="divider"></div>
			{#if current.tags.length}
				<nav class="post-tags" aria-label={$t('post.tags')}>
					{#each current.tags as tag (tag)}
						<Chip href={`/blog/tag/${tagSlug(tag)}/`} accent>#{tag}</Chip>
					{/each}
				</nav>
			{/if}
			<p class="post-meta-note">
				{$t('post.updated')}
				{current.lastmod || current.date}.
				<br />{$t('post.path')}
				<span class="mono">content/blog/{current.slug}</span>.
			</p>
		</div>
	</section>

	{#if related.length}
		<section class="section flush-top">
			<h2 class="related-h">{$t('post.related')}</h2>
			<div class="related-grid">
				{#each related as r (r.slug)}
					<a class="uses-box uses-box--link" href={lpath(`/blog/${r.slug}/`, lang)} data-hover>
						<div class="mono muted rel-date">{r.date}</div>
						<div class="rel-title">{r.title}</div>
					</a>
				{/each}
			</div>
		</section>
	{/if}

	<section class="section flush-top">
		<div class="post-foot-grid">
			<div class="uses-box">
				<h2>{$t('post.author')}</h2>
				<p class="small-note">{$t('post.author.body')}</p>
				<div class="row author-actions">
					<Button href="/about/">{$t('post.author.about')}</Button>
					<Button variant="ghost" href="/contact/">{$t('post.author.contact')}</Button>
				</div>
			</div>
			<a class="uses-box uses-box--link" href={lpath(`/blog/${next.slug}/`, lang)} data-hover>
				<h2>{data.nextInSeries ? $t('post.series.next') : $t('post.next')}</h2>
				<div class="mono muted rel-date">{nextMeta?.date}</div>
				<div class="next-title">
					{nextMeta?.title}
				</div>
				<p class="next-desc">{nextMeta?.desc}</p>
			</a>
		</div>
	</section>
</div>

<style>
	.post-series {
		margin: 0 0 var(--sp-5);
		padding: 10px 14px;
		border: 1px dashed var(--line);
		border-left: 3px solid var(--accent);
		background: color-mix(in oklab, var(--accent) 4%, transparent);
		border-radius: 2px;
	}
	.series-head {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 4px 12px;
		margin: 0 0 6px;
		font-family: var(--font-mono);
		font-size: 12px;
		color: var(--ink-2);
	}
	.series-flag {
		font-weight: 600;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--accent);
	}
	.series-name {
		color: var(--ink);
	}
	.series-parts {
		margin: 0;
		padding-left: 1.6em;
		font-size: 0.95em;
	}
	.series-parts li::marker {
		color: var(--accent);
		font-family: var(--font-mono);
	}
	.series-parts [aria-current='page'] {
		color: var(--ink);
		font-weight: 600;
	}

	.post-body {
		display: flex;
		align-items: flex-start;
		gap: var(--sp-5);
	}
	@media (max-width: 720px) {
		.post-body {
			display: block !important;
		}
	}

	.post-body .prose {
		flex: 1;
		min-width: 0;
	}
	@media (max-width: 980px) {
		.post-body {
			display: block;
		}
	}
	.post-cover {
		margin: var(--sp-6) auto 0;
	}
	.post-cover img {
		width: 100%;
		height: auto;
		display: block;
		border-radius: var(--r-md);
		border: 1px solid var(--line);
		aspect-ratio: 16 / 9;
		object-fit: cover;
		background: var(--bg-elev);
	}
	.divider {
		height: 1px;
		background: var(--line);
		margin: var(--sp-5) 0;
	}
	:global(main[data-page='post']) .prose {
		position: relative;
	}
	.post-foot-grid {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: var(--sp-5);
	}
	/* Linkable tag chips at the foot of an article. */
	.post-tags {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	@media (max-width: 720px) {
		.post-foot-grid {
			grid-template-columns: 1fr !important;
			gap: var(--sp-5) !important;
		}
	}

	.post-cover {
		margin: var(--sp-6) auto 0;
		max-width: min(100%, 1080px);
	}
	.post-body {
		padding-top: var(--sp-6);
	}
	.post-meta-note {
		font-size: 13px;
		color: var(--muted);
		font-family: var(--font-mono);
		margin-top: 16px;
	}
	.author-actions {
		margin-top: 12px;
	}
	.next-title {
		font-family: var(--font-display);
		font-size: var(--fs-lg);
		letter-spacing: -0.02em;
	}
	.next-desc {
		font-size: 13px;
		color: var(--ink-2);
		margin-top: 8px;
	}
</style>
