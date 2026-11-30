// The breakdown of a product, like a case study: traction, revenue, marketing, tools, how it looks.
// Only real, public facts: what the stores and the product's own website show, and revenue only when it is verified
// (TrustMRR) — never an estimate made up from downloads × price. Cached on the product page, refreshed weekly.
import gplay from 'google-play-scraper';
import { officialDomain, storeScreens } from './reviewdb.ts';
import { grossingRank } from './appstore.ts';
import type { StoreApp } from '#lib/review-types.ts';

export type Breakdown = {
	at: string;
	domain: string | null;
	revenue: { kind: 'verified'; source: 'TrustMRR'; url: string; lines: string[] } | null;
	traction: { installs: string | null; ratings: number | null; rating: number | null; grossing: { rank: number; genre: string } | null; grossingAll: number | null; released: string | null };
	pricing: { free: boolean; iap: string | null; price: string | null; page: string | null };
	marketing: { channel: string; url: string }[];
	tools: { name: string; kind: string }[];
	screens: string[];
	site: { title: string; description: string } | null;
	brand?: { colors: string[]; fonts: string[]; headline: string | null; cta: string | null; image: string | null } | null;
};

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36';
const get = (url: string, ms = 9000) => fetch(url, { signal: AbortSignal.timeout(ms), redirect: 'follow', headers: { 'user-agent': UA, accept: 'text/html,*/*' } });

// what a website's code says about the tools it runs on (like Wappalyzer, on the homepage only)
const TOOLS: [string, string, RegExp][] = [
	['Stripe', 'Payments', /js\.stripe\.com|stripe\.com\/v3/i],
	['Paddle', 'Payments', /paddle\.com\/paddle|cdn\.paddle\.com/i],
	['Lemon Squeezy', 'Payments', /lemonsqueezy\.com/i],
	['RevenueCat', 'Payments', /revenuecat/i],
	['Shopify', 'Website', /cdn\.shopify\.com|myshopify\.com/i],
	['Webflow', 'Website', /webflow\.(com|io)|wf-page|data-wf-site/i],
	['Framer', 'Website', /framer(usercontent)?\.com|framer-motion|__framer/i],
	['WordPress', 'Website', /wp-content|wp-includes/i],
	['Wix', 'Website', /static\.wixstatic\.com|wix\.com\b/i],
	['Squarespace', 'Website', /squarespace\.com|static1\.squarespace/i],
	['Next.js', 'Website', /__NEXT_DATA__|\/_next\/static/i],
	['Nuxt', 'Website', /__NUXT__|\/_nuxt\//i],
	['SvelteKit', 'Website', /__sveltekit|\/_app\/immutable/i],
	['Gatsby', 'Website', /___gatsby/i],
	['Vercel', 'Hosting', /vercel(-insights|\.app|\/analytics)|_vercel\//i],
	['Netlify', 'Hosting', /netlify/i],
	['Cloudflare', 'Hosting', /cdn-cgi\/|cloudflareinsights/i],
	['Google Analytics', 'Analytics', /googletagmanager\.com\/gtag|google-analytics\.com|gtag\(/i],
	['Google Tag Manager', 'Analytics', /googletagmanager\.com\/gtm/i],
	['Plausible', 'Analytics', /plausible\.io/i],
	['PostHog', 'Analytics', /posthog/i],
	['Mixpanel', 'Analytics', /mixpanel/i],
	['Amplitude', 'Analytics', /amplitude\.com|cdn\.amplitude/i],
	['Segment', 'Analytics', /cdn\.segment\.com|segment\.io/i],
	['Hotjar', 'Analytics', /hotjar/i],
	['Microsoft Clarity', 'Analytics', /clarity\.ms/i],
	['Meta Pixel', 'Ads', /connect\.facebook\.net|fbq\(/i],
	['TikTok Pixel', 'Ads', /analytics\.tiktok\.com|ttq\./i],
	['Google Ads', 'Ads', /googleadservices|AW-\d{6,}/i],
	['LinkedIn Insight', 'Ads', /snap\.licdn\.com/i],
	['Reddit Pixel', 'Ads', /redditstatic\.com\/ads|rdt\(/i],
	['X Pixel', 'Ads', /static\.ads-twitter\.com|twq\(/i],
	['Intercom', 'Support', /intercom(cdn)?\.(io|com)|widget\.intercom/i],
	['Crisp', 'Support', /crisp\.chat/i],
	['Zendesk', 'Support', /zdassets|zendesk/i],
	['HubSpot', 'Marketing', /js\.hs-scripts|hubspot/i],
	['Mailchimp', 'Email', /mailchimp|list-manage\.com/i],
	['ConvertKit', 'Email', /convertkit|kit\.com\/forms/i],
	['Beehiiv', 'Email', /beehiiv/i],
	['Klaviyo', 'Email', /klaviyo/i],
	['Customer.io', 'Email', /customer\.io|customerioforms/i],
	['Loops', 'Email', /loops\.so/i],
	['Sentry', 'Dev', /sentry(-cdn)?\.io|browser\.sentry/i],
	['Firebase', 'Dev', /firebase(app)?\.(com|io)|gstatic\.com\/firebasejs/i],
	['Supabase', 'Dev', /supabase\.co/i],
	['Rewardful', 'Marketing', /rewardful/i],
	['Tolt', 'Marketing', /tolt\.io/i],
	['Product Hunt badge', 'Marketing', /producthunt\.com\/widgets|api\.producthunt\.com\/widgets/i]
];
// where it talks to people (links on its own homepage)
const SOCIAL: [string, RegExp][] = [
	['X', /https?:\/\/(www\.)?(twitter|x)\.com\/(?!intent|share|home)[A-Za-z0-9_]{2,}/i],
	['Instagram', /https?:\/\/(www\.)?instagram\.com\/[A-Za-z0-9_.]{2,}/i],
	['TikTok', /https?:\/\/(www\.)?tiktok\.com\/@[A-Za-z0-9_.]{2,}/i],
	['YouTube', /https?:\/\/(www\.)?youtube\.com\/(@|c\/|channel\/|user\/)[A-Za-z0-9_\-]{2,}/i],
	['LinkedIn', /https?:\/\/(www\.)?linkedin\.com\/company\/[A-Za-z0-9_\-]{2,}/i],
	['Facebook', /https?:\/\/(www\.)?facebook\.com\/(?!sharer|share|dialog|tr\b)[A-Za-z0-9_.\-]{2,}/i],
	['Discord', /https?:\/\/(www\.)?(discord\.gg|discord\.com\/invite)\/[A-Za-z0-9]{2,}/i],
	['Reddit', /https?:\/\/(www\.)?reddit\.com\/r\/[A-Za-z0-9_]{2,}/i],
	['Pinterest', /https?:\/\/(www\.)?pinterest\.[a-z.]+\/[A-Za-z0-9_]{2,}/i],
	['Threads', /https?:\/\/(www\.)?threads\.net\/@[A-Za-z0-9_.]{2,}/i]
];

async function website(domain: string) {
	let html = '';
	let url = `https://${domain}`;
	for (const u of [`https://${domain}`, `https://www.${domain}`]) {
		try {
			const r = await get(u);
			if (r.ok) {
				html = (await r.text()).slice(0, 1_500_000);
				url = r.url || u;
				break;
			}
		} catch {
			/* next */
		}
	}
	if (!html) return null;
	const ent = (x: string) => x.replace(/&#x27;|&#39;|&rsquo;/g, '’').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
	const meta = (name: string) => ent(html.match(new RegExp(`<meta[^>]+(?:name|property)=["']${name}["'][^>]*content=["']([^"']{1,300})`, 'i'))?.[1] ?? '');
	const title = (html.match(/<title[^>]*>([^<]{1,200})<\/title>/i)?.[1] ?? '').trim();
	const tools = TOOLS.filter(([, , re]) => re.test(html)).map(([name, kind]) => ({ name, kind }));
	const marketing: { channel: string; url: string }[] = [];
	for (const [channel, re] of SOCIAL) {
		const m = html.match(new RegExp(re.source, 'gi'))?.[0];
		if (m) marketing.push({ channel, url: m.replace(/["'<>].*$/, '') });
	}
	const abs = (href: string) => {
		try {
			return new URL(href, url).toString();
		} catch {
			return '';
		}
	};
	const link = (re: RegExp) => {
		const m = [...html.matchAll(/<a[^>]+href=["']([^"'#]+)["'][^>]*>([\s\S]{0,120}?)<\/a>/gi)].find((x) => re.test(x[1]) || re.test(x[2].replace(/<[^>]+>/g, '')));
		return m ? abs(m[1]) : null;
	};
	const blog = link(/\/blog\b|\bblog\b/i);
	if (blog) marketing.push({ channel: 'Blog / SEO', url: blog });
	const affiliate = link(/affiliat|partners?\b|referral/i);
	if (affiliate) marketing.push({ channel: 'Affiliates', url: affiliate });
	const news = /newsletter|subscribe/i.test(html) && /type=["']email["']/i.test(html);
	if (news) marketing.push({ channel: 'Newsletter', url });
	return { site: { title: (meta('og:title') || title).slice(0, 140), description: (meta('og:description') || meta('description')).slice(0, 300) }, tools, marketing, pricingPage: link(/\/pricing\b|\/plans?\b|pricing|precios|tarifs/i), brand: brandOf(html, meta, abs) };
}

// the brand as the homepage shows it: its colors, its fonts, its headline and main button, its share image
const GREY = /^#(?:([0-9a-f])\1\1|([0-9a-f]{2})\2\2)$/i;
function brandOf(html: string, meta: (n: string) => string, abs: (h: string) => string) {
	const strip = (x: string) => x.replace(/<[^>]+>/g, ' ').replace(/&nbsp;|&#160;/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&rsquo;/g, '’').replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
	const colors = new Map<string, number>();
	const theme = meta('theme-color');
	if (/^#[0-9a-f]{6}$/i.test(theme)) colors.set(theme.toLowerCase(), 50);
	for (const m of html.matchAll(/#([0-9a-f]{6})\b/gi)) {
		const c = `#${m[1].toLowerCase()}`;
		if (!GREY.test(c)) colors.set(c, (colors.get(c) ?? 0) + 1);
	}
	const fonts = new Set<string>();
	for (const m of html.matchAll(/fonts\.googleapis\.com\/css2?\?([^"'\s>]+)/gi)) for (const f of m[1].matchAll(/family=([^&:;]+)/g)) fonts.add(decodeURIComponent(f[1].replace(/\+/g, ' ')));
	for (const m of html.matchAll(/font-family\s*:\s*["']?([A-Za-z][A-Za-z0-9 \-]{2,30})/gi)) {
		const f = m[1].trim();
		if (!/^(inherit|initial|var|system-ui|sans-serif|serif|monospace|-apple-system|ui-|Arial|Helvetica|Times)/i.test(f)) fonts.add(f);
	}
	// "soinsansneue-bold" and "soinsansneue-medium" are one font: "Soinsansneue"
	const clean = cleanFonts([...fonts]);
	fonts.clear();
	for (const f of clean) if (f.length > 2) fonts.add(f);
	const h1 = html.match(/<h1[^>]*>([\s\S]{1,400}?)<\/h1>/i)?.[1];
	const cta = [...html.matchAll(/<(?:a|button)[^>]*class=["'][^"']*(?:btn|button|cta)[^"']*["'][^>]*>([\s\S]{1,120}?)<\/(?:a|button)>/gi)].map((m) => strip(m[1])).find((t) => t.length >= 3 && t.length <= 40) ?? null;
	const image = meta('og:image');
	return {
		colors: [...colors.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([c]) => c),
		fonts: [...fonts].slice(0, 3),
		headline: h1 ? strip(h1).slice(0, 160) || null : null,
		cta,
		image: image ? abs(image) || null : null
	};
}

/** "soinsansneue-bold" and "soinsansneue-medium" are one font, shown as "Soinsansneue". */
export const cleanFonts = (list: string[]) => [...new Set(list.map((f) => f.replace(/[-_ ]?(thin|extralight|light|regular|book|medium|semibold|demibold|bold|extrabold|heavy|black|italic|variable|vf)$/i, '').replace(/[-_]+/g, ' ').trim().replace(/\b\w/g, (c) => c.toUpperCase())).filter((f) => f.length > 2))].slice(0, 3);

/** Verified revenue, only when the product has a public TrustMRR page whose website is this product's domain. */
async function trustmrr(name: string, domain: string | null): Promise<Breakdown['revenue']> {
	if (!domain) return null;
	const slugs = [...new Set([name, domain.split('.')[0]].map((x) => x.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')))].filter(Boolean);
	for (const slug of slugs) {
		try {
			const r = await get(`https://trustmrr.com/startup/${slug}.md`, 7000);
			if (!r.ok) continue;
			const md = (await r.text()).slice(0, 60_000);
			if (!md.toLowerCase().includes(domain.toLowerCase())) continue; // another startup with the same name
			const lines = md
				.split('\n')
				.map((l) => l.replace(/[*_`#>|]/g, '').trim())
				.filter((l) => /(mrr|revenue|ingresos|growth)/i.test(l) && /\$\s?[\d.,]+\s?[kKmM]?/.test(l) && l.length < 140)
				.slice(0, 4);
			if (lines.length) return { kind: 'verified', source: 'TrustMRR', url: `https://trustmrr.com/startup/${slug}`, lines };
		} catch {
			/* next */
		}
	}
	return null;
}

async function play(appId?: string) {
	if (!appId) return null;
	try {
		return (await (gplay as any).app({ appId, country: 'us', lang: 'en' })) as { installs?: string; ratings?: number; score?: number; offersIAP?: boolean; IAPRange?: string; free?: boolean; priceText?: string; released?: string };
	} catch {
		return null;
	}
}

export async function makeBreakdown(app: StoreApp): Promise<Breakdown> {
	const domain = await officialDomain(app).catch(() => null);
	const [site, p, rev, grossing, grossingAll, screens] = await Promise.all([
		domain ? website(domain).catch(() => null) : null,
		play(app.playId),
		trustmrr(app.name, domain),
		app.iosId && app.genreId ? grossingRank(app.iosId, app.genreId).catch(() => null) : null,
		app.iosId ? grossingRank(app.iosId).catch(() => null) : null,
		storeScreens(app).catch(() => [])
	]);
	return {
		at: new Date().toISOString(),
		domain,
		revenue: rev,
		traction: {
			installs: p?.installs ?? null,
			ratings: (app.count || 0) + (p?.ratings ?? 0) || null,
			rating: app.rating || (p?.score ? +p.score.toFixed(2) : null),
			grossing: grossing ? { rank: grossing, genre: app.genre } : null,
			grossingAll,
			released: p?.released ?? null
		},
		pricing: { free: p ? Boolean(p.free) : !app.price || /free|0/i.test(app.price), iap: p?.offersIAP ? (p.IAPRange ?? 'yes') : null, price: [p?.priceText, app.price].find((x) => x && !/free|gratis|^\D*0([.,]0+)?\D*$/i.test(x)) ?? null, page: site?.pricingPage ?? null },
		marketing: site?.marketing ?? [],
		tools: site?.tools ?? [],
		screens: screens.slice(0, 8),
		site: site?.site ?? null,
		brand: site?.brand ?? null
	};
}
