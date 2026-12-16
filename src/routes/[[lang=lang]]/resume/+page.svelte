<script lang="ts">
	import { lhref, staticUrl } from '#lib/paths.ts';
	import { contact } from '#lib/stores/contact.ts';
	import { t, lang } from '#lib/i18n.ts';
	import LogoMark from '#lib/components/LogoMark.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import Button from '#lib/components/Button.svelte';
	import { cardMottoSegments } from '#lib/brand/cards.ts';
	import type { PageData } from './$types';

	interface Props {
		data: PageData;
	}

	let { data }: Props = $props();
	let resumes = $derived(data.resumes);
	let resume = $derived($lang === 'it' ? resumes.it : resumes.en);
	let labels = $derived(resume.labels);
	let featured = $derived(resume.experience.filter((e) => !e.brief));
	let earlier = $derived(resume.experience.filter((e) => e.brief));
	let skills = $derived(resume.skills.filter((g) => g.items.length));
	let writingParts = $derived(resume.writing?.body.split('{count}') ?? []);
	let mottoSegments = $derived(
		cardMottoSegments({
			l1: $t('hero.motto.l1'),
			l2Before: $t('hero.motto.l2.before'),
			l2Accent: $t('hero.motto.l2.accent'),
			l2After: $t('hero.motto.l2.after'),
			l3: $t('hero.motto.l3'),
			l4Before: $t('hero.motto.l4.before'),
			l4Sweep: $t('hero.motto.l4.sweep'),
			l4After: $t('hero.motto.l4.after')
		})
	);

	const icons = {
		mail: [
			'M4 6h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1z',
			'm3 7 9 6 9-6'
		],
		phone: ['M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z', 'M11 18h2'],
		pin: [
			'M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z',
			'M12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z'
		],
		globe: [
			'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z',
			'M3 12h18',
			'M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z'
		],
		code: ['m8 7-5 5 5 5', 'm16 7 5 5-5 5', 'm14 4-4 16'],
		born: [
			'M5 21v-8a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v8',
			'M3 21h18',
			'M12 12V9',
			'M12 8c-1.2-1-1.2-2.5 0-4 1.2 1.5 1.2 3 0 4z'
		],
		calendar: [
			'M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z',
			'M4 10h16',
			'M8 3v4',
			'M16 3v4'
		],
		link: [
			'M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1',
			'M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1'
		]
	};

	function printCV() {
		if (typeof window !== 'undefined') window.print();
	}
</script>

{#snippet icon(paths: string[])}
	<svg class="cv-ic" viewBox="0 0 24 24" aria-hidden="true">
		{#each paths as d (d)}<path {d} />{/each}
	</svg>
{/snippet}

<svelte:head>
	<style>
		@page {
			size: A4;
			margin: 0 !important;
		}
	</style>
</svelte:head>

<div class="page-anim resume-page">
	<PageHeader meta={labels.subtitle} title="{labels.title}." variant="resume">
		{#snippet actions()}
			<Button variant="primary" onclick={printCV} arrow>{labels.download}</Button>
			<Button variant="ghost" href="/resume/ats/">{labels.ats.link}</Button>
			<Button variant="ghost" href="/contact/">{$t('hero.cta.contact')}</Button>
		{/snippet}
	</PageHeader>

	<article class="cv-sheet" style="--cv-accent: var(--accent);" data-print-headings="own">
		<header class="cv-header">
			<div class="cv-id">
				<p class="cv-name">{resume.name}</p>
				<p class="cv-role">{resume.role}</p>
				<ul class="cv-contact">
					<li>
						{@render icon(icons.mail)}
						<a href={$contact ? `mailto:${$contact.email}` : $lhref('/contact/')}>
							{$contact?.email ?? $t('common.email')}
						</a>
					</li>
					<li class:cv-pending={!$contact}>
						{@render icon(icons.phone)}{$contact?.phone ?? '+00 000 000 0000'}
					</li>
					<li>{@render icon(icons.pin)}{resume.contact.location}</li>
					<li>
						{@render icon(icons.globe)}
						<a href="https://{resume.contact.website}" target="_blank" rel="noopener">
							{resume.contact.website}
						</a>
					</li>
					<li>
						{@render icon(icons.code)}
						<a href="https://{resume.contact.github}" target="_blank" rel="noopener">
							{resume.contact.github}
						</a>
					</li>
					<li class:cv-pending={!$contact}>
						{@render icon(icons.born)}<span class="sr-only">{labels.born}:</span>
						{$contact?.born ?? '00 000000 0000'}
					</li>
				</ul>
				<p class="cv-motto">
					<span class="sr-only">
						{labels.one_line}:
					</span>{#each mottoSegments as segment (segment.text)}{#if segment.mark === 'accent'}<span
								class="cv-motto-accent"
							>
								{segment.text}
							</span>{:else if segment.mark === 'sweep'}<span class="cv-motto-mark">
								{segment.text}
							</span>{:else}{segment.text}{/if}{/each}
				</p>
			</div>
			<img
				class="cv-photo"
				src={staticUrl(resume.photo)}
				width={resume.photoWidth}
				height={resume.photoHeight}
				alt={resume.name}
			/>
		</header>

		<div class="cv-profile">
			{#each resume.quote.trim().split(/\n\s*\n/) as paragraph (paragraph)}
				<p>{paragraph}</p>
			{/each}
		</div>

		<div class="cv-body">
			<div class="cv-main">
				<section class="cv-section">
					<h2 class="cv-h">{labels.experience}</h2>
					{#each featured as e (e.company + e.date)}
						<article class="cv-event">
							<h3 class="cv-event-title">{e.role}</h3>
							<p class="cv-event-meta">
								<span class="cv-event-org">{e.company}</span>
								<span>
									{@render icon(icons.calendar)}<span class="sr-only">{labels.date}:</span>
									{e.date}
								</span>
								<span>
									{@render icon(icons.pin)}<span class="sr-only">{labels.location}:</span>
									{e.location}
								</span>
							</p>
							{#if e.headline}
								<p class="cv-event-lede">{e.headline}</p>
							{/if}
							<ul class="cv-list">
								{#each e.points as p (p)}
									<li>{p}</li>
								{/each}
							</ul>
						</article>
					{/each}
					{#if earlier.length}
						<h3 class="cv-sub">{labels.earlier}</h3>
						<ul class="cv-brief">
							{#each earlier as e (e.company + e.date)}
								<li>
									<p class="cv-brief-head">
										<span>
											<strong>{e.role}</strong> <span class="cv-brief-org">{e.company}</span>
										</span>
										<span class="cv-brief-date">{e.date}</span>
									</p>
								</li>
							{/each}
						</ul>
					{/if}
				</section>

				<section class="cv-section">
					<h2 class="cv-h">{labels.projects}</h2>
					{#each resume.projects as p (p.name)}
						<article class="cv-event">
							<div class="cv-event-head">
								<h3 class="cv-event-title">{p.name}</h3>
								{#if p.link}
									<a class="cv-event-link" href="https://{p.link}" target="_blank" rel="noopener">
										{@render icon(icons.link)}{p.link}
									</a>
								{/if}
							</div>
							<p class="cv-event-meta">
								<span class="cv-event-org">{p.kind}</span>
								<span>
									{@render icon(icons.calendar)}<span class="sr-only">{labels.date}:</span>
									{p.date}
								</span>
							</p>
							{#if p.headline}
								<p class="cv-event-lede">{p.headline}</p>
							{/if}
							<ul class="cv-list">
								{#each p.points as pt (pt)}
									<li>{pt}</li>
								{/each}
							</ul>
						</article>
					{/each}
				</section>

				{#if resume.writing}
					<section class="cv-section">
						<h2 class="cv-h">{labels.writing}</h2>
						<p class="cv-writing">
							{writingParts[0]}<strong>{data.postsTotal}</strong>{writingParts[1]}
							<a
								class="cv-event-link"
								href="https://{resume.writing.link}"
								target="_blank"
								rel="noopener"
							>
								{@render icon(icons.link)}{resume.writing.link}
							</a>
						</p>
					</section>
				{/if}
			</div>

			<aside class="cv-side">
				<section class="cv-section">
					<h2 class="cv-h">{labels.skills}</h2>
					{#each skills as g (g.title)}
						<div class="cv-skill">
							<h3 class="cv-skill-title">{g.title}</h3>
							<ul class="cv-tags">
								{#each g.items as item (item)}
									<li class="cv-tag">{item}</li>
								{/each}
							</ul>
						</div>
					{/each}
				</section>

				<section class="cv-section">
					<h2 class="cv-h">{labels.education}</h2>
					{#each resume.education as ed (ed.degree)}
						<div class="cv-edu">
							<h3 class="cv-edu-degree">{ed.degree}</h3>
							<p class="cv-edu-school">{ed.school}</p>
							<p class="cv-edu-date">{ed.date}</p>
						</div>
					{/each}
				</section>

				<section class="cv-section">
					<h2 class="cv-h">{labels.languages}</h2>
					<ul class="cv-langs">
						{#each resume.languages as l (l.name)}
							<li><span>{l.name}</span> <strong>{l.level}</strong></li>
						{/each}
					</ul>
				</section>

				{#if resume.hobbies.length}
					<section class="cv-section">
						<h2 class="cv-h">{labels.off_screen}</h2>
						<p class="cv-hobbies">{resume.hobbies.join(' · ')}</p>
					</section>
				{/if}
			</aside>
		</div>

		<footer class="cv-foot">
			{#if resume.consent}
				<p><span class="sr-only">{labels.consent}:</span> {resume.consent}</p>
			{/if}
			<div class="cv-mascotte" aria-hidden="true"><LogoMark /></div>
		</footer>
	</article>
</div>

<style>
	.cv-sheet {
		--cv-ink: #1d2228;
		--cv-ink-soft: #4a5159;
		--cv-muted: #6b737b;
		--cv-line: #d9dde1;
		--cv-paper-accent: var(--cv-accent);
		--cv-band-accent: var(--cv-accent);
		--cv-band: #14171c;
		--cv-band-ink: #fff;
		--cv-band-soft: #d5d9de;
		--cv-pad-x: 12mm;
		--cv-pad-top: 8mm;
		--cv-scale: 1;
		--cv-font-sans: 'Inter Tight Static', var(--font-sans);
		--cv-font-mono: 'JetBrains Mono Static', var(--font-mono);

		display: flex;
		flex-direction: column;
		box-sizing: border-box;
		width: 100%;
		max-width: 210mm;
		min-height: 297mm;
		margin: var(--sp-6) auto var(--sp-7);
		padding: var(--cv-pad-top) var(--cv-pad-x) 6.5mm;
		background: linear-gradient(var(--cv-band) var(--cv-pad-top), #fff var(--cv-pad-top));
		color: var(--cv-ink);
		font-family: var(--cv-font-sans);
		font-variant-ligatures: no-contextual;
		font-size: calc(8.3pt * var(--cv-scale));
		line-height: 1.32;
		border-radius: 4px;
		box-shadow: 0 30px 80px -40px rgba(0, 0, 0, 0.45);
	}
	@supports (color: oklch(from red l c h)) {
		.cv-sheet {
			--cv-paper-accent: oklch(from var(--cv-accent) 55% c h);
			--cv-band-accent: oklch(from var(--cv-accent) 67% c h);
		}
	}
	.cv-sheet :is(h2, h3, p, ul) {
		margin: 0;
	}
	.cv-sheet ul {
		list-style: none;
		padding: 0;
	}
	.cv-sheet a {
		color: inherit;
		text-decoration: none;
	}
	.cv-sheet a:hover {
		color: var(--cv-paper-accent);
	}
	.cv-sheet .cv-header a:hover {
		color: var(--cv-band-accent);
	}
	.cv-sheet .cv-ic {
		flex: none;
		width: 1.15em;
		height: 1.15em;
		fill: none;
		stroke: var(--cv-paper-accent);
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.cv-sheet .cv-header .cv-ic {
		stroke: var(--cv-band-accent);
	}
	.cv-sheet .cv-header {
		display: grid;
		grid-template-columns: 1fr auto;
		gap: 8mm;
		align-items: center;
		margin: calc(-1 * var(--cv-pad-top)) calc(-1 * var(--cv-pad-x)) 0;
		padding: var(--cv-pad-top) var(--cv-pad-x) 5mm;
		border-radius: 4px 4px 0 0;
		background: var(--cv-band);
		color: var(--cv-band-soft);
	}
	.cv-sheet .cv-name {
		font-family: var(--cv-font-sans);
		font-size: calc(23pt * var(--cv-scale));
		font-weight: 800;
		line-height: 1;
		letter-spacing: 0.05em;
		text-transform: uppercase;
		color: var(--cv-band-accent);
	}
	.cv-sheet .cv-role {
		margin-top: 1.5mm;
		font-size: calc(11pt * var(--cv-scale));
		font-weight: 600;
		color: var(--cv-band-ink);
	}
	.cv-pending {
		visibility: hidden;
	}
	.cv-sheet .cv-contact {
		display: flex;
		flex-wrap: wrap;
		gap: 1.2mm 5mm;
		margin-top: 2.5mm;
		font-size: calc(7.8pt * var(--cv-scale));
		color: var(--cv-band-soft);
	}
	.cv-sheet .cv-contact li {
		display: inline-flex;
		align-items: center;
		gap: 1.4mm;
	}
	.cv-sheet .cv-photo {
		width: 26mm;
		height: 26mm;
		border: 0.8mm solid var(--cv-band-accent);
		border-radius: 50%;
		object-fit: cover;
	}
	.cv-sheet .cv-profile {
		margin-top: 4mm;
		font-size: calc(9.6pt * var(--cv-scale));
		font-style: italic;
		line-height: 1.36;
		text-wrap: balance;
	}
	.cv-sheet .cv-profile p + p {
		margin-top: 1.5mm;
	}
	.cv-sheet .cv-body {
		display: grid;
		grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
		gap: 8mm;
		margin: 4mm 0 2mm;
	}
	.cv-sheet .cv-section + .cv-section {
		margin-top: 4mm;
	}
	.cv-sheet .cv-h {
		margin-bottom: 2mm;
		padding-bottom: 1mm;
		border-bottom: 1.5pt solid var(--cv-paper-accent);
		font-family: var(--cv-font-mono);
		font-size: calc(9.5pt * var(--cv-scale));
		font-weight: 700;
		line-height: 1.2;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--cv-paper-accent);
	}
	.cv-sheet .cv-event + .cv-event {
		margin-top: 2mm;
		padding-top: 2mm;
		border-top: 1px dashed var(--cv-line);
	}
	.cv-sheet .cv-event-title {
		font-family: var(--cv-font-mono);
		font-size: calc(9.4pt * var(--cv-scale));
		font-weight: 600;
		line-height: 1.25;
		letter-spacing: 0;
		color: var(--cv-ink);
	}
	.cv-sheet .cv-event-head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 3mm;
	}
	.cv-sheet .cv-event-link {
		display: inline-flex;
		align-items: center;
		gap: 1.2mm;
		font-size: calc(7.4pt * var(--cv-scale));
		color: var(--cv-muted);
	}
	.cv-sheet .cv-event-org {
		font-size: calc(8.1pt * var(--cv-scale));
		font-weight: 600;
		color: var(--cv-paper-accent);
	}
	.cv-sheet .cv-event-meta {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.4mm 3.5mm;
		margin-top: 0.4mm;
		font-size: calc(7.6pt * var(--cv-scale));
		color: var(--cv-muted);
	}
	.cv-sheet .cv-event-meta > span {
		display: inline-flex;
		align-items: center;
		gap: 1.2mm;
	}
	.cv-sheet .cv-event-lede {
		margin-top: 1mm;
		font-style: italic;
		font-weight: 600;
		color: var(--cv-paper-accent);
	}
	.cv-sheet .cv-list {
		margin-top: 1mm;
	}
	.cv-sheet .cv-list li {
		position: relative;
		padding-left: 3.5mm;
	}
	.cv-sheet .cv-list li + li {
		margin-top: 0.4mm;
	}
	.cv-sheet .cv-list li::before {
		content: '';
		position: absolute;
		top: 0.6em;
		left: 0.6mm;
		width: 1.3mm;
		height: 1.3mm;
		border-radius: 50%;
		background: var(--cv-paper-accent);
	}
	.cv-sheet .cv-sub {
		margin: 2mm 0 1.2mm;
		padding-top: 2mm;
		border-top: 1px dashed var(--cv-line);
		font-family: var(--cv-font-mono);
		font-size: calc(8.4pt * var(--cv-scale));
		font-weight: 600;
		line-height: 1.2;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--cv-ink-soft);
	}
	.cv-sheet .cv-brief li + li {
		margin-top: 1.2mm;
	}
	.cv-sheet .cv-brief-head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 3mm;
	}
	.cv-sheet .cv-brief-org {
		font-weight: 600;
		color: var(--cv-paper-accent);
	}
	.cv-sheet .cv-brief-date {
		flex: none;
		font-size: calc(7.6pt * var(--cv-scale));
		color: var(--cv-muted);
	}
	.cv-sheet .cv-skill + .cv-skill {
		margin-top: 1.6mm;
	}
	.cv-sheet .cv-skill-title {
		margin-bottom: 0.8mm;
		font-family: var(--cv-font-sans);
		font-size: calc(7pt * var(--cv-scale));
		font-weight: 700;
		line-height: 1.3;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--cv-ink-soft);
	}
	.cv-sheet .cv-tags {
		display: flex;
		flex-wrap: wrap;
		gap: 0.7mm;
	}
	.cv-sheet .cv-tag {
		padding: 0.1mm 1.3mm;
		border: 0.6pt solid transparent;
		border-radius: 1.2mm;
		background: color-mix(in oklab, var(--cv-paper-accent) 14%, #fff);
		color: color-mix(in oklab, var(--cv-paper-accent) 72%, var(--cv-ink));
		font-size: calc(7.2pt * var(--cv-scale));
		line-height: 1.3;
	}
	.cv-sheet .cv-edu + .cv-edu {
		margin-top: 2mm;
	}
	.cv-sheet .cv-edu-degree {
		text-wrap: balance;
		font-family: var(--cv-font-sans);
		font-size: calc(8.8pt * var(--cv-scale));
		font-weight: 700;
		line-height: 1.3;
		letter-spacing: 0;
		color: var(--cv-ink);
	}
	.cv-sheet .cv-edu-school {
		font-size: calc(8pt * var(--cv-scale));
		font-weight: 600;
		color: var(--cv-paper-accent);
	}
	.cv-sheet .cv-edu-date {
		font-size: calc(7.6pt * var(--cv-scale));
		color: var(--cv-muted);
	}
	.cv-sheet .cv-langs {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.4mm 5mm;
	}
	.cv-sheet .cv-langs li {
		display: flex;
		justify-content: space-between;
	}
	.cv-sheet .cv-langs strong {
		color: var(--cv-paper-accent);
	}
	.cv-sheet .cv-writing {
		font-size: calc(8pt * var(--cv-scale));
		color: var(--cv-ink-soft);
	}
	.cv-sheet .cv-writing strong {
		color: var(--cv-paper-accent);
	}
	.cv-sheet .cv-motto {
		margin-top: 2.8mm;
		font-size: calc(13.5pt * var(--cv-scale));
		font-style: italic;
		font-weight: 600;
		line-height: 1.1;
		letter-spacing: -0.02em;
		color: var(--cv-band-ink);
	}
	.cv-sheet .cv-motto-accent {
		font-weight: 700;
		color: var(--cv-band-accent);
	}
	.cv-sheet .cv-motto-mark {
		position: relative;
		z-index: 0;
		white-space: nowrap;
	}
	.cv-sheet .cv-motto-mark::after {
		content: '';
		position: absolute;
		z-index: -1;
		right: 0;
		bottom: 0.19em;
		left: 0;
		height: 0.12em;
		background: var(--cv-band-accent);
	}
	.cv-sheet .cv-hobbies {
		color: var(--cv-ink-soft);
	}
	.cv-sheet .cv-foot {
		display: flex;
		align-items: flex-end;
		gap: 6mm;
		margin-top: auto;
		font-size: calc(6.4pt * var(--cv-scale));
		line-height: 1.35;
		color: var(--cv-muted);
	}
	.cv-sheet .cv-foot p {
		flex: 1;
	}
	.cv-sheet .cv-mascotte {
		flex: none;
		width: 9mm;
		height: 9mm;
		margin-left: auto;
		color: var(--cv-paper-accent);
	}
	@media screen and (max-width: 860px) {
		.cv-sheet {
			--cv-scale: 1.25;
			--cv-pad-x: 5vw;
			--cv-pad-top: 6vw;
			min-height: 0;
			padding: var(--cv-pad-top) var(--cv-pad-x) 6vw;
		}
	}
	@media screen and (max-width: 700px) {
		.cv-sheet .cv-body {
			grid-template-columns: minmax(0, 1fr);
			gap: 4.5mm;
		}
	}
	@media screen and (max-width: 540px) {
		.cv-sheet .cv-header {
			grid-template-columns: 1fr;
		}
		.cv-sheet .cv-photo {
			order: -1;
			width: 22mm;
			height: 22mm;
		}
		.cv-sheet .cv-brief-head {
			flex-direction: column;
			gap: 0;
		}
	}
	@media print {
		:global(.app):has(.cv-sheet) {
			min-height: 0;
		}
		.cv-sheet {
			max-width: none;
			min-height: 296mm;
			margin: 0;
			border-radius: 0;
			box-shadow: none;
			print-color-adjust: exact;
			-webkit-print-color-adjust: exact;
		}
		.cv-sheet .cv-header {
			border-radius: 0;
		}
	}
</style>
