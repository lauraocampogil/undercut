import { json } from '@sveltejs/kit';
import { ownerOf, readJob } from '#lib/server/scan-jobs.ts';

/** The steps a running analysis has reached (polled by the scan screen). */
export const GET = async ({ url, locals }) => {
	const j = readJob(url.searchParams.get('id') ?? '', ownerOf(locals));
	if (!j) return json({ error: 'gone' }, { status: 404 });
	return json({ events: j.events, done: j.done ?? null, error: j.error ?? null }, { headers: { 'cache-control': 'no-store' } });
};
