<script lang="ts">
	import { goto } from '$app/navigation';
	import { onMount } from 'svelte';
	import { lhref } from '#lib/paths.ts';
	import { lang, t } from '#lib/i18n.ts';
	import Eyebrow from '#lib/components/Eyebrow.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import TagFilter from '#lib/components/TagFilter.svelte';
	import Button from '#lib/components/Button.svelte';
	import PostRow from '#lib/components/PostRow.svelte';
	import { countTags } from '#lib/content/tags.ts';
	import type { ContentLang } from '#lib/content/types.ts';
	import type { PageData } from './$types';

	interface Props {
		data: PageData;
	}

	let { data }: Props = $props();
	let { posts } = $derived(data);

	let localized = $derived(posts.map((b) => b.byLang[$lang as ContentLang] ?? b.source));

	let q = $state('');
	let activeTag: string | null = $state(null);

	onMount(() => {
		const params = new URL(window.location.href).searchParams;
		const t = params.get('tag');
		activeTag = t && t.trim() ? t : null;
	});

	let tagCounts = $derived(countTags(localized));

	let filtered = $derived(
		localized.filter((p) => {
			if (activeTag && !p.tags.includes(activeTag)) return false;
			if (!q.trim()) return true;
			const needle = q.toLowerCase();
			return (
				p.title.toLowerCase().includes(needle) ||
				p.desc.toLowerCase().includes(needle) ||
				p.tags.some((tg) => tg.toLowerCase().includes(needle))
			);
		})
	);

	function setTag(tag: string | null, e?: Event) {
		e?.preventDefault?.();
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
	<PageHeader meta={$t('blog.meta')} title={$t('blog.title')} ledeHtml={$t('blog.lede.html')} />

	<section class="section index-section">
		<div class="row index-head">
			<Eyebrow>
				{filtered.length}/{localized.length}
				{$t('blog.entries')} · {localized.at(-1)?.date.slice(0, 4) ??
					'2025'}-{localized[0]?.date.slice(0, 4) ?? '2026'}
			</Eyebrow>
			<a href={$lhref('/feed.xml')} target="_blank" rel="noopener" class="mono rss-link" data-hover>
				{$t('blog.rss')} ↗
			</a>
		</div>

		<TagFilter
			bind:q
			{activeTag}
			tags={tagCounts}
			total={localized.length}
			onTag={setTag}
			onClear={clearAll}
		/>

		<div>
			{#each filtered as p (p.slug)}
				<PostRow post={p} variant="blog" onTag={setTag} {activeTag} />
			{:else}
				<div class="bf-empty">
					<p>{$t('blog.filter.empty')}</p>
					<Button onclick={clearAll}>{$t('blog.filter.reset')}</Button>
				</div>
			{/each}
		</div>
	</section>
</div>

<style>
	.rss-link {
		font-size: 12px;
		color: var(--accent);
	}
</style>
