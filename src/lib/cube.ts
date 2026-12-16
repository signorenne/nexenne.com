/**
 * The logo cube's pose over time and its views. faceFrames projects the rest
 * pose orthographically so it can be ordinary elements with a 2D transform
 * (first paint, before the canvas draws); projectFaces gives the perspective
 * view the canvas draws in cube-draw.ts. CSS coordinates: x right, y down, z
 * toward the viewer, who looks down the +z axis.
 */

export interface Pose {
	rx: number;
	ry: number;
	rz: number;
}

export interface FaceFrame {
	/** 2D transform for a face box of any size: translate() in percent and a unit matrix(). */
	transform: string;
	/** Front-facing and wide enough to draw. */
	visible: boolean;
}

type Vec = [number, number, number];

/** Same rest pose as the static, motion-off cube always had. */
export const REST_POSE: Pose = { rx: -22, ry: 34, rz: 0 };

/** Periods, in seconds, of the three rotations. They meet every CYCLE seconds. */
export const PERIODS = { rx: 7.2, ry: 9, rz: 12 } as const;
export const CYCLE = 36;

const EDGE = 0.02;

/** Face centre normal, then in-plane u and v axes, with u x v = n so no logo is ever mirrored. */
const FACES: [Vec, Vec, Vec][] = [
	[
		[0, 0, 1],
		[1, 0, 0],
		[0, 1, 0]
	],
	[
		[0, 0, -1],
		[-1, 0, 0],
		[0, 1, 0]
	],
	[
		[1, 0, 0],
		[0, 0, -1],
		[0, 1, 0]
	],
	[
		[-1, 0, 0],
		[0, 0, 1],
		[0, 1, 0]
	],
	[
		[0, 1, 0],
		[1, 0, 0],
		[0, 0, -1]
	],
	[
		[0, -1, 0],
		[1, 0, 0],
		[0, 0, 1]
	]
];

/** Rows of the rotation matrix for rotateX() rotateY() rotateZ(), as CSS composes them. */
function rotation({ rx, ry, rz }: Pose): [Vec, Vec, Vec] {
	const [cx, cy, cz] = [rx, ry, rz].map((d) => Math.cos((d * Math.PI) / 180));
	const [sx, sy, sz] = [rx, ry, rz].map((d) => Math.sin((d * Math.PI) / 180));
	return [
		[cy * cz, -cy * sz, sy],
		[cx * sz + sx * sy * cz, cx * cz - sx * sy * sz, -sx * cy],
		[sx * sz - cx * sy * cz, sx * cz + cx * sy * sz, cx * cy]
	];
}

function apply([r0, r1, r2]: [Vec, Vec, Vec], [x, y, z]: Vec): Vec {
	return [
		r0[0] * x + r0[1] * y + r0[2] * z,
		r1[0] * x + r1[1] * y + r1[2] * z,
		r2[0] * x + r2[1] * y + r2[2] * z
	];
}

interface Geometry {
	n: Vec;
	matrix: number[];
	visible: boolean;
}

function geometry(pose: Pose): Geometry[] {
	const r = rotation(pose);
	return FACES.map(([n, u, v]) => {
		const [rn, ru, rv] = [apply(r, n), apply(r, u), apply(r, v)];
		return { n: rn, matrix: [ru[0], ru[1], rv[0], rv[1]], visible: rn[2] > EDGE };
	});
}

function fmt(n: number): string {
	return n.toFixed(4);
}

export function faceFrames(pose: Pose): FaceFrame[] {
	return geometry(pose).map(({ n, matrix, visible }) => ({
		transform: `translate(${fmt(n[0] * 50)}%, ${fmt(n[1] * 50)}%) matrix(${[...matrix, 0, 0].map(fmt).join(', ')})`,
		visible
	}));
}

export function poseAt(ms: number, tempo: number): Pose {
	const turn = (period: number) => (360 * ms) / (period * 1000 * tempo);
	return {
		rx: REST_POSE.rx + turn(PERIODS.rx),
		ry: REST_POSE.ry + turn(PERIODS.ry),
		rz: REST_POSE.rz + turn(PERIODS.rz)
	};
}

export interface ProjectedFace {
	/** The face's corners on screen, in cube edges from the centre, y pointing down. */
	corners: [number, number][];
	/** Turned toward the viewer. */
	visible: boolean;
}

/**
 * Perspective projection of the six faces for a viewer on the z axis.
 *
 * @param pose     The cube's rotation.
 * @param distance The viewer's distance from the cube's centre, in cube edges.
 * @return Each face's corners in the order (-u,-v), (+u,-v), (+u,+v), (-u,+v),
 *   which runs clockwise on screen for a visible face (y points down, so its
 *   shoelace area is positive), and whether the face is turned toward the
 *   viewer.
 */
export function projectFaces(pose: Pose, distance: number): ProjectedFace[] {
	const r = rotation(pose);
	return FACES.map(([n, u, v]) => {
		const [rn, ru, rv] = [apply(r, n), apply(r, u), apply(r, v)];
		const centre = rn.map((c) => c / 2);
		const toEye = [-centre[0], -centre[1], distance - centre[2]];
		const facing = (toEye[0] * rn[0] + toEye[1] * rn[1] + toEye[2] * rn[2]) / Math.hypot(...toEye);
		const corners = [
			[-1, -1],
			[1, -1],
			[1, 1],
			[-1, 1]
		].map(([a, b]): [number, number] => {
			const [x, y, z] = [0, 1, 2].map((k) => centre[k] + (a * ru[k] + b * rv[k]) / 2);
			const scale = distance / (distance - z);
			return [x * scale, y * scale];
		});
		return { corners, visible: facing > EDGE };
	});
}
