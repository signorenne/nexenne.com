import { describe, expect, it } from 'vitest';
import { cardMottoSegments, mottoText } from '#lib/brand/cards.ts';
import { DICT } from '#lib/i18n/dict.ts';
import { getResumes, WritingSchema, type Resume } from './resume.server';
import { detailForms } from '../../test/owner-details.ts';

const SHEET_MAIN_TEXT_LIMIT = 1950;
const SHEET_TAG_LIMIT = 42;
const SHEET_TAG_TEXT_LIMIT = 700;
const SHEET_SKILL_GROUPS = 6;
const SHEET_BULLET_LIMIT = 160;

function sheetMainText(resume: Resume): string {
	const full = resume.experience.filter((e) => !e.brief);
	return [
		resume.quote,
		...full.flatMap((e) => [e.headline, ...e.points]),
		...resume.projects.flatMap((p) => [p.headline, ...p.points]),
		resume.writing?.body ?? ''
	]
		.join(' ')
		.replace(/\s+/g, ' ')
		.trim();
}

describe('getResumes', () => {
	// The photo is 1000 px square, as ImageMagick's identify prints it.
	it.each(['en', 'it'] as const)('gives the %s resume the pixel size of its photo', (lang) => {
		const resume = getResumes()[lang];
		expect(resume.photo).toBe('/profile.webp');
		expect([resume.photoWidth, resume.photoHeight]).toEqual([1000, 1000]);
	});

	it('carries no email, phone or date of birth in either language', () => {
		const resumes = getResumes();
		const text = JSON.stringify(resumes);
		expect(detailForms().filter((form) => text.includes(form))).toEqual([]);
		expect(Object.keys(resumes.en.contact).sort()).toEqual(['github', 'location', 'website']);
		expect(Object.keys(resumes.it.contact).sort()).toEqual(['github', 'location', 'website']);
	});

	it('loads the updated English resume and its selected projects', () => {
		const { en } = getResumes();
		const normalizedQuote = en.quote.replace(/\s+/g, ' ');

		expect(en.labels.title).toBe('Resume');
		expect(en.labels.date).toBe('Period');
		expect(en.contact.location).toBe('Bergamo, Italy');
		expect(normalizedQuote).toMatch(/^I am a Software Architect\./);
		// The profile must not narrow to embedded work: the web, native, and library
		// side is real experience, and a summary that hides it costs applications.
		expect(normalizedQuote).toContain('native and web applications');
		expect(normalizedQuote).toContain('APIs, protocols, and system flows');
		expect(normalizedQuote).toContain('C/C++, Qt/QML, real-time systems, Embedded Linux');
		expect(en.experience).toHaveLength(6);
		expect(en.experience.filter((e) => !e.brief).map((e) => e.company)).toEqual([
			'Work Louder',
			'Re:Lab'
		]);
		expect(en.projects).toHaveLength(2);
		expect(en.labels.skills).toBe('Skills');
		expect(en.skills.map((skill) => skill.title)).toEqual([
			'Languages',
			'Firmware and embedded',
			'Protocols and interfaces',
			'HMI and applications',
			'Architecture and design',
			'Tooling and quality',
			'Professional approach'
		]);
		const keywords = en.skills.flatMap((skill) => [...skill.items, ...skill.more]).join(' | ');
		for (const keyword of [
			'C++23',
			'Abstraction and API design',
			'OpenGL',
			'USB HID',
			'TinyUSB',
			'CAN FD',
			'CRC',
			'WireGuard',
			'ASan',
			'UBSan',
			'On-device validation',
			'Problem solving'
		]) {
			expect(keywords, keyword).toContain(keyword);
		}
		expect(en.experience[0]).toMatchObject({
			company: 'Work Louder',
			current: true
		});
		expect(en.experience[0].headline).toContain('Nomad [E] 2');
		expect(en.experience[0].points[0]).toMatch(/battery.*connections/);
		expect(en.experience[0].points.find((p) => p.includes('Codex Micro'))).toMatch(
			/^For Codex Micro\b.*\bbuilt the link to Codex/
		);
		expect(en.projects.map((project) => project.name)).toEqual(['Nexenne Library', 'TrackOMatic']);
	});

	// The owner's skills review removed these as not being skills: docs/content-pipeline.org.
	it.each([
		[
			'en',
			[
				'DBC',
				'STL',
				'Boost',
				'fmt',
				'spdlog',
				'nlohmann/json',
				'Coroutines and Flow',
				'Dagger Hilt',
				'Google Maps',
				'PlatformIO',
				'iptables',
				'Package management',
				'Pragmatism',
				'Attention to detail',
				'Critical thinking',
				'Priority management'
			]
		],
		[
			'it',
			[
				'DBC',
				'STL',
				'Boost',
				'fmt',
				'spdlog',
				'nlohmann/json',
				'Coroutines e Flow',
				'Dagger Hilt',
				'Google Maps',
				'PlatformIO',
				'iptables',
				'Gestione dei pacchetti',
				'Pragmatismo',
				'Cura dei dettagli',
				'Pensiero critico',
				'Gestione delle priorità'
			]
		]
	] as const)('keeps non-skills off the %s resume', (lang, drops) => {
		const skills = getResumes()
			[lang].skills.flatMap((g) => [...g.items, ...g.more])
			.join(' | ');
		for (const drop of drops) {
			expect(skills, drop).not.toContain(drop);
		}
	});

	// The owner asked for accomplishments, not product-status labels or hedged ownership.
	it.each([
		['en', [/sold[- ]?out/, /co[- ]?develop/, /pre[- ]?order/, /on sale/]],
		[
			'it',
			[
				/sold[- ]?out/,
				/esaurit/,
				/co[- ]?svilupp/,
				/co[- ]?develop/,
				/pre[- ]?ordin/,
				/pre[- ]?order/,
				/prevendita/,
				/in vendita/,
				/in commercio/
			]
		]
	] as const)('keeps status labels out of the %s experience', (lang, banned) => {
		const resume = getResumes()[lang];
		const text = [
			resume.quote,
			...resume.experience.flatMap((e) => [e.headline, ...e.points]),
			...resume.projects.flatMap((p) => [p.headline, ...p.points]),
			...resume.awards.flatMap((a) => [a.title, a.body])
		]
			.join(' ')
			.toLowerCase();
		for (const word of banned) {
			expect(text, String(word)).not.toMatch(word);
		}
	});

	it('leads the Italian Work Louder entry with Nomad [E] 2', () => {
		const work = getResumes().it.experience[0];

		expect(work.headline).toContain('Nomad [E] 2');
		expect(work.points[0]).toMatch(/autonomia.*connession/);
		expect(work.points.find((p) => p.includes('Codex Micro'))).toMatch(
			/^Per Codex Micro\b.*ho realizzato il link con Codex/
		);
	});

	// The owner keeps client work to what the companies publish: docs/content-pipeline.org.
	it.each([
		['en', [/\bRPC\b/i, /protocol/i, /LED layer/i, /layer LED/i, /shared firmware modules/i]],
		['it', [/\bRPC\b/i, /protocoll/i, /livelli LED/i, /layer LED/i, /moduli firmware condivisi/i]]
	] as const)('keeps unpublished internals out of the %s experience entries', (lang, internals) => {
		const text = getResumes()
			[lang].experience.flatMap((e) => [e.headline, ...e.points, ...e.tags])
			.join(' ');
		for (const internal of internals) {
			expect(text, String(internal)).not.toMatch(internal);
		}
	});

	// The sheet typesets the motto with the card's helper from the home page pieces
	// and the ATS variant prints the resume's own line: the two must stay one sentence.
	it.each(['en', 'it'] as const)('keeps the %s resume motto equal to the site motto', (lang) => {
		const d = DICT[lang];
		const site = mottoText(
			cardMottoSegments({
				l1: d['hero.motto.l1'],
				l2Before: d['hero.motto.l2.before'],
				l2Accent: d['hero.motto.l2.accent'],
				l2After: d['hero.motto.l2.after'],
				l3: d['hero.motto.l3'],
				l4Before: d['hero.motto.l4.before'],
				l4Sweep: d['hero.motto.l4.sweep'],
				l4After: d['hero.motto.l4.after']
			})
		);
		expect(getResumes()[lang].motto).toBe(site);
	});

	it('keeps both resume languages structurally complete', () => {
		const resumes = getResumes();

		expect(resumes.it.experience).toHaveLength(resumes.en.experience.length);
		expect(resumes.it.projects).toHaveLength(resumes.en.projects.length);
		expect(resumes.it.skills).toHaveLength(resumes.en.skills.length);
		expect(resumes.it.experience.map((e) => e.brief)).toEqual(
			resumes.en.experience.map((e) => e.brief)
		);
		expect(resumes.it.skills.map((g) => [g.items.length, g.more.length])).toEqual(
			resumes.en.skills.map((g) => [g.items.length, g.more.length])
		);
	});

	// The sheet fills {count} with the number of published posts, so the line never
	// goes stale when a post is added: docs/content-pipeline.org.
	it.each(['en', 'it'] as const)('gives the %s resume a technical writing line', (lang) => {
		const resume = getResumes()[lang];

		expect(resume.labels.writing).toBeTruthy();
		expect(resume.labels.ats.writing).toBeTruthy();
		expect(resume.writing?.body.split('{count}')).toHaveLength(2);
		expect(resume.writing?.link).toBe(lang === 'it' ? 'nexenne.com/it/blog' : 'nexenne.com/blog');
	});

	it('rejects a writing line without exactly one {count}', () => {
		const link = 'nexenne.com/blog';
		expect(WritingSchema.safeParse({ body: '{count} articles', link }).success).toBe(true);
		expect(WritingSchema.safeParse({ body: 'Articles', link }).success).toBe(false);
		expect(WritingSchema.safeParse({ body: '{count} of {count}', link }).success).toBe(false);
	});

	// Limits come from content seen printing on one A4 page: docs/content-pipeline.org.
	it.each(['en', 'it'] as const)('keeps the %s sheet within its one-page budget', (lang) => {
		const resume = getResumes()[lang];

		for (const e of resume.experience.filter((entry) => !entry.brief)) {
			expect(e.points.length, `${e.company} bullets`).toBeLessThanOrEqual(4);
		}
		for (const p of resume.projects) {
			expect(p.points.length, `${p.name} bullets`).toBeLessThanOrEqual(1);
		}
		const bullets = [
			...resume.experience.filter((e) => !e.brief).flatMap((e) => e.points),
			...resume.projects.flatMap((p) => p.points)
		];
		for (const bullet of bullets) {
			expect(bullet.length, bullet).toBeLessThanOrEqual(SHEET_BULLET_LIMIT);
		}
		const sheetSkills = resume.skills.filter((g) => g.items.length);
		expect(sheetSkills.length).toBeLessThanOrEqual(SHEET_SKILL_GROUPS);
		expect(sheetSkills.flatMap((g) => g.items).length).toBeLessThanOrEqual(SHEET_TAG_LIMIT);
		expect(sheetSkills.flatMap((g) => g.items).join('').length).toBeLessThanOrEqual(
			SHEET_TAG_TEXT_LIMIT
		);
		expect(sheetMainText(resume).length).toBeLessThanOrEqual(SHEET_MAIN_TEXT_LIMIT);
	});

	// Applicant tracking systems map a resume section by the wording of its
	// heading, so /resume/ats/ must keep the conventional titles even though the
	// styled page is free to use a more personal voice.
	it('keeps the ATS headings on their conventional wording', () => {
		const { en, it: itResume } = getResumes();

		expect(en.labels.ats.summary).toBe('Professional Summary');
		expect(en.labels.ats.experience).toBe('Work Experience');
		expect(en.labels.ats.skills).toBe('Skills');
		expect(en.labels.ats.education).toBe('Education');
		expect(itResume.labels.ats.summary).toBe('Profilo professionale');
		expect(itResume.labels.ats.experience).toBe('Esperienza professionale');
		expect(itResume.labels.ats.skills).toBe('Competenze');
		expect(itResume.labels.ats.education).toBe('Formazione');
	});

	it('gives every ATS label a value in both languages', () => {
		const { en, it: itResume } = getResumes();

		expect(Object.keys(itResume.labels.ats).sort()).toEqual(Object.keys(en.labels.ats).sort());
		for (const labels of [en.labels.ats, itResume.labels.ats]) {
			for (const [key, value] of Object.entries(labels)) {
				expect(value, `empty ATS label: ${key}`).not.toBe('');
			}
		}
	});
});
