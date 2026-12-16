import { describe, expect, it } from 'vitest';
import { getAllPosts } from '#lib/content/blog.server.ts';
import { ServerHtml } from '#lib/content/article-body.ts';
import { load } from './+page.server.ts';

async function run(slug: string, lang: 'en' | 'it') {
	const params = lang === 'it' ? { slug, lang } : { slug };
	return (await load({ params } as never)) as Exclude<Awaited<ReturnType<typeof load>>, void>;
}

describe('post page load', () => {
	const bundle = getAllPosts().find((b) => b.byLang.en && b.byLang.it)!;

	it.each(['en', 'it'] as const)(
		'returns the %s entry without its HTML, and the HTML as a server-only body',
		async (lang) => {
			const data = await run(bundle.slug, lang);
			const { html, ...meta } = bundle.byLang[lang]!;
			expect(data).not.toHaveProperty('bundle');
			expect(data.post).toEqual(meta);
			expect(data.body).toBeInstanceOf(ServerHtml);
			expect(data.body.html).toBe(html);
		}
	);
});

describe('post page load with series', () => {
	it('points a part that is not the last at the next part', async () => {
		const data = await run('opengl_pixels_colors_digital_images', 'en');
		expect(data.series?.name).toBe('OpenGL from scratch');
		expect(data.series?.index).toBe(1);
		expect(data.next.slug).toBe('opengl_points_lines_triangles_meshes');
		expect(data.nextInSeries).toBe(true);
	});

	it('points the last part at the newest older post outside the series', async () => {
		const data = await run('opengl_what_is_opengl_really', 'it');
		expect(data.series?.name).toBe('OpenGL da zero');
		expect(data.next.slug).toBe('crc_error_detection');
		expect(data.nextInSeries).toBe(false);
	});

	it('leaves the parts of the series out of related reading', async () => {
		const data = await run('opengl_what_is_opengl_really', 'en');
		const parts = data.series?.parts.map((p: { slug: string }) => p.slug) ?? [];
		expect(parts).toHaveLength(4);
		expect(data.related.filter((r: { slug: string }) => parts.includes(r.slug))).toEqual([]);
	});

	it('keeps the next older post and the same related posts outside a series', async () => {
		const data = await run('can_protocol', 'en');
		expect(data.series).toBeNull();
		expect(data.nextInSeries).toBe(false);
		expect(data.next.slug).toBe('bluetooth_low_energy_esp32');
		expect(data.related.map((r: { slug: string }) => r.slug)).toEqual([
			'buzzer_esp32_esp_idf_sounds_melodies',
			'rotary_encoders_esp32_esp_idf_pcnt',
			'usb_vbus_enumerazione_routing'
		]);
	});
});
