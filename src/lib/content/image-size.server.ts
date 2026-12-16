/**
 * Pixel size of a local image, read from its file at build time (server only).
 *
 * The content loaders and the parser use it to give every image its width and
 * height, so a page does not move while its images load. It reads the two
 * formats content images use, WebP and SVG, without a dependency. Anything it
 * cannot read gives null, and that image renders without a size.
 */
import { readFileSync } from 'node:fs';
import { resolve, sep } from 'node:path';

export interface ImageSize {
	width: number;
	height: number;
}

function whole(width: number, height: number): ImageSize | null {
	const size = { width: Math.round(width), height: Math.round(height) };
	return size.width > 0 && size.height > 0 ? size : null;
}

function webpSize(data: Buffer): ImageSize | null {
	if (data.length < 16) return null;
	if (data.toString('latin1', 0, 4) !== 'RIFF' || data.toString('latin1', 8, 12) !== 'WEBP') {
		return null;
	}
	const chunk = data.toString('latin1', 12, 16);
	if (chunk === 'VP8 ' && data.length >= 30 && data.readUIntBE(23, 3) === 0x9d012a) {
		return whole(data.readUInt16LE(26) & 0x3fff, data.readUInt16LE(28) & 0x3fff);
	}
	if (chunk === 'VP8L' && data.length >= 25 && data[20] === 0x2f) {
		const bits = data.readUInt32LE(21);
		return whole((bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1);
	}
	if (chunk === 'VP8X' && data.length >= 30) {
		return whole(data.readUIntLE(24, 3) + 1, data.readUIntLE(27, 3) + 1);
	}
	return null;
}

function svgSize(text: string): ImageSize | null {
	const tag = /<svg\b[^>]*>/i.exec(text)?.[0];
	if (!tag) return null;
	const attribute = (name: string) =>
		new RegExp(`\\s${name}\\s*=\\s*["']([^"']*)["']`, 'i').exec(tag)?.[1];
	const pixels = (value: string | undefined) => {
		if (value === undefined) return undefined;
		const match = /^\s*(\d*\.?\d+)\s*(?:px)?\s*$/i.exec(value);
		return match ? Number(match[1]) : null;
	};

	const width = pixels(attribute('width'));
	const height = pixels(attribute('height'));
	if (width === null || height === null) return null;
	if (width !== undefined && height !== undefined) return whole(width, height);

	const box = (attribute('viewBox') ?? '').trim().split(/[\s,]+/).map(Number);
	if (box.length !== 4 || !box.every(Number.isFinite) || box[2] <= 0 || box[3] <= 0) return null;
	if (width !== undefined) return whole(width, (width * box[3]) / box[2]);
	if (height !== undefined) return whole((height * box[2]) / box[3], height);
	return null;
}

/**
 * Read the pixel size of an image under static/.
 *
 * SVG sizes come from the root element: width and height as plain numbers or in
 * px, a missing one derived through the viewBox ratio. An SVG that states
 * neither gives null: a browser stretches it to the space it gets, so the viewBox
 * size would shrink it. Another unit gives null too.
 *
 * @param publicPath Root-relative path as content writes it, such as
 *                   /blog/covers/x.webp.
 * @return The size in whole pixels, or null for a path that is not local, a
 *         missing file, another format or a header that cannot be read.
 */
export function imageSize(publicPath: string): ImageSize | null {
	if (!publicPath.startsWith('/') || publicPath.startsWith('//')) return null;
	const root = resolve(process.cwd(), 'static');
	const file = resolve(root, `.${publicPath}`);
	if (!file.startsWith(root + sep)) return null;
	const format = /\.(webp|svg)$/i.exec(file)?.[1].toLowerCase();
	if (!format) return null;

	let data: Buffer;
	try {
		data = readFileSync(file);
	} catch {
		return null;
	}
	return format === 'webp' ? webpSize(data) : svgSize(data.toString('utf8'));
}
