import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { imageSize } from '#lib/content/image-size.server.ts';
import {
	getAllWork,
	getAllWorkMeta,
	getWork,
	getSpotlightWorkMeta,
	pickWork
} from '#lib/content/work.server.ts';

// These tests run against the real /content/work files via import.meta.glob.

describe('work content loader', () => {
	const projects = getAllWork();

	it('loads bilingual project bundles with cover metadata', () => {
		const codex = getWork('codex-micro');

		expect(codex?.byLang.it).toBeTruthy();
		expect(codex?.byLang.en).toBeTruthy();
		expect(codex?.source.cover).toBe('/work/codex-micro/product.webp');
	});

	it('keeps every case summary within 160 characters in both languages', () => {
		const long = getAllWorkMeta()
			.flatMap((meta) => [meta.byLang.en, meta.byLang.it])
			.filter((work) => (work?.summary.length ?? 0) > 160)
			.map((work) => `${work?.lang} ${work?.slug}: ${work?.summary.length}`);
		expect(long).toEqual([]);
	});

	it('gives every translation a non-empty body', () => {
		for (const project of projects) {
			for (const [lang, work] of Object.entries(project.byLang)) {
				expect(work.html.trim(), `${project.slug} (${lang}) has an empty body`).not.toBe('');
			}
		}
	});

	it('requires every translation to share one existing static cover', () => {
		for (const project of projects) {
			const cover = project.source.cover;

			expect(cover, `${project.slug} has no cover`).toMatch(/^\//);
			expect(
				existsSync(resolve(process.cwd(), 'static', cover.slice(1))),
				`${project.slug} cover does not resolve: ${cover}`
			).toBe(true);

			for (const translation of Object.values(project.byLang)) {
				expect(translation?.cover, `${project.slug} translations use different covers`).toBe(cover);
			}
		}
	});

	it('keeps cover metadata in list projections while stripping full content', () => {
		const meta = getAllWorkMeta().find((project) => project.slug === 'codex-micro');

		expect(meta?.source.cover).toBe('/work/codex-micro/product.webp');
		expect('html' in (meta?.source ?? {})).toBe(false);
		expect('toc' in (meta?.source ?? {})).toBe(false);
		expect('metrics' in (meta?.source ?? {})).toBe(false);
	});

	// Sizes as ImageMagick's identify prints them: a portrait screenshot and a
	// landscape photograph.
	it.each([
		['trackomatic', 1080, 2280],
		['sdf-tractor-cluster', 1200, 800]
	])('gives %s the pixel size of its cover in both languages', (slug, width, height) => {
		const bundle = getWork(slug);
		const meta = getAllWorkMeta().find((project) => project.slug === slug);
		for (const work of [bundle?.byLang.en, bundle?.byLang.it, meta?.byLang.en, meta?.byLang.it]) {
			expect([work?.coverWidth, work?.coverHeight]).toEqual([width, height]);
		}
	});

	it('returns the requested translation and falls back to the source', () => {
		const bilingual = projects.find((project) => project.byLang.en && project.byLang.it)!;
		const sourceOnly = {
			slug: bilingual.slug,
			source: bilingual.source,
			byLang: { [bilingual.source.lang]: bilingual.source }
		};
		const missingLang = bilingual.source.lang === 'en' ? 'it' : 'en';

		expect(pickWork(bilingual, 'en')).toBe(bilingual.byLang.en);
		expect(pickWork(sourceOnly, missingLang)).toBe(sourceOnly.source);
	});
});

// Reading the real pixel dimensions is the only way to catch a cover that will
// be cropped to an unusable sliver. It is exactly the mistake that shipped once:
// a 1080x2280 portrait screenshot in a 3:1 card frame shows 16% of itself.
function imageRatio(file: string): number | null {
	const size = imageSize(file);
	return size ? size.width / size.height : null;
}

describe('cover framing', () => {
	const bundles = getAllWork();

	// A cover the reader cannot measure would skip the crop check below.
	it('reads the pixel size of every cover', () => {
		const unread = bundles
			.filter((bundle) => imageSize(bundle.source.cover) === null)
			.map((bundle) => `${bundle.slug}: ${bundle.source.cover}`);
		expect(unread).toEqual([]);
	});

	it('declares a fit mode the layout understands', () => {
		for (const bundle of bundles) {
			for (const [lang, work] of Object.entries(bundle.byLang)) {
				expect(['cover', 'contain'], `${bundle.slug}/${lang}`).toContain(work.coverFit);
			}
		}
	});

	// The narrowest frame a cover is drawn in is the index card, at about 3:1.
	it('contains any cover too tall to survive the card crop', () => {
		const cropped = bundles
			.map((bundle) => ({ slug: bundle.slug, work: bundle.source }))
			.filter(({ work }) => {
				const ratio = imageRatio(work.cover);
				if (ratio === null) return false;
				// Below 1.2 the card frame would discard more than half the height.
				return ratio < 1.2 && work.coverFit !== 'contain';
			})
			.map(({ slug, work }) => `${slug}: ${work.cover}`);
		expect(cropped).toEqual([]);
	});

	it('keeps a vector cover contained, since cropping a diagram cuts its content', () => {
		for (const bundle of bundles) {
			if (!bundle.source.cover.endsWith('.svg')) continue;
			expect(bundle.source.coverFit, bundle.slug).toBe('contain');
		}
	});
});

describe('spotlight selection', () => {
	it('curates a non-empty set that both languages agree on', () => {
		const spotlight = getSpotlightWorkMeta();
		expect(spotlight.length).toBeGreaterThan(0);
		for (const bundle of spotlight) {
			const flags = new Set(Object.values(bundle.byLang).map((work) => work.spotlight));
			expect(flags, bundle.slug).toEqual(new Set([true]));
		}
	});

	// Newest first, and work of the same year by its `order` number, lower first:
	// docs/content-pipeline.org. The list is the order the owner chose.
	it('lists the case studies newest first, then by their order field', () => {
		expect(getAllWorkMeta().map((bundle) => bundle.slug)).toEqual([
			'codex-micro',
			'framer-f1',
			'nomad-e-2',
			'xyz-work-board-r2',
			'nexenne-library',
			'creator-micro-2',
			'knob1',
			'sdf-tractor-cluster',
			'trackomatic'
		]);
	});

	it('keeps the newest-first order the full list uses', () => {
		const order = getAllWorkMeta().map((bundle) => bundle.slug);
		const spotlight = getSpotlightWorkMeta().map((bundle) => bundle.slug);
		expect(spotlight).toEqual(order.filter((slug) => spotlight.includes(slug)));
	});

	// Empty frontmatter should degrade to recent work, not to an empty section.
	it('falls back to recent projects when nothing is flagged', () => {
		expect(getSpotlightWorkMeta(3).length).toBeGreaterThanOrEqual(3);
	});
});
