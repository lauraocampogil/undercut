// The daily YouTube video, for the GitHub Action that renders it (tools/video/make.mjs).
// Protected by VIDEO_KEY (header x-video-key). Returns the script, one HTML slide per scene and the thumbnail.
import { error, json } from '@sveltejs/kit';
import { timingSafeEqual } from 'node:crypto';
import { videoPlan, sceneHtml, thumbHtml } from '#lib/server/video.ts';
import { fonts } from '#lib/server/social.ts';

const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export const GET = async ({ request, url }: { request: Request; url: URL }) => {
	const key = process.env.VIDEO_KEY ?? '';
	if (!key || !same(request.headers.get('x-video-key') ?? '', key)) error(401);
	const plan = await videoPlan(url.searchParams.get('day') ?? undefined);
	if (!plan) return new Response(null, { status: 204 }); // no new breakdown today: no video
	const font = fonts();
	return json({ ...plan, slides: plan.scenes.map((s, i) => sceneHtml(s, plan, i, font)), thumbnail: thumbHtml(plan, font) });
};
