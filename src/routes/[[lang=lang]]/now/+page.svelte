<script lang="ts">
	import { SITE } from '#lib/data.ts';
	import { t } from '#lib/i18n.ts';
	import PageHeader from '#lib/components/PageHeader.svelte';

	const items = ['tw', 'wk', 'ev', 'rd', 'os'] as const;
</script>

<div class="page-anim">
	<PageHeader meta={$t('now.meta')} title={$t('now.title')} lede={$t('now.lede')} />

	<section class="section">
		<div class="timeline">
			{#each items as id (id)}
				<div class="item">
					<div class="time">{$t(`now.${id}.t`)}</div>
					<div class="body">
						<h2>{$t(`now.${id}.h`)}</h2>
						<p>{$t(`now.${id}.b`)}</p>
					</div>
				</div>
			{/each}
		</div>
		<p
			style="margin-top: var(--sp-5); font-family: var(--font-mono); font-size: 12px; color: var(--muted);"
		>
			{$t('now.updated')} <span style="color: var(--ink-2);">{SITE.nowUpdated}</span> · Bergamo
		</p>
	</section>
</div>

<style>
	:global(main[data-page='now']) .timeline .time {
		font-weight: 600;
	}
</style>
