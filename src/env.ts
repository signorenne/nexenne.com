import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	PUBLIC_WEB3FORMS_ACCESS_KEY: {
		public: true,
		description:
			'Web3Forms access key for the contact form. Optional: without it the form opens the mail client of the visitor.',
		schema: (input) => input
	}
});
