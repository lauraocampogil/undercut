import { dev } from '$app/environment';
import { error, redirect } from '@sveltejs/kit';
import { allWorkspaces, getAccount, loadWorkspace } from '#lib/server/store.ts';
import { inWorkspace } from '#lib/server/context.ts';
import { startSession } from '#lib/server/auth.ts';

// dev only (localhost): sign in as the first account, to check the app end to end. 404 in production.
export const load = async ({ cookies, url }) => {
	if (!dev) error(404);
	const ws = (await allWorkspaces())[0];
	if (!ws) error(404, 'no account');
	await loadWorkspace(ws, true);
	await inWorkspace(ws, () => startSession(cookies, getAccount().email, false));
	redirect(303, url.searchParams.get('next') ?? '/app');
};
