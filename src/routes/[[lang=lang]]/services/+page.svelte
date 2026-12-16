<script lang="ts">
	import { t } from '#lib/i18n.ts';
	import SectionHead from '#lib/components/SectionHead.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import Button from '#lib/components/Button.svelte';
	import Chip from '#lib/components/Chip.svelte';

	const services = ['01', '02', '03', '04', '05'] as const;
	const phases = ['w0', 'w1', 'w25', 'w6'] as const;
</script>

<div class="page-anim">
	<PageHeader
		meta={$t('services.meta')}
		title={$t('services.title')}
		lede={$t('services.description')}
		variant="services"
	/>

	<section class="section">
		<div class="svc-grid">
			{#each services as num (num)}
				<div class="svc" data-hover>
					<span class="num">{num}</span>
					<div>
						<h2>{$t(`services.${num}.title`)}</h2>
						<p>{$t(`services.${num}.body`)}</p>
						<div class="row svc-chips">
							<Chip>{$t('services.chip.sla')}</Chip>
							<Chip>{$t('services.chip.remote')}</Chip>
							<Chip>{$t('services.chip.onsite')}</Chip>
						</div>
					</div>
					<span class="price">{$t(`services.${num}.price`)}</span>
				</div>
			{/each}
		</div>
	</section>

	<section class="section">
		<SectionHead eyebrow={$t('services.process.eyebrow')} title={$t('services.process.title')} />
		<div class="timeline">
			{#each phases as ph (ph)}
				<div class="item">
					<div class="time">{$t(`services.${ph}.time`)}</div>
					<div class="body">
						<h3>{$t(`services.${ph}.t`)}</h3>
						<p>{$t(`services.${ph}.b`)}</p>
					</div>
				</div>
			{/each}
		</div>
	</section>

	<section class="section">
		<div class="services-booking-grid">
			<div>
				<h3 class="display booking-title">{$t('services.booking.title')}</h3>
				<p class="booking-body">{$t('services.booking.body')}</p>
			</div>
			<Button variant="primary" href="/contact/" arrow phone="wide">{$t('services.start')}</Button>
		</div>
	</section>
</div>

<style>
	:global(main[data-page='services']) .svc {
		position: relative;
	}

	.svc-chips {
		margin-top: 14px;
		gap: 6px;
	}
	.services-booking-grid {
		border: 1px solid var(--line);
		border-radius: var(--r-md);
		padding: var(--sp-6);
		background: var(--bg-elev);
		display: grid;
		grid-template-columns: 1fr auto;
		gap: var(--sp-5);
		align-items: center;
	}
	.booking-title {
		margin-bottom: 6px;
	}
	.booking-body {
		color: var(--ink-2);
	}

	@media (max-width: 720px) {
		.services-booking-grid {
			grid-template-columns: 1fr;
			gap: var(--sp-4);
			text-align: center;
			justify-items: center;
		}
		.services-booking-grid > div {
			justify-self: stretch;
		}
	}
</style>
