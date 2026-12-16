<script lang="ts">
	import type { Snippet } from 'svelte';
	import Eyebrow from './Eyebrow.svelte';

	interface Props {
		/** The small uppercase line above the title, such as the page's path. */
		meta: string;
		title: string;
		/** A line with the accent dot between the meta and the title. */
		eyebrow?: string;
		lede?: string;
		/** A lede that carries markup (it is inserted as HTML). */
		ledeHtml?: string;
		/**
		 * The looks a page asks for: about (dashed rule), services (lede spacing
		 * of the density), contact (mono title), case and post (no rule, for the
		 * cover that follows; post also a smaller title), resume (bottom-aligned,
		 * hidden in print), terminal (a positioned header), brand (lede spacing).
		 */
		variant?:
			| 'default'
			| 'about'
			| 'services'
			| 'contact'
			| 'case'
			| 'post'
			| 'resume'
			| 'terminal'
			| 'brand';
		/** Controls under the title, laid out in a row. */
		actions?: Snippet;
	}

	let {
		meta,
		title,
		eyebrow = '',
		lede = '',
		ledeHtml = '',
		variant = 'default',
		actions
	}: Props = $props();

	// A long title takes a smaller scale, so the page's content starts within the
	// first screen (docs/components.org, PageHeader).
	const LONG_TITLE = 60;
	let long = $derived(title.length > LONG_TITLE);
</script>

<header class="page-title page-title--{variant}" class:page-title--long={long}>
	<div><span class="meta">{meta}</span></div>
	<div>
		{#if eyebrow}
			<Eyebrow phone="box">{eyebrow}</Eyebrow>
		{/if}
		<h1 class="display" class:with-eyebrow={!!eyebrow}>{title}</h1>
		{#if ledeHtml}
			<p class="lede">{@html ledeHtml}</p>
		{:else if lede}
			<p class="lede">{lede}</p>
		{/if}
		{#if actions}
			<div class="row actions">{@render actions()}</div>
		{/if}
	</div>
</header>

<style>
	.page-title {
		display: grid;
		grid-template-columns: 1fr;
		gap: var(--sp-3);
		align-items: start;

		padding: calc(var(--sp-9) + var(--sp-6)) clamp(140px, 14vw, 190px) var(--sp-6) 0;
		border-bottom: 1px solid var(--line);
	}
	.page-title .meta {
		font-family: var(--font-mono);
		font-size: 11px;
		color: var(--muted);
		letter-spacing: 0.12em;
		text-transform: uppercase;
	}
	.page-title h1 {
		font-size: clamp(2.5rem, 6.4vw, 5.2rem);
		letter-spacing: -0.035em;
	}
	.page-title .with-eyebrow {
		margin-top: 14px;
	}
	.page-title .lede {
		margin-top: 16px;
		padding-bottom: 8px;
	}
	.actions {
		margin-top: 16px;
	}
	@media (max-width: 880px) {
		.page-title {
			padding-right: 0;
			padding-top: var(--sp-9);
		}
	}

	.page-title--about {
		border-bottom-style: dashed;
	}
	.page-title--services .lede {
		margin-top: var(--sp-4);
	}
	.page-title--contact h1 {
		font-family: var(--font-mono);
		letter-spacing: -0.04em;
	}
	.page-title--case {
		border-bottom: 0;
		padding-bottom: 0;
	}
	.page-title--post {
		border-bottom: 0;
	}
	.page-title--post h1 {
		font-size: clamp(2rem, 4.8vw, 4rem);
		max-width: 26ch;
	}
	.page-title--resume {
		align-items: end;
	}
	.page-title--resume > div:last-child {
		text-align: left;
	}
	.page-title--terminal {
		position: relative;
	}
	.page-title--brand .lede {
		margin-top: 14px;
	}

	@media (max-width: 720px) {
		.page-title {
			grid-template-columns: 1fr;
			padding: var(--sp-7) 0 var(--sp-5);
			gap: 12px;
			text-align: center;
			justify-items: center;
		}
		.page-title > div {
			width: 100%;
		}
		.page-title h1 {
			font-size: clamp(2rem, 9vw, 3rem);
		}
		.page-title .meta,
		.page-title .lede {
			display: inline-block;
		}
		.page-title .lede {
			max-width: 38ch;
			margin-left: auto;
			margin-right: auto;
		}
	}

	/* The page stamp shows from 1440 px only (PageStamp.svelte): below that the
	   header takes the room it kept on the right. */
	@media (max-width: 1439px) {
		.page-title {
			padding-right: 0;
		}
	}
	@media (min-width: 721px) {
		.page-title--long {
			padding-top: calc(var(--sp-8) + var(--sp-4));
		}
		.page-title--long h1 {
			font-size: clamp(2.25rem, 4vw, 3.2rem);
		}
	}
	@media (max-width: 720px) {
		.page-title--post {
			text-align: left;
			justify-items: start;
		}
		.page-title--post h1 {
			max-width: none;
		}
		.page-title--long h1 {
			font-size: 1.3rem;
		}
	}

	@media print {
		.page-title--resume {
			display: none !important;
		}
	}
</style>
