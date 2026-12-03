import { articles, week, weekDays } from '#lib/server/blog.ts';

// The blog's RSS feed: breakdowns and weekly reports, newest first.
const x = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
export const GET = async () => {
	const base = 'https://getundercut.app';
	const posts = (await articles()).map((p) => ({ title: `How ${p.name} makes money`, link: `${base}/blog/${p.slug}`, date: p.at, desc: p.thesis || p.summary }));
	const weeks = (await Promise.all((await weekDays()).slice(0, 10).map(week))).filter((w) => w !== null).map((w) => ({ title: `Fastest-growing apps on the App Store: week of ${w!.day}`, link: `${base}/blog/week/${w!.day}`, date: `${w!.day}T09:00:00Z`, desc: w!.rising.slice(0, 3).map((r) => r.name).join(', ') }));
	const items = [...posts, ...weeks].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30);
	const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>Undercut blog</title><link>${base}/blog</link><description>App breakdowns, App Store trends and niches.</description>${items.map((i) => `<item><title>${x(i.title)}</title><link>${i.link}</link><guid>${i.link}</guid><pubDate>${new Date(i.date).toUTCString()}</pubDate><description>${x(i.desc)}</description></item>`).join('')}</channel></rss>`;
	return new Response(xml, { headers: { 'content-type': 'application/rss+xml; charset=utf-8', 'cache-control': 'max-age=3600' } });
};
