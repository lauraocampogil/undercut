import { dev } from '$app/environment';
import { error } from '@sveltejs/kit';
import { load as db } from '../app/database/+page.server.ts';
// dev only: the case studies page with the real database, without logging in
export const load = async (e: any) => {
	if (!dev) error(404);
	return { ...(await db({ ...e, locals: { user: null } } as any)), lang: 'es' };
};
