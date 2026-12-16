<script lang="ts">
	import { page } from '$app/state';
	import { SIDEMAP_ROUTES, SITE } from '#lib/data.ts';
	import { t } from '#lib/i18n.ts';
	import { stripLang } from '#lib/paths.ts';

	interface Props {
		route: string;
	}

	let { route }: Props = $props();

	const SECTION: Record<string, string> = {
		post: 'blog',
		tag: 'blog',
		case: 'work',
		card: 'brand'
	};

	let r = $derived(
		page.error ? undefined : SIDEMAP_ROUTES.find((x) => x.id === (SECTION[route] ?? route))
	);
	let path = $derived(stripLang(page.url.pathname).replace(/\/+$/, '') || '/');
	let label = $derived(
		(r ? $t(r.labelKey) : $t('404.eyebrow').replace(/^HTTP 404 · /, '')).toUpperCase()
	);
</script>

<div class="page-stamp" aria-hidden="true">
	<span class="ps-row">
		<span class="ps-k">FRAME</span><span class="ps-v">{r?.hex ?? '0x??'}</span>
	</span>
	<span class="ps-row"><span class="ps-k">ROUTE</span><span class="ps-v">{path}</span></span>
	<span class="ps-row"><span class="ps-k">PAGE</span><span class="ps-v">{label}</span></span>
	<span class="ps-row"><span class="ps-k">REV</span><span class="ps-v">{SITE.revision}</span></span>
</div>

<style>
	.page-stamp {
		position: absolute;
		top: 20px;
		right: var(--page-x);
		z-index: 20;
		display: grid;
		grid-template-columns: auto auto;
		column-gap: 14px;
		row-gap: 3px;
		align-items: center;
		font-family: var(--font-mono);
		font-size: 10px;
		color: var(--muted);
		letter-spacing: 0.06em;
		text-transform: uppercase;
		padding: 10px 12px;
		border: 1px dashed var(--line);
		border-radius: 6px;
		background: color-mix(in oklab, var(--bg-elev), transparent 50%);
		pointer-events: none;
		user-select: none;
	}
	.page-stamp .ps-row {
		display: contents;
	}
	.page-stamp .ps-k {
		color: var(--muted);
	}
	.page-stamp .ps-v {
		color: var(--ink-2);
		justify-self: end;
	}
	.page-stamp .ps-v:first-of-type,
	.page-stamp .ps-row:first-child .ps-v {
		color: var(--accent);
		font-weight: 600;
	}
	@media (max-width: 1439px) {
		.page-stamp {
			display: none;
		}
	}
	@media print {
		.page-stamp {
			display: none !important;
		}
	}
</style>
