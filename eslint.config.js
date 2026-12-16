import js from '@eslint/js';
import ts from '@typescript-eslint/eslint-plugin';
import tsParser from '@typescript-eslint/parser';
import svelte from 'eslint-plugin-svelte';
import svelteParser from 'svelte-eslint-parser';
import prettier from 'eslint-config-prettier';
import globals from 'globals';

const browserAndNodeGlobals = {
	...globals.browser,
	...globals.node,
	...globals.es2024
};

export default [
	js.configs.recommended,
	{
		files: ['**/*.{js,ts,mjs,cjs}'],
		languageOptions: {
			parser: tsParser,
			ecmaVersion: 'latest',
			sourceType: 'module',
			globals: browserAndNodeGlobals
		},
		plugins: { '@typescript-eslint': ts },
		rules: {
			...ts.configs.recommended.rules,
			'@typescript-eslint/no-unused-vars': [
				'warn',
				{ argsIgnorePattern: '^_', varsIgnorePattern: '^_' }
			],
			'@typescript-eslint/no-explicit-any': 'warn',
			'no-empty': ['error', { allowEmptyCatch: true }],
			'no-useless-assignment': 'off',
			'no-unused-vars': 'off',
			'no-undef': 'off'
		}
	},
	...svelte.configs.recommended,
	{
		files: ['**/*.svelte'],
		languageOptions: {
			parser: svelteParser,
			parserOptions: {
				parser: tsParser,
				extraFileExtensions: ['.svelte'],
				svelteConfig: { compilerOptions: { runes: true } }
			},
			globals: browserAndNodeGlobals
		},
		plugins: { '@typescript-eslint': ts },
		rules: {
			'@typescript-eslint/no-unused-vars': [
				'warn',
				{ argsIgnorePattern: '^_', varsIgnorePattern: '^_' }
			],
			'no-empty': ['error', { allowEmptyCatch: true }],
			'no-useless-assignment': 'off',
			'no-unused-vars': 'off',
			'no-undef': 'off',
			'no-self-assign': 'error',
			'svelte/no-at-html-tags': 'off',
			'svelte/valid-compile': 'error'
		}
	},
	{
		files: ['src/**/*.ts', 'src/**/*.svelte'],
		languageOptions: {
			parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname }
		}
	},
	{
		files: ['src/**/*.ts', 'src/**/*.svelte'],
		ignores: [
			'src/**/*.server.ts',
			'src/**/+server.ts',
			'src/**/*.test.ts',
			'src/test/**',
			'src/lib/i18n/**'
		],
		rules: {
			'no-restricted-imports': [
				'error',
				{
					patterns: [
						{
							regex: '^(#lib|\\$lib|\\.{1,2})(/.*)?/i18n/(en|it|dict)(\\.ts)?$',
							message:
								'Client code loads one language through loadLang and reads copy with t or translate (docs/features-and-integrations.org).'
						}
					]
				}
			]
		}
	},
	prettier,
	{
		ignores: ['build/', '.svelte-kit/', 'node_modules/', 'static/', 'content/']
	}
];
