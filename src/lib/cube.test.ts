import { describe, it, expect } from 'vitest';
import { faceFrames, poseAt, projectFaces, CYCLE, REST_POSE } from '#lib/cube.ts';

function matrix(transform: string): number[] {
	return transform
		.slice(transform.indexOf('matrix(') + 7, -1)
		.split(',')
		.map(Number);
}

describe('faceFrames', () => {
	it('shows only the front face head-on, as an untransformed square', () => {
		const faces = faceFrames({ rx: 0, ry: 0, rz: 0 });
		expect(faces.filter((f) => f.visible)).toHaveLength(1);
		expect(faces[0].visible).toBe(true);
		expect(faces[0].transform).toBe(
			'translate(0.0000%, 0.0000%) matrix(1.0000, 0.0000, 0.0000, 1.0000, 0.0000, 0.0000)'
		);
	});

	it('shows three faces from a corner', () => {
		expect(faceFrames({ rx: 35, ry: 45, rz: 0 }).filter((f) => f.visible)).toHaveLength(3);
	});

	it('never mirrors a visible face', () => {
		for (let i = 0; i < 200; i++) {
			const faces = faceFrames({ rx: i * 37.3, ry: i * 53.1, rz: i * 71.9 });
			const visible = faces.filter((f) => f.visible);
			expect(visible.length).toBeGreaterThanOrEqual(1);
			expect(visible.length).toBeLessThanOrEqual(3);
			for (const face of visible) {
				const [a, b, c, d] = matrix(face.transform);
				expect(a * d - b * c).toBeGreaterThan(0);
			}
		}
	});
});

describe('poseAt', () => {
	it('starts from the rest pose', () => {
		expect(poseAt(0, 1)).toEqual(REST_POSE);
	});
	it('completes one x turn per period, scaled by tempo', () => {
		expect(poseAt(7200, 1).rx).toBeCloseTo(REST_POSE.rx + 360, 6);
		expect(poseAt(7200 * 0.5, 0.5).rx).toBeCloseTo(REST_POSE.rx + 360, 6);
	});
	it('returns to the rest pose after a full cycle', () => {
		const pose = poseAt(CYCLE * 1000, 1);
		for (const k of ['rx', 'ry', 'rz'] as const) {
			expect(((pose[k] - REST_POSE[k]) / 360) % 1).toBeCloseTo(0, 6);
		}
	});
});

describe('projectFaces', () => {
	const area = (corners: [number, number][]) =>
		corners.reduce((sum, [x, y], i) => {
			const [nx, ny] = corners[(i + 1) % corners.length];
			return sum + x * ny - nx * y;
		}, 0) / 2;

	it('shows only the front face head-on, as a square enlarged by the perspective', () => {
		const faces = projectFaces({ rx: 0, ry: 0, rz: 0 }, 10);
		expect(faces.filter((f) => f.visible)).toHaveLength(1);
		expect(faces[0].visible).toBe(true);
		const h = (0.5 * 10) / 9.5;
		const expected = [
			[-h, -h],
			[h, -h],
			[h, h],
			[-h, h]
		];
		faces[0].corners.forEach(([x, y], i) => {
			expect(x).toBeCloseTo(expected[i][0], 9);
			expect(y).toBeCloseTo(expected[i][1], 9);
		});
	});

	it('shows three faces from a corner', () => {
		expect(projectFaces({ rx: 35, ry: 45, rz: 0 }, 10).filter((f) => f.visible)).toHaveLength(3);
	});

	it('never mirrors a visible face', () => {
		for (let i = 0; i < 200; i++) {
			const visible = projectFaces({ rx: i * 37.3, ry: i * 53.1, rz: i * 71.9 }, 10).filter(
				(f) => f.visible
			);
			expect(visible.length).toBeGreaterThanOrEqual(1);
			expect(visible.length).toBeLessThanOrEqual(3);
			for (const face of visible) expect(area(face.corners)).toBeGreaterThan(0);
		}
	});

	it('agrees with the orthographic faceFrames when the viewer is far away', () => {
		for (let i = 0; i < 200; i++) {
			const pose = { rx: i * 37.3, ry: i * 53.1, rz: i * 71.9 };
			expect(projectFaces(pose, 1e9).map((f) => f.visible)).toEqual(
				faceFrames(pose).map((f) => f.visible)
			);
		}
	});
});
