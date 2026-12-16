<script lang="ts">
	import { SITE } from '#lib/data.ts';
	import { t } from '#lib/i18n.ts';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import Button from '#lib/components/Button.svelte';
	import Chip from '#lib/components/Chip.svelte';
</script>

<div class="page-anim">
	<PageHeader meta={$t('about.meta')} title={$t('about.title')} variant="about" />

	<section class="section about-section">
		<div class="about-grid">
			<div class="prose about-prose">
				<p>{$t('about.p1')}</p>
				<p>{$t('about.p2')}</p>
				<p>{@html $t('about.p3.html')}</p>
				<h2>{$t('about.h2.good')}</h2>
				<p>{$t('about.good.p')}</p>
				<h2>{$t('about.h2.useful')}</h2>
				<p>{$t('about.useful.p')}</p>
			</div>

			<aside class="col about-aside">
				<div class="uses-box">
					<h2>{$t('about.glance')}</h2>
					<ul class="plain-list">
						<li><span class="k">{$t('about.glance.based')}</span> · {$t('about.location')}</li>
						<li>
							<span class="k">{$t('about.glance.years')}</span> · {$t('about.glance.years.v')}
						</li>
						<li>
							<span class="k">{$t('about.glance.domains')}</span> · {$t('about.glance.domains.v')}
						</li>
						<li><span class="k">{$t('about.glance.langs')}</span> · IT / EN</li>
						<li><span class="k">{$t('about.glance.off')}</span> · {$t('about.glance.off.v')}</li>
					</ul>
				</div>
				<div class="uses-box">
					<h2>{$t('about.stack')}</h2>
					<div class="chip-cloud">
						{#each SITE.stack as t (t)}
							<Chip>{t}</Chip>
						{/each}
						<Chip>Emacs · Org-mode</Chip>
						<Chip>Tmux</Chip>
						<Chip>Git · GitHub Actions</Chip>
					</div>
				</div>
				<div class="uses-box">
					<h2>{$t('about.clients')}</h2>
					<ul class="plain-list">
						<li>
							<span class="k">{$t('about.clients.sdf.period')}</span> · {$t('about.clients.sdf')}
						</li>
						<li>
							<span class="k">{$t('about.clients.worklouder.period')}</span> · {$t(
								'about.clients.worklouder'
							)}
						</li>
					</ul>
				</div>
				<div class="row cta-actions">
					<Button variant="primary" href="/contact/" arrow phone="wide">
						{$t('about.book_call')}
					</Button>
					<Button href="/uses/" phone="wide">{$t('about.what_use')}</Button>
				</div>
			</aside>
		</div>
	</section>
</div>

<style>
	@media (max-width: 720px) {
		/* CTA button groups: center them and let the buttons sit at their natural
		   width instead of stretching full-width with left-aligned text. */
		.cta-actions {
			justify-content: center;
			flex-wrap: wrap;
		}
	}
	.about-grid {
		display: grid;
		grid-template-columns: 1.2fr 1fr;
		gap: var(--sp-7);
	}
	@media (max-width: 900px) {
		.about-grid {
			grid-template-columns: 1fr !important;
			gap: var(--sp-6) !important;
		}
	}
	@media (max-width: 720px) {
		/* Centre the "Core technologies" chip cloud (and its heading) on phones. */
		.chip-cloud {
			justify-content: center;
		}
		.uses-box:has(.chip-cloud) h2 {
			text-align: center;
		}
	}

	.about-section {
		padding-top: var(--sp-7);
	}
	.about-prose {
		margin: 0;
	}
	.about-aside {
		gap: 18px;
	}
	.chip-cloud {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}
</style>
