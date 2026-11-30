import { error } from '@sveltejs/kit';
import { startPlan } from '#lib/server/start-plan.ts';
import { langOf } from '#lib/app-i18n.ts';

// "Start this idea": ?idea=YYYY-MM-DD (an idea of the day) or ?slug=…&gap=… (a gap of a case study)
export const load = async ({ url, cookies }) => {
	const idea = url.searchParams.get('idea') ?? undefined;
	const slug = url.searchParams.get('slug') ?? undefined;
	const gap = url.searchParams.get('gap') ?? undefined;
	if (!idea && !(slug && gap)) error(400, 'Choose an idea first.');
	// made once and cached; the first time takes a few seconds (streamed so the page shows at once)
	return { plan: startPlan({ idea, slug, gap }, langOf(cookies)) };
};
