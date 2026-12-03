import { articles, week, weekDays } from '#lib/server/blog.ts';
import { T, blogBase, SITE, type BLang } from '#lib/blog-i18n.ts';

// The blog's RSS feed (per language): breakdowns and weekly reports, newest first.
const x = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
export const GET = async ({ params }) => {
	const lang = (params.lang ?? 'en') as BLang;
	const t = T[lang];
	const base = `${SITE}${blogBase(lang)}`;
	const posts = (await articles(lang)).map((p) => ({ title: t.makesMoney(p.name), link: `${base}/${p.slug}`, date: p.at, desc: p.thesis || p.summary }));
	const weeks = (await Promise.all((await weekDays()).slice(0, 10).map(week))).filter((w) => w !== null).map((w) => ({ title: t.weekTitle(w!.day), link: `${base}/week/${w!.day}`, date: `${w!.day}T09:00:00Z`, desc: w!.rising.slice(0, 3).map((r) => r.name).join(', ') }));
	const items = [...posts, ...weeks].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30);
	const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>Undercut blog</title><link>${base}</link><language>${lang}</language><description>${x(t.desc)}</description>${items.map((i) => `<item><title>${x(i.title)}</title><link>${i.link}</link><guid>${i.link}</guid><pubDate>${new Date(i.date).toUTCString()}</pubDate><description>${x(i.desc)}</description></item>`).join('')}</channel></rss>`;
	return new Response(xml, { headers: { 'content-type': 'application/rss+xml; charset=utf-8', 'cache-control': 'max-age=3600' } });
};
