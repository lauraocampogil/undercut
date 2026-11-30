import { dev } from '$app/environment';
import { error } from '@sveltejs/kit';
import { listAnalyses } from '#lib/server/reviewdb.ts';
import { allWorkspaces, loadWorkspace } from '#lib/server/store.ts';
import { inWorkspace } from '#lib/server/context.ts';
import { load as one } from '../app/analyses/[id]/+page.server.ts';
// dev only: an analysis page without logging in (?id=…, or the latest one; ?idea picks the latest market search)
export const load = async (e: any) => {
	if (!dev) error(404);
	const wss = await allWorkspaces().catch(() => [] as string[]);
	for (const ws of wss) {
		await loadWorkspace(ws, true);
		const found = await inWorkspace(ws, () => listAnalyses().length > 0);
		if (found) return inWorkspace(ws, () => run(e));
	}
	return run(e);
};
async function run(e: any) {
	const all = listAnalyses();
	const id = e.url.searchParams.get('id') ?? (e.url.searchParams.has('idea') ? all.find((a) => a.intent === 'idea') : all[0])?.id;
	if (!id) error(404, 'no analysis');
	return { ...(await one({ ...e, params: { id } })), lang: 'es' };
}
