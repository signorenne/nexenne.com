import { describe, expect, it } from 'vitest';
import { createLoop, cubicBezier, fitAffine, pulse } from '#lib/cube-draw.ts';
import { poseAt, projectFaces } from '#lib/cube.ts';

describe('cubicBezier', () => {
	const ease = cubicBezier(0.16, 1, 0.3, 1);

	it('runs from 0 to 1', () => {
		expect(ease(0)).toBe(0);
		expect(ease(1)).toBe(1);
	});

	it('follows the curve: at t = 0.5, x is 0.2975 and y is 0.875', () => {
		expect(ease(0.2975)).toBeCloseTo(0.875, 6);
	});
});

describe('pulse', () => {
	it('starts and ends the 5 s cycle at scale 0.9 and opacity 0.35', () => {
		for (const ms of [0, 5000, 10000]) {
			const [scale, opacity] = pulse(ms);
			expect(scale).toBeCloseTo(0.9, 9);
			expect(opacity).toBeCloseTo(0.35, 9);
		}
	});

	it('peaks at scale 1.2 and opacity 0 halfway', () => {
		const [scale, opacity] = pulse(2500);
		expect(scale).toBeCloseTo(1.2, 9);
		expect(opacity).toBeCloseTo(0, 9);
	});

	it('eases out as CSS --ease-out does', () => {
		const [scale, opacity] = pulse(0.2975 * 2500);
		expect(scale).toBeCloseTo(0.9 + 0.3 * 0.875, 6);
		expect(opacity).toBeCloseTo(0.35 * 0.125, 6);
	});
});

describe('fitAffine', () => {
	const apply = ([a, b, c, d, e, f]: number[], [u, v]: [number, number]) => [
		a * u + c * v + e,
		b * u + d * v + f
	];
	const unit: [number, number][] = [
		[0, 0],
		[1, 0],
		[1, 1],
		[0, 1]
	];

	it('maps the unit square exactly onto a parallelogram', () => {
		const quad: [number, number][] = [
			[2, 1],
			[5, 2],
			[6, 6],
			[3, 5]
		];
		const m = fitAffine(quad);
		unit.forEach((corner, i) => {
			const [x, y] = apply(m, corner);
			expect(x).toBeCloseTo(quad[i][0], 9);
			expect(y).toBeCloseTo(quad[i][1], 9);
		});
	});

	it('stays within 0.03 cube edge of every corner of a perspective face', () => {
		for (let ms = 0; ms < 36000; ms += 37) {
			for (const face of projectFaces(poseAt(ms, 1), 10)) {
				if (!face.visible) continue;
				const m = fitAffine(face.corners);
				unit.forEach((corner, i) => {
					const [x, y] = apply(m, corner);
					const [cx, cy] = face.corners[i];
					expect(Math.hypot(x - cx, y - cy)).toBeLessThan(0.03);
				});
			}
		}
	});
});

describe('createLoop', () => {
	function fake(motion: boolean) {
		const drawn: number[] = [];
		const queue = new Map<number, (now: number) => void>();
		let next = 0;
		const loop = createLoop(
			(ms) => drawn.push(ms),
			motion,
			(callback) => {
				next += 1;
				queue.set(next, callback);
				return next;
			},
			(id) => queue.delete(id)
		);
		const run = (now: number) => {
			const callbacks = [...queue.values()];
			queue.clear();
			callbacks.forEach((callback) => callback(now));
		};
		return { loop, drawn, queue, run };
	}

	it('draws at once and keeps drawing with the elapsed time while moving', () => {
		const { drawn, queue, run } = fake(true);
		expect(drawn).toEqual([0]);
		expect(queue.size).toBe(1);
		run(1000);
		run(1016);
		run(1032);
		expect(drawn).toEqual([0, 0, 16, 32]);
		expect(queue.size).toBe(1);
	});

	it('draws one frame and stops with motion off', () => {
		const { loop, drawn, queue } = fake(false);
		expect(drawn).toEqual([0]);
		expect(queue.size).toBe(0);
		loop.setMotion(true);
		expect(queue.size).toBe(1);
		loop.setMotion(false);
		expect(queue.size).toBe(0);
	});

	it('stops off screen and resumes where it was', () => {
		const { loop, drawn, queue, run } = fake(true);
		run(1000);
		run(1100);
		loop.setOnScreen(false);
		expect(queue.size).toBe(0);
		loop.setOnScreen(true);
		run(5000);
		run(5016);
		expect(drawn.slice(-2)).toEqual([100, 116]);
	});

	it('does nothing at all after dispose, also for a frame or entry already queued', () => {
		const { loop, drawn, queue, run } = fake(true);
		const pending = [...queue.values()];
		loop.dispose();
		const before = drawn.length;
		pending.forEach((callback) => callback(2000));
		loop.setOnScreen(true);
		loop.setMotion(true);
		loop.redraw();
		run(3000);
		expect(drawn.length).toBe(before);
		expect(queue.size).toBe(0);
	});
});
