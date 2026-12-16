import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

const r = (p: string) => fileURLToPath(new URL(p, import.meta.url));

// Unit tests run outside SvelteKit, so the `$app/*` virtual modules are mapped
// to local stubs here; `#lib` resolves through the imports field of package.json.
export default defineConfig({
	resolve: {
		alias: {
			'$app/paths': r('./src/test/stubs/app-paths.ts'),
			'$app/navigation': r('./src/test/stubs/app-navigation.ts'),
			'$app/env': r('./src/test/stubs/app-env.ts')
		}
	},
	define: {
		// Provided by vite.config.ts at build time; stubbed for tests.
		__APP_VERSION__: '"test"',
		__GIT_COMMIT_HASH__: '""',
		__GIT_COMMIT_DATE__: '""',
		__BASE_PATH__: '""'
	},
	test: {
		environment: 'node',
		include: ['src/**/*.{test,spec}.ts'],
		setupFiles: ['src/test/setup.ts'],
		clearMocks: true
	}
});
