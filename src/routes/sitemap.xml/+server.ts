import { listProducts } from '#lib/server/public.ts';
import { articles, niches, weekDays } from '#lib/server/blog.ts';

// Every public product page, so search engines find "what users hate about X".
export const GET = async () => {
	const base = 'https://getundercut.app';
	const rows = await listProducts().catch(() => []);
	const [posts, days, nic] = await Promise.all([articles().catch(() => []), weekDays().catch(() => [] as string[]), niches().catch(() => ({ at: null, list: [] }))]);
	const today = new Date().toISOString().slice(0, 10);
	const urls = [
		{ loc: `${base}/`, mod: new Date().toISOString().slice(0, 10) },
		{ loc: `${base}/launches`, mod: new Date().toISOString().slice(0, 10) },
		// the blog in its 3 languages (/blog, /fr/blog, /es/blog)
		...['/blog', '/fr/blog', '/es/blog'].flatMap((b) => [
			{ loc: `${base}${b}`, mod: today },
			...posts.map((p) => ({ loc: `${base}${b}/${p.slug}`, mod: p.at.slice(0, 10) })),
			...days.map((d) => ({ loc: `${base}${b}/week/${d}`, mod: d })),
			...nic.list.map((n) => ({ loc: `${base}${b}/niche/${n.slug}`, mod: (nic.at ?? today).slice(0, 10) }))
		]),
		{ loc: `${base}/privacy` },
		{ loc: `${base}/terms` },
		...rows.map((r) => ({ loc: `${base}/p/${r.slug}`, mod: r.updatedAt.slice(0, 10) }))
	];
	const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${u.loc}</loc>${u.mod ? `<lastmod>${u.mod}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>`;
	return new Response(xml, { headers: { 'content-type': 'application/xml', 'cache-control': 'max-age=3600' } });
};
