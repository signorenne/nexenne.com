/**
 * The logo cube drawn on a 2D canvas: every frame projects the faces with
 * perspective and paints only the ones turned toward the viewer, so no face can
 * show through another and no transformed element is left for the browser to
 * composite.
 */
import { MASCOT_PATH, MASCOT_VIEWBOX } from '#lib/brand/mascot.ts';
import { poseAt, projectFaces, REST_POSE } from '#lib/cube.ts';

/** Canvas side as a multiple of the cube edge: a cube seen from a corner spans about 1.73 edges. */
const CUBE_SPAN = 1.8;
/** Viewer distance in cube edges: the CSS cubes had a perspective of about ten edges. */
const DISTANCE = 10;
/** The glow's pulse, as CSS constel-pulse had it: 5 s, scale 0.9 to 1.2 and opacity 0.35 to 0 and back. */
const PULSE_MS = 5000;
const HALO_TEXTURE = 128;

export interface CubeOptions {
	/** Cube edge in CSS pixels. */
	size: number;
	tempo: number;
	/** Accent as an rgb() string. */
	color: string;
	motion: boolean;
	/** Diameter in CSS pixels of the glow behind the cube, 0 for none. */
	halo?: number;
}

export interface CubeHandle {
	setMotion(motion: boolean): void;
	setColor(color: string): void;
	dispose(): void;
}

function withAlpha(rgb: string, alpha: number): string {
	return rgb.replace(/^rgb\((.*)\)$/, `rgba($1, ${alpha})`);
}

/** A face's inner glow and mascot, as the CSS faces had them; the fill and the border are drawn per frame. */
function paintFace(canvas: HTMLCanvasElement, color: string, unit: number): void {
	const c = canvas.getContext('2d');
	if (!c) return;
	const side = canvas.width;
	const px = side / unit;
	c.clearRect(0, 0, side, side);

	c.save();
	c.beginPath();
	c.rect(0, 0, side, side);
	c.clip();
	c.shadowColor = withAlpha(color, 0.2);
	c.shadowBlur = 18 * px;
	c.lineWidth = 40 * px;
	c.strokeStyle = withAlpha(color, 1);
	c.strokeRect(-20 * px, -20 * px, side + 40 * px, side + 40 * px);
	c.restore();

	const [, , width, height] = MASCOT_VIEWBOX.split(' ').map(Number);
	const scale = (side * 0.62) / Math.max(width, height);
	c.save();
	c.translate((side - width * scale) / 2, (side - height * scale) / 2);
	c.scale(scale, scale);
	c.shadowColor = withAlpha(color, 0.5);
	c.shadowBlur = 6 * px;
	c.fillStyle = color;
	c.fill(new Path2D(MASCOT_PATH));
	c.restore();
}

/** The glow: the accent at 22 percent fading out at 65 percent of the farthest corner, in a circle, as the CSS radial-gradient was. */
function paintHalo(canvas: HTMLCanvasElement, color: string): void {
	const c = canvas.getContext('2d');
	if (!c) return;
	const half = HALO_TEXTURE / 2;
	c.clearRect(0, 0, HALO_TEXTURE, HALO_TEXTURE);
	const gradient = c.createRadialGradient(half, half, 0, half, half, 0.65 * half * Math.SQRT2);
	gradient.addColorStop(0, withAlpha(color, 0.22));
	gradient.addColorStop(1, withAlpha(color, 0));
	c.fillStyle = gradient;
	c.beginPath();
	c.arc(half, half, half, 0, Math.PI * 2);
	c.fill();
}

/**
 * A CSS cubic-bezier() timing function: x(t) is solved for t by bisection,
 * then y(t) is returned.
 */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number): (x: number) => number {
	const at = (a: number, b: number, t: number) =>
		3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t ** 2 * b + t ** 3;
	return (x) => {
		if (x <= 0) return 0;
		if (x >= 1) return 1;
		let lo = 0;
		let hi = 1;
		for (let i = 0; i < 40; i++) {
			const mid = (lo + hi) / 2;
			if (at(x1, x2, mid) < x) lo = mid;
			else hi = mid;
		}
		return at(y1, y2, (lo + hi) / 2);
	};
}

/** --ease-out of src/app.css, the timing of the old CSS pulse. */
const EASE_OUT = cubicBezier(0.16, 1, 0.3, 1);

/** Scale and opacity of the glow at ms. */
export function pulse(ms: number): [number, number] {
	const t = (ms % PULSE_MS) / PULSE_MS;
	const p = EASE_OUT(t < 0.5 ? t * 2 : t * 2 - 1);
	return t < 0.5 ? [0.9 + 0.3 * p, 0.35 * (1 - p)] : [1.2 - 0.3 * p, 0.35 * p];
}

/**
 * The affine transform, as setTransform takes it, that maps the unit square
 * onto the quad p0, p1, p2, p3 with the least corner error: exact for a
 * parallelogram, and under perspective off by a quarter of the quad's
 * departure from one at every corner instead of all of it at one.
 */
export function fitAffine([p0, p1, p2, p3]: [number, number][]): [
	number,
	number,
	number,
	number,
	number,
	number
] {
	const u = [0, 1].map((k) => (p1[k] + p2[k] - p0[k] - p3[k]) / 2);
	const v = [0, 1].map((k) => (p3[k] + p2[k] - p0[k] - p1[k]) / 2);
	const origin = [0, 1].map((k) => (p0[k] + p1[k] + p2[k] + p3[k]) / 4 - (u[k] + v[k]) / 2);
	return [u[0], u[1], v[0], v[1], origin[0], origin[1]];
}

export interface Loop {
	setMotion(motion: boolean): void;
	setOnScreen(onScreen: boolean): void;
	/** Draw the current frame again when no frame is pending, after a colour change. */
	redraw(): void;
	dispose(): void;
}

/**
 * The drawing loop: one frame at once, then a frame per animation frame while
 * moving and on screen; one frame and a stop with motion off or off screen,
 * time resuming where it was; nothing at all after dispose, even from a frame
 * or an observer entry already queued.
 */
export function createLoop(
	draw: (ms: number, motion: boolean) => void,
	motion: boolean,
	request: (callback: (now: number) => void) => number,
	cancel: (id: number) => void
): Loop {
	let frame = 0;
	let elapsed = 0;
	let last = 0;
	let onScreen = true;
	let disposed = false;

	const tick = (now: number) => {
		if (disposed) return;
		elapsed += last ? now - last : 0;
		last = now;
		draw(elapsed, motion);
		frame = request(tick);
	};
	const update = () => {
		if (disposed) return;
		cancel(frame);
		frame = 0;
		last = 0;
		if (motion && onScreen) frame = request(tick);
		draw(elapsed, motion);
	};
	update();

	return {
		setMotion(next) {
			motion = next;
			update();
		},
		setOnScreen(next) {
			onScreen = next;
			update();
		},
		redraw() {
			if (!disposed && !frame) draw(elapsed, motion);
		},
		dispose() {
			disposed = true;
			cancel(frame);
			frame = 0;
		}
	};
}

/**
 * Draw a tumbling cube into a new canvas inside host. The first frame is drawn
 * before this returns.
 *
 * @return A handle to change motion and colour and to stop drawing, or null
 *   when the browser offers no 2D canvas (the caller keeps its static cube).
 */
export function mountCube(host: HTMLElement, options: CubeOptions): CubeHandle | null {
	const canvas = document.createElement('canvas');
	const ctx = canvas.getContext('2d');
	if (!ctx) return null;
	const ratio = Math.min(window.devicePixelRatio || 1, 2);
	const halo = options.halo ?? 0;
	const pixels = Math.round(options.size * Math.max(CUBE_SPAN, halo / options.size));
	canvas.width = canvas.height = Math.round(pixels * ratio);
	canvas.style.width = canvas.style.height = `${pixels}px`;
	canvas.style.left = canvas.style.top = `${(options.size - pixels) / 2}px`;

	const unit = options.size * ratio;
	const faceCanvas = document.createElement('canvas');
	faceCanvas.width = faceCanvas.height = Math.ceil(unit * 1.25);
	const haloCanvas = document.createElement('canvas');
	haloCanvas.width = haloCanvas.height = HALO_TEXTURE;
	let color = options.color;
	paintFace(faceCanvas, color, options.size);
	paintHalo(haloCanvas, color);

	const draw = (ms: number, motion: boolean) => {
		const centre = canvas.width / 2;
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.clearRect(0, 0, canvas.width, canvas.height);
		if (halo) {
			const [scale, opacity] = motion ? pulse(ms) : [1, 1];
			const d = halo * ratio * scale;
			ctx.globalAlpha = opacity;
			ctx.drawImage(haloCanvas, centre - d / 2, centre - d / 2, d, d);
			ctx.globalAlpha = 1;
		}
		const side = faceCanvas.width;
		for (const face of projectFaces(motion ? poseAt(ms, options.tempo) : REST_POSE, DISTANCE)) {
			if (!face.visible) continue;
			const corners = face.corners.map(([x, y]): [number, number] => [
				centre + x * unit,
				centre + y * unit
			]);
			const quad = () => {
				ctx.beginPath();
				corners.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
				ctx.closePath();
			};
			ctx.setTransform(1, 0, 0, 1, 0, 0);
			quad();
			ctx.fillStyle = withAlpha(color, 0.2);
			ctx.fill();
			ctx.save();
			ctx.clip();
			const [a, b, c, d, e, f] = fitAffine(corners);
			ctx.setTransform(a / side, b / side, c / side, d / side, e, f);
			ctx.drawImage(faceCanvas, 0, 0);
			ctx.restore();
			quad();
			ctx.lineWidth = ratio;
			ctx.strokeStyle = color;
			ctx.stroke();
		}
	};

	host.appendChild(canvas);
	const loop = createLoop(
		draw,
		options.motion,
		(callback) => requestAnimationFrame(callback),
		(id) => cancelAnimationFrame(id)
	);
	const observer = new IntersectionObserver(([entry]) => loop.setOnScreen(entry.isIntersecting));
	observer.observe(host);

	return {
		setMotion: (motion) => loop.setMotion(motion),
		setColor(next) {
			color = next;
			paintFace(faceCanvas, color, options.size);
			paintHalo(haloCanvas, color);
			loop.redraw();
		},
		dispose() {
			loop.dispose();
			observer.disconnect();
			canvas.remove();
		}
	};
}
