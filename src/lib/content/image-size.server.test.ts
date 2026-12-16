import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it, vi } from 'vitest';
import { imageSize } from '#lib/content/image-size.server.ts';

const root = mkdtempSync(join(tmpdir(), 'image-size-'));
mkdirSync(join(root, 'static'));
afterAll(() => rmSync(root, { recursive: true, force: true }));

// Reads through the public function: the working directory points at a
// temporary folder for the length of the call.
function inTemp(publicPath: string) {
	const cwd = vi.spyOn(process, 'cwd').mockReturnValue(root);
	try {
		return imageSize(publicPath);
	} finally {
		cwd.mockRestore();
	}
}

function sizeOf(name: string, data: Uint8Array | string) {
	writeFileSync(join(root, 'static', name), data);
	return inTemp(`/${name}`);
}

const hex = (digits: string) => Buffer.from(digits.replace(/\s+/g, ''), 'hex');

// A WebP file is RIFF, a size, WEBP, then chunks: a four-letter name, a size and
// the payload. The reader needs neither size, so both stay zero here.
const webp = (chunk: string, payload: string) =>
	Buffer.concat([
		Buffer.from('RIFF'),
		hex('00000000'),
		Buffer.from('WEBP'),
		Buffer.from(chunk),
		hex('00000000'),
		hex(payload)
	]);

describe('imageSize on WebP headers', () => {
	// Lossy: a 3-byte frame tag, the start code 9d 01 2a, then width and height
	// as 16-bit little-endian numbers whose top two bits are a scale, not size.
	// 1600 is 0x0640 and 900 is 0x0384; the scale bits are set to show they are
	// masked off.
	it('reads a lossy file, ignoring the scale bits', () => {
		expect(sizeOf('lossy.webp', webp('VP8 ', '000000 9d012a 4046 8483'))).toEqual({
			width: 1600,
			height: 900
		});
	});

	it('gives null for a lossy chunk without the start code', () => {
		expect(sizeOf('nostart.webp', webp('VP8 ', '000000 000000 4006 8403'))).toBeNull();
	});

	// Lossless: the byte 2f, then 32 little-endian bits holding width minus 1 in
	// bits 0 to 13 and height minus 1 in bits 14 to 27. 947x2000 is 946 and 1999:
	// 946 + 1999 * 16384 = 0x01f3c3b2, and bit 28 (alpha) is set on top.
	it('reads a lossless file, ignoring the alpha bit', () => {
		expect(sizeOf('lossless.webp', webp('VP8L', '2f b2c3f311'))).toEqual({
			width: 947,
			height: 2000
		});
	});

	it.each([
		['the widest and lowest', '2f ff3f0000', { width: 16384, height: 1 }],
		['the narrowest and tallest', '2f 00c0ff0f', { width: 1, height: 16384 }]
	])('reads %s lossless size', (_shape, payload, size) => {
		expect(sizeOf('edge.webp', webp('VP8L', payload))).toEqual(size);
	});

	it('gives null for a lossless chunk without its signature byte', () => {
		expect(sizeOf('nosig.webp', webp('VP8L', '2e b2c3f311'))).toBeNull();
	});

	// Extended: a flags byte, three reserved bytes, then width minus 1 and height
	// minus 1 as 24-bit little-endian numbers. 70000 is 69999 + 1 = 0x01116f + 1.
	it('reads an extended file with a width above 16 bits', () => {
		expect(sizeOf('extended.webp', webp('VP8X', '10 000000 6f1101 020000'))).toEqual({
			width: 70000,
			height: 3
		});
	});

	it('reads the extension in any case', () => {
		expect(sizeOf('UPPER.WEBP', webp('VP8X', '10 000000 6f1101 020000'))).toEqual({
			width: 70000,
			height: 3
		});
	});

	it.each([
		['an empty file', Buffer.alloc(0)],
		['a file that ends after the container name', Buffer.from('RIFF\0\0\0\0WEBP')],
		['an extended chunk cut inside the width', webp('VP8X', '10 000000 6f11')],
		['a lossy chunk cut inside the start code', webp('VP8 ', '000000 9d01')],
		['a lossless chunk cut inside the size', webp('VP8L', '2f b2c3')],
		['another RIFF container', Buffer.concat([Buffer.from('RIFF\0\0\0\0WAVEVP8X'), hex('00000000 10 000000 6f1101 020000')])],
		['a chunk the reader does not know', webp('ALPH', '10 000000 6f1101 020000')],
		['a PNG stored under a .webp name', hex('89504e470d0a1a0a 0000000d49484452 00000640 00000384 0802000000')]
	])('gives null for %s', (_shape, data) => {
		expect(sizeOf('broken.webp', data)).toBeNull();
	});
});

describe('imageSize on SVG root tags', () => {
	it('reads width and height in px from the attributes, not the style or the viewBox', () => {
		const svg =
			'<svg xmlns="http://www.w3.org/2000/svg" style="width:111px;height:222px" height="200px" viewBox="0 0 867 400" width="433px"><rect/></svg>';
		expect(sizeOf('px.svg', svg)).toEqual({ width: 433, height: 200 });
	});

	it('reads numbers without a unit and rounds to whole pixels', () => {
		expect(sizeOf('plain.svg', '<svg width="300" height="150.6"></svg>')).toEqual({
			width: 300,
			height: 151
		});
	});

	it('reads the root tag after a prolog and a comment, with single quotes', () => {
		const svg = "<?xml version='1.0'?>\n<!-- drawn by hand -->\n<svg width='12' height='34'></svg>";
		expect(sizeOf('prolog.svg', svg)).toEqual({ width: 12, height: 34 });
	});

	// 320 wide at 640:360 is 180 tall; 90 tall at 640.4:360.5 is 159.9 wide.
	it.each([
		['the height from a width', '<svg width="320" viewBox="-10,-20,640,360"></svg>', { width: 320, height: 180 }],
		['the width from a height', '<svg height="90" viewBox="0 0 640.4 360.5"></svg>', { width: 160, height: 90 }]
	])('derives %s through the viewBox ratio', (_shape, svg, size) => {
		expect(sizeOf('ratio.svg', svg)).toEqual(size);
	});

	it('does not take stroke-width for the width', () => {
		const svg = '<svg stroke-width="3" height="90" viewBox="0 0 640 360"></svg>';
		expect(sizeOf('stroke.svg', svg)).toEqual({ width: 160, height: 90 });
	});

	it('does not take the size of a child element for the size of the image', () => {
		const svg = '<svg width="320" viewBox="0 0 640 360"><rect width="10" height="99"/></svg>';
		expect(sizeOf('child.svg', svg)).toEqual({ width: 320, height: 180 });
	});

	// A browser stretches such an image to the space it gets, so the viewBox is
	// not its size.
	it('gives null for a root that states a viewBox and no size', () => {
		expect(sizeOf('box.svg', '<svg viewBox="0 0 640 360"></svg>')).toBeNull();
	});

	it.each([
		['a unit other than px', '<svg width="10cm" height="5cm" viewBox="0 0 640 360"></svg>'],
		['a percentage', '<svg width="100%" height="100%" viewBox="0 0 640 360"></svg>'],
		['no size and no viewBox', '<svg xmlns="http://www.w3.org/2000/svg"></svg>'],
		['one attribute and no viewBox', '<svg width="320"></svg>'],
		['a zero width', '<svg width="0" height="10"></svg>'],
		['no svg element', '<html><body></body></html>']
	])('gives null for %s', (_shape, svg) => {
		expect(sizeOf('none.svg', svg)).toBeNull();
	});
});

describe('imageSize on public paths', () => {
	// Sizes as ImageMagick's identify prints them, and the root tag of the
	// PlantUML file (width="443px" height="713px").
	it.each([
		['/blog/covers/can_protocol.webp', { width: 1600, height: 900 }],
		['/blog/covers/overloaded_cpp.webp', { width: 1536, height: 1024 }],
		['/blog/images/can_protocol/can-arbitration.svg', { width: 443, height: 713 }]
	])('reads %s under static/', (path, size) => {
		expect(imageSize(path)).toEqual(size);
	});

	it.each([
		['a missing file', '/blog/covers/missing.webp'],
		['a path that is not root-relative', 'blog/covers/can_protocol.webp'],
		['an address on another host', 'https://example.com/blog/covers/can_protocol.webp'],
		['a protocol-relative address', '//example.com/blog/covers/can_protocol.webp'],
		['an empty path', ''],
		['a format it does not read', '/favicon-96.png'],
		['a folder', '/blog']
	])('gives null for %s', (_shape, path) => {
		expect(imageSize(path)).toBeNull();
	});

	// The files are readable WebP: only their place outside static/ refuses them.
	it('gives null for a path that leaves static/', () => {
		writeFileSync(join(root, 'outside.webp'), webp('VP8X', '10 000000 6f1101 020000'));
		expect(inTemp('/../outside.webp')).toBeNull();
		mkdirSync(join(root, 'static-old'));
		writeFileSync(join(root, 'static-old', 'x.webp'), webp('VP8X', '10 000000 6f1101 020000'));
		expect(inTemp('/../static-old/x.webp')).toBeNull();
		writeFileSync(join(root, 'static', 'inside.webp'), webp('VP8X', '10 000000 6f1101 020000'));
		expect(inTemp('/inside.webp')).toEqual({ width: 70000, height: 3 });
	});

	// Frontmatter writes a path as the file is named; the parser decodes the
	// addresses of rendered images before it asks (parser.server.test.ts).
	it('reads a file named with a space, a non-ASCII letter or a percent sign as written', () => {
		for (const name of ['a b.webp', 'città.webp', '100%.webp']) {
			writeFileSync(join(root, 'static', name), webp('VP8X', '10 000000 6f1101 020000'));
			expect(inTemp(`/${name}`), name).toEqual({ width: 70000, height: 3 });
		}
	});
});
