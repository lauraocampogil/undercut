// Launches (like Product Hunt, for small apps): a founder launches their app on a day they choose, with its case study
// and their story. Members vote (one vote per account) and leave feedback; the founder gets an email for each comment.
// The week's ranking: the launches of the last 7 days that are live, by votes.
// Stored as small shared documents: the list (`launches`) and one document of comments per launch (`lc-<slug>`).
// Writes go one after another (a simple queue), so two votes at the same moment never overwrite each other.
import { cardsOf, readMeta, writeMeta } from './public.ts';
import { getAccount, getBilling, loadWorkspace } from './store.ts';
import { inWorkspace } from './context.ts';
import { isAdmin } from './beta.ts';
import { dbOn } from './db.ts';

// Launching is free (the case study and the story). The weekly ranking, the votes, the feedback and the launch kit
// are for members: only a member's launch goes into the ranking.
const memo = new Map<string, { at: number; v: boolean }>();
export async function isMemberWs(ws: string | null | undefined): Promise<boolean> {
	if (!ws) return false;
	if (!dbOn()) return true;
	const hit = memo.get(ws);
	if (hit && Date.now() - hit.at < 5 * 60_000) return hit.v;
	let v = false;
	try {
		await loadWorkspace(ws);
		v = await inWorkspace(ws, () => {
			const a = getAccount();
			return getBilling().plan !== 'trial' || Boolean(a.beta) || Boolean(a.freeUntil && Date.now() < Date.parse(a.freeUntil)) || isAdmin(a.email);
		});
	} catch {
		v = false;
	}
	memo.set(ws, { at: Date.now(), v });
	return v;
}

type Launch = { slug: string; at: string; day?: string; votes: string[]; ws?: string };
export type Comment = { id: string; at: string; by: string; name: string; text: string; reply?: { at: string; text: string } };
const KEY = 'launches';
const WEEK = 7 * 864e5;
export const today = () => new Date().toISOString().slice(0, 10);
const dayOf = (l: Launch) => l.day ?? l.at.slice(0, 10);
const live = (l: Launch) => dayOf(l) <= today();

let queue: Promise<unknown> = Promise.resolve();
function serial<T>(job: () => Promise<T>): Promise<T> {
	const run = queue.then(job, job);
	queue = run.catch(() => null);
	return run;
}

const all = () => readMeta<Launch[]>(KEY, []).catch(() => [] as Launch[]);
export const commentsOf = (slug: string) => readMeta<Comment[]>(`lc-${slug}`, []).catch(() => [] as Comment[]);

/** Launch (or move the launch day of) an app. Its first launch is kept: editing a story never relaunches it. */
export function launch(slug: string, day?: string, ws?: string) {
	return serial(async () => {
		const list = await all();
		const d = day && /^\d{4}-\d{2}-\d{2}$/.test(day) && day >= today() ? day : today();
		const old = list.find((l) => l.slug === slug);
		if (old) {
			// the day can move only while the launch hasn't happened yet
			if (!live(old)) old.day = d;
			if (ws) old.ws = ws;
			await writeMeta(KEY, list);
			return old;
		}
		const l: Launch = { slug, at: new Date().toISOString(), day: d, votes: [], ws };
		await writeMeta(KEY, [l, ...list].slice(0, 2000));
		return l;
	});
}

/** One vote per account; voting again removes it. Only live launches. Returns the new count. */
export function vote(slug: string, voter: string) {
	return serial(async () => {
		const list = await all();
		const l = list.find((x) => x.slug === slug);
		if (!l || !live(l)) return null;
		l.votes = l.votes.includes(voter) ? l.votes.filter((v) => v !== voter) : [...l.votes, voter];
		await writeMeta(KEY, list);
		return l.votes.length;
	});
}

export function addComment(slug: string, c: { by: string; name: string; text: string }) {
	return serial(async () => {
		const list = await commentsOf(slug);
		const n: Comment = { id: crypto.randomUUID().slice(0, 8), at: new Date().toISOString(), by: c.by, name: c.name.slice(0, 60), text: c.text.slice(0, 1000) };
		await writeMeta(`lc-${slug}`, [...list, n].slice(-500));
		return n;
	});
}

export function replyTo(slug: string, id: string, text: string) {
	return serial(async () => {
		const list = await commentsOf(slug);
		const c = list.find((x) => x.id === id);
		if (!c) return null;
		c.reply = { at: new Date().toISOString(), text: text.slice(0, 1000) };
		await writeMeta(`lc-${slug}`, list);
		return c;
	});
}

export function removeComment(slug: string, id: string, by: string) {
	return serial(async () => {
		const list = await commentsOf(slug);
		await writeMeta(`lc-${slug}`, list.filter((x) => !(x.id === id && x.by === by)));
	});
}

export type LaunchRow = { slug: string; at: string; day: string; live: boolean; votes: number; mine: boolean; rank: number | null; name: string; icon: string; genre: string; headline: string; founder: string; installs: string | null; revenue: string | null; comments: number; ws: string | null };

/** This week's ranking, the upcoming launches and the earlier ones, with what the lists show. */
export async function launches(voter: string | null, lang: string) {
	const list = await all();
	const cards = new Map((await cardsOf(list.map((l) => l.slug)).catch(() => [])).map((c) => [c.slug, c]));
	const counts = await Promise.all(list.map((l) => commentsOf(l.slug).then((c) => c.length)));
	const members = new Map(await Promise.all([...new Set(list.map((l) => l.ws ?? cards.get(l.slug)?.story?.ws ?? ''))].map(async (ws) => [ws, await isMemberWs(ws)] as const)));
	const rows = list
		.map((l, k): LaunchRow | null => {
			const p = cards.get(l.slug);
			if (!p?.story) return null;
			if (!members.get(l.ws ?? p.story.ws ?? '')) return null; // a free launch has its case study, not a place in the ranking
			const w = p.story.written?.[lang as 'en' | 'fr' | 'es'] ?? p.story.written?.en;
			return { slug: l.slug, at: l.at, day: dayOf(l), live: live(l), votes: l.votes.length, mine: Boolean(voter && l.votes.includes(voter)), rank: null, name: p.app.name, icon: p.app.icon, genre: p.app.genre, headline: w?.headline ?? p.app.genre, founder: p.story.name, installs: p.traction?.installs ?? null, revenue: p.story.revenue || null, comments: counts[k], ws: l.ws ?? p.story.ws ?? null };
		})
		.filter((r): r is LaunchRow => Boolean(r));
	const byVotes = (x: LaunchRow, y: LaunchRow) => y.votes - x.votes || y.day.localeCompare(x.day) || y.at.localeCompare(x.at);
	const recent = (r: LaunchRow) => Date.now() - Date.parse(`${r.day}T00:00:00Z`) < WEEK;
	const week = rows.filter((r) => r.live && recent(r)).sort(byVotes).map((r, i) => ({ ...r, rank: i + 1 }));
	const upcoming = rows.filter((r) => !r.live).sort((x, y) => x.day.localeCompare(y.day));
	const earlier = rows.filter((r) => r.live && !recent(r)).sort(byVotes);
	return { week, upcoming, earlier };
}

/** The launch of one app (for its case study): day, votes, place this week, and whether this voter voted. */
export async function launchOf(slug: string, voter: string | null) {
	const list = await all();
	const l = list.find((x) => x.slug === slug);
	if (!l) return null;
	const member = await isMemberWs(l.ws);
	const week = list.filter((x) => live(x) && Date.now() - Date.parse(`${dayOf(x)}T00:00:00Z`) < WEEK).sort((x, y) => y.votes.length - x.votes.length || dayOf(y).localeCompare(dayOf(x)));
	const i = week.findIndex((x) => x.slug === slug);
	return { day: dayOf(l), live: live(l), votes: l.votes.length, mine: Boolean(voter && l.votes.includes(voter)), rank: member && i >= 0 ? i + 1 : null, ws: l.ws ?? null, member };
}
/** Kept for older callers. */
export const placeThisWeek = async (slug: string) => {
	const l = await launchOf(slug, null);
	return l ? { votes: l.votes, rank: l.rank } : null;
};

/** The top 3 of the week (landing page, daily email). */
export async function topOfWeek(lang: string, n = 3) {
	return (await launches(null, lang)).week.slice(0, n);
}
