import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, parse } from 'node:path';

const COVERS = 'static/blog/covers';
const THUMBS = 'static/blog/thumbs';
const RECORD = 'scripts/thumbnails.json';
const SIZES = [
	{ width: 560, suffix: '' },
	{ width: 1120, suffix: '@2x' }
];

mkdirSync(THUMBS, { recursive: true });
const covers = readdirSync(COVERS).filter((f) => /\.webp$/i.test(f));
const wanted = new Set(
	covers.flatMap((f) => SIZES.map(({ suffix }) => `${parse(f).name}${suffix}.webp`))
);
for (const f of readdirSync(THUMBS)) if (!wanted.has(f)) rmSync(join(THUMBS, f));
for (const f of covers) {
	for (const { width, suffix } of SIZES) {
		const out = `${join(THUMBS, parse(f).name)}${suffix}.webp[Q=80,keep=none]`;
		const args = ['thumbnail', join(COVERS, f), out, String(width), '--height', '100000'];
		execFileSync('vips', [...args, '--size', 'down']);
	}
}
const files = [COVERS, THUMBS].flatMap((dir) =>
	readdirSync(dir)
		.filter((f) => f.endsWith('.webp'))
		.map((f) => join(dir, f))
);
const record = Object.fromEntries(
	files
		.map((f) => [
			f.slice('static/blog/'.length),
			createHash('sha256').update(readFileSync(f)).digest('hex')
		])
		.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
);
writeFileSync(RECORD, `${JSON.stringify(record, null, '\t')}\n`);
console.log(`thumbnails: ${covers.length} covers written to ${THUMBS}/ at 560 and 1120 px wide`);
