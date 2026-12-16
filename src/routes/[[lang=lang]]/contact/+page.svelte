<script lang="ts">
	import { PUBLIC_WEB3FORMS_ACCESS_KEY } from '$app/env/public';
	import { contactEmail } from '#lib/contact.ts';
	import { contact } from '#lib/stores/contact.ts';
	import { t } from '#lib/i18n.ts';
	import Eyebrow from '#lib/components/Eyebrow.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import Button from '#lib/components/Button.svelte';

	// Public, by design (Web3Forms access keys are client-side). Set
	// PUBLIC_WEB3FORMS_ACCESS_KEY in the environment / CI to enable delivery;
	// without it the form falls back to the visitor's mail client.
	const ACCESS_KEY = PUBLIC_WEB3FORMS_ACCESS_KEY ?? '';

	let sent = $state(false);
	let sending = $state(false);
	let failed = $state(false);

	async function onSubmit(e: SubmitEvent) {
		e.preventDefault();
		const form = e.currentTarget as HTMLFormElement;
		const data = new FormData(form);

		// No key configured, so open the visitor's email client as a fallback.
		if (!ACCESS_KEY) {
			const subject = encodeURIComponent(`nexenne · ${data.get('name') ?? ''}`);
			const body = encodeURIComponent(String(data.get('notes') ?? ''));
			window.location.href = `mailto:${contactEmail()}?subject=${subject}&body=${body}`;
			return;
		}

		sending = true;
		failed = false;
		try {
			data.append('access_key', ACCESS_KEY);
			data.append('subject', `nexenne contact · ${data.get('name') ?? ''}`);
			const res = await fetch('https://api.web3forms.com/submit', { method: 'POST', body: data });
			const json = await res.json();
			if (json.success) {
				sent = true;
				form.reset();
			} else {
				failed = true;
			}
		} catch {
			failed = true;
		} finally {
			sending = false;
		}
	}
</script>

<div class="page-anim">
	<PageHeader meta={$t('contact.meta')} title={$t('contact.title')} variant="contact" />

	<section class="section">
		<div class="contact-grid">
			<div>
				{#if sent}
					<div class="sent-box">
						<Eyebrow>{$t('contact.sent.eyebrow')}</Eyebrow>
						<h2 class="sent-title">{$t('contact.sent.title')}</h2>
						<p class="sent-body">
							{$t('contact.sent.body')}
							<span class="mono"> · {contactEmail()}</span>
						</p>
					</div>
				{:else}
					<form class="form" onsubmit={onSubmit}>
						<!-- Honeypot: bots fill it, humans never see it. -->
						<input
							class="botcheck"
							type="checkbox"
							name="botcheck"
							tabindex="-1"
							autocomplete="off"
							aria-hidden="true"
						/>
						<div class="row-2">
							<div class="field">
								<label for="name">{$t('contact.form.name')}</label>
								<input
									id="name"
									name="name"
									type="text"
									placeholder={$t('contact.form.name.p')}
									required
								/>
							</div>
							<div class="field">
								<label for="company">{$t('contact.form.company')}</label>
								<input
									id="company"
									name="company"
									type="text"
									placeholder={$t('contact.form.company.p')}
								/>
							</div>
						</div>
						<div class="field">
							<label for="email">{$t('contact.form.email')}</label>
							<input
								id="email"
								name="email"
								type="email"
								placeholder={$t('contact.form.email.p')}
								required
							/>
						</div>
						<div class="field">
							<label for="shape">{$t('contact.form.shape')}</label>
							<select id="shape" name="shape">
								<option value="01">{$t('contact.form.shape.01')}</option>
								<option value="02">{$t('contact.form.shape.02')}</option>
								<option value="03">{$t('contact.form.shape.03')}</option>
								<option value="04">{$t('contact.form.shape.04')}</option>
								<option value="05">{$t('contact.form.shape.05')}</option>
								<option value="??">{$t('contact.form.shape.other')}</option>
							</select>
						</div>
						<div class="field">
							<label for="notes">{$t('contact.form.notes')}</label>
							<textarea id="notes" name="notes" placeholder={$t('contact.form.notes.p')}></textarea>
						</div>
						{#if failed}
							<p class="mono form-error">
								{$t('contact.error')} <span class="mono">{contactEmail()}</span>
							</p>
						{/if}
						<div class="row form-submit-row">
							<span class="mono muted nda-note">{$t('contact.form.nda')}</span>
							<Button variant="primary" type="submit" disabled={sending} arrow phone="wide">
								{sending ? $t('contact.form.sending') : $t('contact.form.send')}
							</Button>
						</div>
					</form>
				{/if}
			</div>

			<aside class="col contact-aside">
				<div class="uses-box">
					<h2>{$t('contact.lines')}</h2>
					<ul class="plain-list">
						<li>
							<span class="k">{$t('contact.lines.email')}</span> ·
							{$contact?.email ?? $t('common.contactForm')}
						</li>
						<li><span class="k">{$t('contact.lines.github')}</span> · github.com/signorenne</li>
					</ul>
				</div>
				<div class="uses-box">
					<h2>{$t('contact.starting_point')}</h2>
					<p class="small-note">{$t('contact.starting_point.body')}</p>
				</div>
				<div class="uses-box">
					<h2>{$t('contact.starting_well')}</h2>
					<p class="small-note">{$t('contact.starting_well.body')}</p>
				</div>
			</aside>
		</div>
	</section>
</div>

<style>
	.form {
		display: grid;
		gap: 14px;
	}
	.form .field {
		display: grid;
		gap: 6px;
	}
	.form label {
		font-family: var(--font-mono);
		font-size: 11px;
		color: var(--muted);
		letter-spacing: 0.12em;
		text-transform: uppercase;
	}
	.form input,
	.form textarea,
	.form select {
		font: inherit;
		font-family: var(--font-mono);
		font-size: 14px;
		background: var(--bg-elev);
		border: 1px solid var(--line);
		border-radius: 10px;
		padding: 12px 14px;
		color: var(--ink);
		transition: border-color var(--t-fast) var(--ease);
		width: 100%;
		min-width: 0;
		max-width: 100%;
	}
	.form input:focus,
	.form textarea:focus,
	.form select:focus {
		border-color: var(--accent);
	}
	.form textarea {
		min-height: 140px;
		resize: vertical;
	}
	.form .row-2 {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 14px;
	}
	@media (max-width: 640px) {
		.form .row-2 {
			grid-template-columns: 1fr;
		}
	}
	@media (max-width: 720px) {
		/* Contact form submit: stack the NDA note above a centered button instead of
		   spreading them edge-to-edge (the inline style sets space-between). */
		.form-submit-row {
			flex-direction: column;
			align-items: center;
			justify-content: center !important;
			gap: 12px;
			text-align: center;
		}
	}
	.contact-grid {
		display: grid;
		grid-template-columns: 1.1fr 0.9fr;
		gap: var(--sp-7);
	}
	/* The form sits right under the title, so it does not need the full section top
	   padding. Trim it on every view (mobile gets a bit less, see the 720 block). */
	:global(main[data-page='contact']) .section {
		padding-top: var(--sp-7);
	}
	@media (max-width: 900px) {
		.contact-grid {
			grid-template-columns: 1fr !important;
			gap: var(--sp-6) !important;
		}
	}
	@media (max-width: 720px) {
		:global(main[data-page='contact']) .section {
			padding-top: var(--sp-4);
		}
	}

	.sent-box {
		padding: 32px;
		border: 1px solid var(--accent);
		border-radius: var(--r-md);
		background: color-mix(in oklab, var(--accent), transparent 92%);
	}
	.sent-title {
		margin-top: 10px;
		font-size: var(--fs-xl);
	}
	.sent-body {
		margin-top: 8px;
		color: var(--ink-2);
	}
	.botcheck {
		display: none;
	}
	.form-error {
		font-size: 12px;
		color: #e5484d;
	}
	.form-submit-row {
		justify-content: space-between;
	}
	.nda-note {
		font-size: 11px;
	}
	.contact-aside {
		gap: 16px;
	}
</style>
