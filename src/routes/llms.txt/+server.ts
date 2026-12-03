import { listProducts } from '#lib/server/public.ts';

// For AI assistants (llms.txt): what Undercut is, in plain words, and where the product pages are.
export const GET = async () => {
	const base = 'https://getundercut.app';
	const rows = (await listProducts().catch(() => [])).slice(0, 200);
	const body = `# Undercut

> Undercut is for people who build apps: why the apps that work, work, and the gap their bad reviews leave. Every 3 days a new app breakdown, every day an idea taken from real 1-2 star reviews, and a marketing plan for your own app based on what works for similar apps.

## What it does
- Breakdowns: one app taken apart every 3 days, with sources: why it works, how it makes money, how it grew, what it does exactly on social media, its brand and what its users hate. In Your app, Undercut adapts the tactics to the member’s own app.
- Ideas: the idea of the day from real bad reviews, and a niche search ("football workout app") that finds the small apps of that niche, the gap nobody fills and whether people pay.
- Your app: a marketing plan for your own product (positioning, 3 channels with tactics, posts, first month), and a free case study when you launch it on Undercut.

## Who it is for
Indie hackers and solo founders who want to know what to build and how to market it.

## Access and pricing
Undercut opens in rounds: join the waitlist, the next people in line get their access when the doors open. 49 EUR per month.

## Links
- Home: ${base}/
- Blog (breakdowns, weekly App Store report, revenue by niche): ${base}/blog
- Waitlist and beta: ${base}/waitlist
- Privacy: ${base}/privacy

## Product pages
${rows.map((r) => `- [${r.app.name}: case study](${base}/p/${r.slug})`).join('\n')}
`;
	return new Response(body, { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'max-age=3600' } });
};
