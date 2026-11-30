// "Is there money here?": how the apps of a market charge, from their store pages and breakdowns. Never a revenue guess:
// only facts (paid or in-app purchases, the price range the store shows, the Top Grossing rank, verified revenue).
import { bdOnly, listProducts, productSlug, readMeta, writeMeta } from './public.ts';
import type { Breakdown } from './breakdown.ts';
import type { StoreApp } from '#lib/review-types.ts';
import { estimate, type Estimate } from '#lib/estimate.ts';

export type MoneyApp = { name: string; icon: string; slug: string; page: boolean; charges: 'paid' | 'iap' | 'free' | null; price: string | null; iap: string | null; grossing: { rank: number; genre: string } | null; installs: string | null; revenue: string | null; estimate: Estimate | null; rating: number | null; ratings: number | null; channels: string[] };
export type Money = { apps: MoneyApp[]; charging: number; grossing: number; verified: number; known: number; level: 'strong' | 'some' | 'weak' | 'unknown' };

// apps that are only competitors (no page of their own): their breakdown is made in the background and kept aside
const making = new Set<string>();
async function sideBreakdown(app: StoreApp): Promise<Breakdown | null> {
	const key = `bd-${productSlug(app)}`;
	const b = await readMeta<Breakdown | null>(key, null).catch(() => null);
	if ((!b || Date.now() - Date.parse(b.at) > 14 * 864e5) && !making.has(key)) {
		making.add(key);
		void import('./breakdown.ts')
			.then(({ makeBreakdown }) => makeBreakdown(app))
			.then((x) => writeMeta(key, x))
			.catch(() => null)
			.finally(() => making.delete(key));
	}
	return b;
}

export async function moneyOf(list: StoreApp[]): Promise<Money> {
	// only apps with their own case study get a link (the others are only competitors)
	const pages = new Set((await listProducts().catch(() => [])).map((r) => r.slug));
	const apps = await Promise.all(
		list.map(async (app): Promise<MoneyApp> => {
			const slug = productSlug(app);
			const b = (await bdOnly(slug).catch(() => null)) ?? (await sideBreakdown(app));
			const real = (x?: string | null) => (x && !/free|gratis|gratuit|^\D*0([.,]0+)?\D*$/i.test(x) ? x : null);
			const price = real(b?.pricing.price) ?? real(app.price);
			const iap = b?.pricing.iap ?? null;
			const charges = price ? 'paid' : iap ? 'iap' : b ? (b.pricing.free ? 'free' : null) : null;
			return { name: app.name, icon: app.icon, slug, page: pages.has(slug), charges, price, iap: iap && iap !== 'yes' ? iap : iap ? '' : null, grossing: b?.traction.grossing ?? null, installs: b?.traction.installs ?? null, revenue: b?.revenue?.lines[0] ?? null, estimate: b?.revenue ? null : estimate({ installs: b?.traction.installs, ratings: b?.traction.ratings ?? (app.count || null), price, iap: iap ?? null, grossing: b?.traction.grossing, released: b?.traction.released }), rating: b?.traction.rating ?? (app.rating || null), ratings: b?.traction.ratings ?? (app.count || null), channels: (b?.marketing ?? []).map((m) => m.channel) };
		})
	);
	const known = apps.filter((a) => a.charges).length;
	const charging = apps.filter((a) => a.charges === 'paid' || a.charges === 'iap').length;
	const grossing = apps.filter((a) => a.grossing).length;
	const verified = apps.filter((a) => a.revenue).length;
	const level = !known ? 'unknown' : grossing >= 1 || verified >= 1 ? 'strong' : charging >= Math.ceil(known / 2) ? 'some' : 'weak';
	return { apps, charging, grossing, verified, known, level };
}
