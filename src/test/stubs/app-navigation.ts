// Stub of SvelteKit's $app/navigation for unit tests. `goto` records its calls
// so tests can assert navigation targets without a real router.
export const goto: ((url: string | URL, opts?: unknown) => Promise<void>) & {
	calls: Array<string | URL>;
} = Object.assign(
	(url: string | URL) => {
		goto.calls.push(url);
		return Promise.resolve();
	},
	{ calls: [] as Array<string | URL> }
);

export function invalidateAll(): Promise<void> {
	return Promise.resolve();
}

// `invalidate` records the dependencies it was given, like `goto` its targets.
export const invalidate: ((resource: string) => Promise<void>) & { calls: string[] } =
	Object.assign(
		(resource: string) => {
			invalidate.calls.push(resource);
			return Promise.resolve();
		},
		{ calls: [] as string[] }
	);
