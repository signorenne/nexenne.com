<script lang="ts">
	import Button from '#lib/components/Button.svelte';
	import { lang } from '#lib/i18n.ts';
	import { contact } from '#lib/stores/contact.ts';
	import type { PageData } from './$types';

	interface Props {
		data: PageData;
	}

	let { data }: Props = $props();
	let resumes = $derived(data.resumes);
	let resume = $derived($lang === 'it' ? resumes.it : resumes.en);
	let ats = $derived(resume.labels.ats);

	function printCV() {
		if (typeof window !== 'undefined') window.print();
	}
</script>

<svelte:head>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="page-anim ats-page">
	<!--
		The eyebrow is a paragraph, not a heading: the document below owns the only
		h1 on the page, and the toolbar disappears when printing anyway.
	-->
	<div class="ats-tools">
		<p class="meta">{ats.title}</p>
		<div class="row">
			<Button variant="primary" onclick={printCV} arrow>{resume.labels.download}</Button>
			<Button variant="ghost" href="/resume/">{ats.back}</Button>
		</div>
	</div>

	<!--
		Everything below is deliberately plain: one column, normal flow, no photo,
		no tables, no chips and no icons. Applicant tracking systems read the
		document top to bottom and map sections by their heading text, so the shape
		of this markup is the feature. Keep it boring.
	-->
	<article class="ats-doc" data-print-headings="own">
		<h1 class="ats-name">{resume.name}</h1>
		<p class="ats-role">{resume.role}</p>
		<p>{resume.motto}</p>
		<ul class="ats-contact">
			{#if $contact}
				<li>{$contact.email}</li>
				<li>{$contact.phone}</li>
			{/if}
			<li>{resume.contact.location}</li>
			<li>{resume.contact.website}</li>
			<li>{resume.contact.github}</li>
			{#if $contact}
				<li>{resume.labels.born}: {$contact.born}</li>
			{/if}
		</ul>

		<h2>{ats.summary}</h2>
		{#each resume.quote.trim().split(/\n\s*\n/) as paragraph (paragraph)}
			<p>{paragraph}</p>
		{/each}

		<h2>{ats.experience}</h2>
		{#each resume.experience as e (e.company + e.date)}
			<h3>{e.role}</h3>
			<p class="ats-org">{e.company}</p>
			<p class="ats-meta">{e.date} | {e.location}</p>
			{#if e.headline}
				<p>{e.headline}</p>
			{/if}
			<ul>
				{#each e.points as p (p)}
					<li>{p}</li>
				{/each}
			</ul>
			{#if e.tags.length}
				<p class="ats-tags"><strong>{ats.tags}:</strong> {e.tags.join(', ')}</p>
			{/if}
		{/each}

		<h2>{ats.projects}</h2>
		{#each resume.projects as p (p.name)}
			<h3>{p.name}</h3>
			<p class="ats-org">{p.kind}</p>
			<p class="ats-meta">{p.date} | {p.location}</p>
			{#if p.headline}
				<p>{p.headline}</p>
			{/if}
			<ul>
				{#each p.points as pt (pt)}
					<li>{pt}</li>
				{/each}
			</ul>
			{#if p.link}
				<p class="ats-meta">{p.link}</p>
			{/if}
			{#if p.tags.length}
				<p class="ats-tags"><strong>{ats.tags}:</strong> {p.tags.join(', ')}</p>
			{/if}
		{/each}

		<h2>{ats.skills}</h2>
		{#each resume.skills as g (g.title)}
			<p class="ats-skill"><strong>{g.title}:</strong> {[...g.items, ...g.more].join(', ')}</p>
		{/each}

		<h2>{ats.education}</h2>
		{#each resume.education as ed (ed.degree)}
			<h3>{ed.degree}</h3>
			<p class="ats-meta">{ed.school} | {ed.date}</p>
		{/each}

		<h2>{ats.languages}</h2>
		<p>{resume.languages.map((l) => `${l.name}: ${l.level}`).join(' | ')}</p>

		<h2>{ats.awards}</h2>
		{#each resume.awards as a (a.title)}
			<h3>{a.title}{a.year ? `, ${a.year}` : ''}</h3>
			<p>{a.body}</p>
		{/each}

		{#if resume.writing}
			<h2>{ats.writing}</h2>
			<p>{resume.writing.body.replace('{count}', String(data.postsTotal))}</p>
			<p class="ats-meta">{resume.writing.link}</p>
		{/if}

		{#if resume.hobbies.length}
			<h2>{resume.labels.off_screen}</h2>
			<p>{resume.hobbies.join(', ')}</p>
		{/if}

		{#if resume.consent}
			<p class="ats-consent">{resume.consent}</p>
		{/if}
	</article>
</div>

<style>
	/* The parser-safe twin of the CV sheet. It renders as a plain document: one
	   column, black on white in both themes, a common system font, no decoration.
	   An applicant tracking system reads the exported PDF top to bottom, so nothing
	   here may float, position absolutely, or reorder content. Dull on purpose. */
	.ats-page {
		max-width: 210mm;
		margin: 0 auto;
	}
	.ats-tools .meta {
		display: block;
		margin: 0 0 12px;
	}
	.ats-doc {
		margin-top: var(--sp-4);
		padding: 16mm 14mm;
		background: #fff;
		color: #000;
		border: 1px solid var(--line);
		border-radius: 6px;
		/* A widely installed sans, not a brand webfont: the PDF has to stay readable
		   and selectable wherever it lands. */
		font-family: Arial, Helvetica, ui-sans-serif, system-ui, sans-serif;
		font-size: 10.5pt;
		line-height: 1.4;
		letter-spacing: normal;
	}
	.ats-doc :is(h1, h2, h3) {
		font-family: inherit;
	}
	.ats-doc p {
		margin: 0 0 6pt;
	}
	.ats-doc ul {
		margin: 0 0 8pt;
		padding-left: 16pt;
	}
	.ats-doc li {
		margin: 0 0 2pt;
	}
	.ats-doc .ats-name {
		margin: 0 0 2pt;
		font-size: 20pt;
		font-weight: 700;
		letter-spacing: normal;
	}
	.ats-doc .ats-role {
		margin: 0 0 6pt;
		font-size: 12pt;
		font-weight: 700;
	}
	.ats-doc .ats-contact {
		list-style: none;
		margin: 0 0 4pt;
		padding: 0;
	}
	.ats-doc .ats-contact li {
		margin: 0;
	}
	.ats-doc h2 {
		margin: 13pt 0 5pt;
		padding-bottom: 2pt;
		border-bottom: 1px solid #000;
		font-size: 12pt;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.04em;
	}
	.ats-doc h3 {
		margin: 9pt 0 1pt;
		font-size: 11pt;
		font-weight: 700;
	}
	.ats-doc .ats-org {
		margin: 0 0 1pt;
		font-weight: 700;
	}
	.ats-doc .ats-meta {
		margin: 0 0 4pt;
	}
	.ats-doc .ats-consent {
		margin: 12pt 0 0;
		font-size: 9pt;
	}
	@media print {
		.ats-tools {
			display: none !important;
		}
		.ats-page {
			max-width: none;
		}
		.ats-doc {
			margin: 0 !important;
			padding: 0 !important;
			border: 0 !important;
			border-radius: 0 !important;
			font-size: 10pt;
		}
		/* A heading stranded at the foot of a page splits the section it names, which
		   is exactly the kind of gap that costs a parser a whole block. */
		.ats-doc h2,
		.ats-doc h3,
		.ats-doc .ats-org {
			break-after: avoid;
			page-break-after: avoid;
		}
		.ats-doc li {
			break-inside: avoid;
			page-break-inside: avoid;
		}
	}
</style>
