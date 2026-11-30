// The one number of Undercut: the share of happy users (4-5★ among the recent store reviews read), and the two rankings
// made from it: the most loved products, and the ones with the most complaints (where the ideas are).
// The week's movement comes from a snapshot of the ranks taken on the first visit of each week (Monday, UTC).
import { listProducts, readMeta, writeMeta, MIN_REVIEWS } from './public.ts';
import type { DbRow } from '#lib/review-types.ts';

/** 4-5★ share of the store reviews read (null when there are too few to say). */
export const happyOf = (r: Pick<DbRow, 'stats'>) => (r.stats.reviews >= MIN_REVIEWS && r.stats.complaintRate != null ? 100 - r.stats.complaintRate : null);

/** Monday of this week, as YYYY-MM-DD (UTC). */
const weekOf = (d = new Date()) => {
	const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
	x.setUTCDate(x.getUTCDate() - ((x.getUTCDay() + 6) % 7));
	return x.toISOString().slice(0, 10);
};

type Snapshot = { week: string; now: Record<string, number>; prev: Record<string, number> };
let memo: { at: number; v: Awaited<ReturnType<typeof build>> } | null = null;

async function build() {
	const rows = (await listProducts()).filter((r) => r.app?.icon && happyOf(r) != null);
	const loved = [...rows].sort((x, y) => happyOf(y)! - happyOf(x)! || y.stats.reviews - x.stats.reviews);
	const ranks = Object.fromEntries(loved.map((r, i) => [r.slug, i + 1]));
	// the first visit of a new week keeps last week's ranks, to show who moved
	let snap = await readMeta<Snapshot | null>('ranks', null).catch(() => null);
	const week = weekOf();
	if (!snap || snap.week !== week) {
		snap = { week, prev: snap?.now ?? {}, now: ranks };
		await writeMeta('ranks', snap).catch(() => null);
	}
	const prev = snap.prev;
	const view = (r: DbRow, rank: number) => ({
		slug: r.slug,
		name: r.app.name,
		icon: r.app.icon,
		genre: r.app.genre,
		happy: happyOf(r)!,
		reviews: r.stats.reviews,
		rating: r.app.rating || null,
		verified: Boolean(r.verified),
		rank,
		move: prev[r.slug] ? prev[r.slug] - rank : null, // + = went up
		top: r.stats.topComplaint?.label ?? null
	});
	return {
		total: rows.length,
		hasMoves: Object.keys(prev).length > 0,
		loved: loved.map((r, i) => view(r, i + 1)),
		complained: [...loved].reverse().map((r) => view(r, ranks[r.slug]))
	};
}

/** Both rankings (cached 5 minutes, like the product list). */
export async function board() {
	if (memo && Date.now() - memo.at < 5 * 60_000) return memo.v;
	const v = await build();
	memo = { at: Date.now(), v };
	return v;
}
export type BoardRow = Awaited<ReturnType<typeof board>>['loved'][number];

/** One product's place: rank, total and movement (null when it isn't ranked yet). */
export async function placeOf(slug: string) {
	const b = await board();
	const r = b.loved.find((x) => x.slug === slug);
	return r ? { rank: r.rank, total: b.total, move: r.move, happy: r.happy } : null;
}
