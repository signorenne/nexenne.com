<script lang="ts">
	import { t } from '#lib/i18n.ts';
	import { tagSlug } from '#lib/content/tags.ts';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import PostRow from '#lib/components/PostRow.svelte';
	import Eyebrow from '#lib/components/Eyebrow.svelte';
	import Button from '#lib/components/Button.svelte';
	import type { PageData } from './$types';

	interface Props {
		data: PageData;
	}

	let { data }: Props = $props();
	let count = $derived(
		data.posts.length === 1
			? $t('tag.count.one')
			: $t('tag.count.other').replace('{count}', String(data.posts.length))
	);
	const tagHref = (tag: string) => `/blog/tag/${tagSlug(tag)}/`;
</script>

<div class="page-anim blog-index">
	<PageHeader
		meta="/blog/tag/{data.tag.slug}"
		eyebrow={$t('post.tags')}
		title={$t('tag.title').replace('{tag}', data.tag.name)}
	/>

	<section class="section index-section">
		<div class="row index-head">
			<Eyebrow>{count}</Eyebrow>
			<Button variant="ghost" href="/blog/">{$t('tag.all')}</Button>
		</div>

		<div>
			{#each data.posts as p (p.slug)}
				<PostRow post={p} variant="blog" {tagHref} />
			{/each}
		</div>
	</section>
</div>
