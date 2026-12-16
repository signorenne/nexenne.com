<script lang="ts">
	import { goto } from '$app/navigation';
	import { onMount } from 'svelte';
	import { lhref, staticUrl } from '#lib/paths.ts';
	import { lang, t } from '#lib/i18n.ts';
	import { marqueeOverflow } from '#lib/actions/marqueeOverflow.ts';
	import Eyebrow from '#lib/components/Eyebrow.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import TagFilter from '#lib/components/TagFilter.svelte';
	import Button from '#lib/components/Button.svelte';
	import Chip from '#lib/components/Chip.svelte';
	import { countTags } from '#lib/content/tags.ts';
	import type { ContentLang } from '#lib/content/types.ts';
	import type { PageData } from './$types';

	interface Props {
		data: PageData;
	}

	let { data }: Props = $props();
	let { works } = $derived(data);

	let localized = $derived(works.map((b) => b.byLang[$lang as ContentLang] ?? b.source));

	let q = $state('');
	let activeTag: string | null = $state(null);

	onMount(() => {
		const params = new URL(window.location.href).searchParams;
		const t = params.get('tag');
		activeTag = t && t.trim() ? t : null;
	});

	let tagCounts = $derived(countTags(localized));

	let filtered = $derived(
		localized.filter((w) => {
			if (activeTag && !w.tags.includes(activeTag)) return false;
			if (!q.trim()) return true;
			const needle = q.toLowerCase();
			return (
				w.title.toLowerCase().includes(needle) ||
				w.summary.toLowerCase().includes(needle) ||
				w.client.toLowerCase().includes(needle) ||
				w.role.toLowerCase().includes(needle) ||
				w.tags.some((tg) => tg.toLowerCase().includes(needle))
			);
		})
	);

	function setTag(tag: string | null) {
		activeTag = tag;
		const url = new URL(window.location.href);
		if (tag) url.searchParams.set('tag', tag);
		else url.searchParams.delete('tag');
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- the current URL with a new query
		void goto(url, { shallow: true, replace: true });
	}

	function clearAll() {
		q = '';
		setTag(null);
	}
</script>

<div class="page-anim blog-index">
	<PageHeader meta={$t('work.meta')} title={$t('work.title')} lede={$t('work.lede')} />

	<section class="section index-section">
		<div class="row index-head">
			<Eyebrow>
				{filtered.length}/{localized.length}
				{filtered.length === 1 ? $t('work.project') : $t('work.projects')}
			</Eyebrow>
		</div>

		<TagFilter
			bind:q
			{activeTag}
			tags={tagCounts}
			total={localized.length}
			onTag={setTag}
			onClear={clearAll}
		/>

		<div class="bento bento--varied">
			{#each filtered as w, i (w.slug)}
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
								<span>{String(i + 1).padStart(2, '0')}</span>
								<span>·</span>
								<span>{w.year}</span>
								<span>·</span>
								<span>{w.client}</span>
							</div>
						</div>
						<h2 class="work-title">{w.title}</h2>
						<div class="summary" use:marqueeOverflow={{ axis: 'y' }}>
							<p class="marquee-track-y">{w.summary}</p>
						</div>
					</div>
					<div class="tags">
						{#each w.tags.slice(0, 3) as tag (tag)}
							<Chip onclick={() => setTag(tag)} active={activeTag === tag}>{tag}</Chip>
						{/each}
					</div>
				</div>
			{:else}
				<div class="bf-empty">
					<p>{$t('work.filter.empty')}</p>
					<Button onclick={clearAll}>{$t('blog.filter.reset')}</Button>
				</div>
			{/each}
		</div>
	</section>
</div>

<style>
	.work-title {
		margin-top: 10px;
	}
	.bf-empty {
		grid-column: 1 / -1;
	}
</style>
