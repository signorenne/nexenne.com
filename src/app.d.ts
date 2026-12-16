import type { PostMeta, WorkMeta } from '#lib/content/types.ts';

declare global {
	namespace App {
		interface PageData {
			post?: PostMeta;
			caseStudy?: WorkMeta;
			tag?: { name: string; slug: string; posts: { slug: string; title: string }[] };
		}
	}

	// Build-time values injected by Vite (see vite.config.ts).
	// Version from the latest git tag; commit hash + date from the last commit.
	const __APP_VERSION__: string;
	const __GIT_COMMIT_HASH__: string;
	const __GIT_COMMIT_DATE__: string;
	// The configured base path, absolute and the same for every page ('' at a domain root).
	const __BASE_PATH__: string;

	interface Window {
		__nexenneBootTweaks?: {
			theme: string;
			accent: string;
			font: string;
			hero: string;
			density: string;
			motion: boolean;
			resizeHud: boolean;
			nav: string;
			workCard: string;
		};
	}
}

export {};
