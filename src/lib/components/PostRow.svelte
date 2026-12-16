<script lang="ts">
	import type { PostMeta } from '#lib/content/types.ts';
	import { lhref, staticUrl } from '#lib/paths.ts';
	import Chip from './Chip.svelte';
	import { srcset } from '#lib/srcset.ts';

	interface Props {
		post: PostMeta;
		/**
		 * home: the short list, with the first two tags in a column of their own;
		 * blog: the archive, with a cover column, the tags as filter buttons
		 * under the description and a rail on the left.
		 */
		variant?: 'home' | 'blog';
		/** blog: called with the tag of the tag button pressed. */
		onTag?: (tag: string) => void;
		/** blog: the app path of a tag's page; when given, the tags are links to it. */
		tagHref?: (tag: string) => string;
		/** blog: the tag whose button shows as on. */
		activeTag?: string | null;
	}

	let { post, variant = 'home', onTag, tagHref, activeTag = null }: Props = $props();
</script>

<div class="post-row" class:post-row--blog={variant === 'blog'} data-hover>
	<span class="date">{post.date}</span>
	<div>
		<div class="title"><a href={$lhref(`/blog/${post.slug}/`)}>{post.title}</a></div>
		<p class="desc">{post.desc}</p>
		{#if variant === 'blog'}
			<div class="row tags">
				{#each post.tags as tag (tag)}
					{#if tagHref}
						<Chip href={tagHref(tag)}>{tag}</Chip>
					{:else}
						<Chip onclick={() => onTag?.(tag)} active={activeTag === tag}>{tag}</Chip>
					{/if}
				{/each}
			</div>
		{/if}
	</div>
	{#if variant === 'home'}
		<div class="row tags">
			{#each post.tags.slice(0, 2) as tag (tag)}
				<Chip>{tag}</Chip>
			{/each}
		</div>
	{:else if post.image}
		<div class="post-thumb">
			<img
				src={staticUrl(post.thumbs[0]?.src ?? post.image)}
				srcset={srcset(post.thumbs, staticUrl) || undefined}
				sizes={post.thumbs.length ? '(min-width: 1632px) 560px, calc(44vw - 158px)' : undefined}
				width={post.imageWidth}
				height={post.imageHeight}
				alt=""
				aria-hidden="true"
				loading="lazy"
				decoding="async"
			/>
		</div>
	{:else}
		<div></div>
	{/if}
	<span class="read">{post.read}</span>
</div>

<style>
	@media (max-width: 720px) {
		.desc {
			margin-left: auto !important;
			margin-right: auto !important;
		}
	}
	@media (max-width: 720px) {
		.desc {
			overflow-wrap: anywhere;
			word-break: break-word;
		}
	}

	.post-row {
		position: relative;
		display: grid;
		grid-template-columns: 100px 1.2fr 1fr 80px;
		gap: var(--sp-5);
		padding: var(--sp-5) 0;
		border-bottom: 1px solid var(--line);
		align-items: baseline;
		cursor: pointer;
		transition:
			background var(--t-med) var(--ease-out),
			padding var(--t-med) var(--ease-out),
			color var(--t-med) var(--ease-out);
	}
	.post-row:hover {
		background: color-mix(in oklab, var(--bg-elev), var(--accent) 5%);
		padding-left: 22px;
		padding-right: 6px;
	}
	.post-row:has(.title a:focus-visible) {
		outline: 2px solid var(--accent);
		outline-offset: 3px;
		border-radius: 4px;
	}
	.title {
		font-family: var(--font-display);
		font-size: var(--fs-lg);
		letter-spacing: -0.015em;
		transition: color var(--t-med) var(--ease-out);
	}
	.post-row:hover .title {
		color: var(--accent);
	}
	.title a::after {
		content: '';
		position: absolute;
		inset: 0;
		z-index: 1;
	}
	@supports selector(:has(*)) {
		.title a:focus-visible {
			outline: none;
		}
	}
	.date {
		font-family: var(--font-mono);
		font-size: 12px;
		color: var(--muted);
		transition: color var(--t-med) var(--ease-out);
	}
	.post-row:hover .date {
		color: var(--accent);
	}
	.desc {
		margin-top: 6px;
		color: var(--ink-2);
		font-size: var(--fs-sm);
		line-height: 1.5;
		max-width: 52ch;
		transition: color var(--t-med) var(--ease-out);
	}
	.post-row:hover .desc {
		color: var(--ink);
	}
	.tags {
		gap: 6px;
	}
	.post-row--blog .tags {
		position: relative;
		z-index: 2;
		margin-top: 10px;
		flex-wrap: wrap;
		pointer-events: none;
	}
	.read {
		font-family: var(--font-mono);
		font-size: 11px;
		color: var(--muted);
		text-align: right;
		transition:
			color var(--t-med) var(--ease-out),
			transform var(--t-med) var(--ease-out);
	}
	.post-row:hover .read {
		color: var(--ink-2);
		transform: translateX(-3px);
	}

	.post-thumb {
		width: 100%;
		aspect-ratio: 16 / 9;
		border-radius: var(--r-sm);
		overflow: hidden;
		background: var(--bg-elev);
		border: 1px solid var(--line);
		align-self: center;
		transition:
			border-color var(--t-med) var(--ease-out),
			transform var(--t-med) var(--ease-out);
	}
	.post-thumb img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
		/* Keep a 3D transform in the resting state too so the image stays on its own
		   composited layer across the whole transition. Returning to a bare scale(1)
		   would tear the layer down and re-rasterize on the last frame, which reads as
		   a snap when the hover image settles back to its original size. */
		transform: translateZ(0);
		backface-visibility: hidden;
		transition: transform 600ms var(--ease-out);
	}
	.post-row:hover .post-thumb {
		border-color: var(--accent);
	}
	.post-row:hover .post-thumb img {
		transform: translateZ(0) scale(1.04);
	}

	.post-row--blog::before {
		content: '';
		position: absolute;
		left: -6px;
		top: 18px;
		bottom: 18px;
		width: 2px;
		background: var(--line);
		transition: background var(--t-fast) var(--ease);
	}
	.post-row--blog:hover::before {
		background: var(--accent);
	}

	@media (max-width: 780px) {
		.post-thumb {
			display: none;
		}
		.post-row {
			grid-template-columns: 1fr;
			gap: 8px;
		}
		.read {
			text-align: left;
		}
	}

	@media (max-width: 720px) {
		.post-row,
		.post-row:hover {
			grid-template-columns: 1fr;
			gap: 6px;
			padding: 16px 0;
			text-align: left;
		}
		.read {
			display: none;
		}
		.desc {
			margin-left: 0;
			margin-right: 0;
			text-align: left;
		}
		.title {
			text-align: left;
		}
		.tags {
			justify-content: flex-start;
		}
	}
</style>
