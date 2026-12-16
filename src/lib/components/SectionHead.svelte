<script lang="ts">
	import type { Snippet } from 'svelte';
	import Eyebrow from './Eyebrow.svelte';

	interface Props {
		eyebrow: string;
		title: string;
		/** A control beside the title, such as a link to the full list. */
		action?: Snippet;
	}

	let { eyebrow, title, action }: Props = $props();
</script>

<div class="section-head">
	<div>
		<Eyebrow>{eyebrow}</Eyebrow>
		<h2>{title}</h2>
	</div>
	{@render action?.()}
</div>

<style>
	.section-head {
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: var(--sp-5);
		margin-bottom: var(--sp-7);
		flex-wrap: wrap;
	}
	.section-head h2 {
		max-width: 22ch;
		margin-top: 8px;
	}

	@media (max-width: 720px) {
		.section-head {
			flex-direction: column;
			align-items: center;
			justify-content: center;
			text-align: center;
			gap: 14px;
		}
		.section-head > div {
			width: 100%;
			text-align: center;
		}
		.section-head h2 {
			margin-left: auto;
			margin-right: auto;
			text-align: center;
			max-width: 100%;
			overflow-wrap: break-word;
		}
	}
</style>
