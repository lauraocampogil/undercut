// Route param matchers (SvelteKit 3: one `params` export made with defineParams).
// blang = the blog's other languages: /fr/blog and /es/blog (English is /blog).
import { defineParams } from '@sveltejs/kit/params';

export const params = defineParams({
	blang: (p: string) => (p === 'fr' || p === 'es' ? p : undefined)
});
