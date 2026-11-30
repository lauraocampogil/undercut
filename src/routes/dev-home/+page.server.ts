import { dev } from '$app/environment';
import { error } from '@sveltejs/kit';
import { getProduct, listProducts } from '#lib/server/public.ts';
import { wants } from '#lib/server/report.ts';
import { switches } from '#lib/server/impact.ts';
import { ideaIfReady } from '#lib/server/idea-of-day.ts';

// dev only: the Home with real database products, to check the design without signing in
export const load = async ({ url }) => {
	if (!dev) error(404);
	const empty = url.searchParams.has('empty');
	const cards = [];
	for (const slug of empty ? [] : ['notion', 'spotify', 'duolingo', 'todoist']) {
		const p = await getProduct(slug);
		if (!p) continue;
		const a = p.analysis;
		const list = wants(a).list.filter((i) => i.kind !== 'reliability');
		const sw = switches(a);
		const j = list.find((i) => i.jump);
		cards.push({ id: slug, slug, gaps: 0, market: '', name: a.main.app.name, icon: a.main.app.icon, watching: slug === 'notion', createdAt: '', rivals: a.competitors.map((c) => ({ name: c.app.name, icon: c.app.icon })), top: list.slice(0, 4).map((i) => ({ id: i.id, label: i.label, kind: i.kind, n: i.n, low: i.low ?? null })), jump: j ? { label: j.label, version: j.jump!.version } : null, lost: sw.lost[0] ? { n: sw.lost.reduce((s, x) => s + x.n, 0), to: sw.lost[0].name } : null, won: sw.won[0] ? { n: sw.won.reduce((s, x) => s + x.n, 0), from: sw.won[0].name } : null });
	}
	const examples = empty ? [{ slug: 'notion', name: 'Notion', icon: cards[0]?.icon ?? '' }] : [];
	const recent = (await listProducts()).filter((r) => r.app.icon && (r.bd?.ratings ?? 0) > 0 && (r.bd?.ratings ?? 0) <= 100_000).slice(0, 4).map((r) => ({ slug: r.slug, name: r.app.name, icon: r.app.icon, genre: r.app.genre, installs: r.bd?.installs ?? null, model: r.bd?.model ?? null, founder: Boolean(r.founder) }));
	return { recent, idea: await ideaIfReady(), lang: 'es', cards, examples, overview: { products: cards.length, following: 1, reviews: 2400, asks: 40 }, followed: [], asks: [], forYou: [], pulse: [], hello: { name: 'Laura', date: new Date().toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' }) }, prefill: '', left: 10, full: true, limit: 10, analyses: [] };
};
