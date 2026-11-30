// What each ask costs and who users leave for. Counted from the reviews already read: no AI, no extra fetch.
import type { Analysis, ProductData, Review } from '#lib/review-types.ts';

const low = (r: Review) => r.stars > 0 && r.stars <= 2;

/** Share of the 1–2★ store reviews read that ask for this (the reviews that pull the rating down). */
export function lowStarShare(p: ProductData, themeId: string) {
	const lows = p.reviews.filter(low);
	if (lows.length < 15) return null; // too few to say anything
	const n = lows.filter((r) => r.theme === themeId).length;
	return { pct: Math.round((n / lows.length) * 100), n, of: lows.length };
}

/** The app version after which this ask jumped (share of that version's reviews at least twice the earlier ones). */
export function versionJump(p: ProductData, themeId: string) {
	const byV = new Map<string, { first: string; all: number; hit: number }>();
	for (const r of p.reviews) {
		if (!r.version || !r.stars) continue;
		const v = byV.get(r.version) ?? { first: r.date, all: 0, hit: 0 };
		v.all++;
		if (r.theme === themeId) v.hit++;
		if (r.date < v.first) v.first = r.date;
		byV.set(r.version, v);
	}
	const vs = [...byV.entries()].filter(([, v]) => v.all >= 8).sort((x, y) => x[1].first.localeCompare(y[1].first));
	for (let i = vs.length - 1; i >= 1; i--) {
		const [version, v] = vs[i];
		const before = vs.slice(0, i).reduce((s, [, x]) => ({ all: s.all + x.all, hit: s.hit + x.hit }), { all: 0, hit: 0 });
		if (before.all < 15 || v.hit < 3) continue;
		const now = v.hit / v.all;
		const was = before.hit / before.all;
		if (now >= Math.max(0.05, was * 2)) return { version, from: Math.round(was * 100), to: Math.round(now * 100), n: v.hit };
	}
	return null;
}

// ---------- who users leave for ----------
/** "Todoist: To Do List & Planner" → "todoist" */
export const shortName = (name: string) =>
	name
		.split(/\s[-–—|:·]\s|:\s|\s\(/)[0]
		.replace(/[™®]/g, '')
		.trim()
		.toLowerCase();
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// "switched to X", "went back to X", "me pasé a X", "je suis passé à X", "overgestapt naar X", "X is better/does it"
const LEAVE = (n: string) =>
	new RegExp(
		`(switch\\w*|mov(e|ed|ing)|went|go(ing)?|back|migrat\\w*|chang\\w*|jump\\w*|pasé|pasar|cambi\\w*|vuelto|passé|passer|retourn\\w*|overgestapt|terug)\\s+(back\\s+)?(to|over to|a|al|à|au|vers|naar|for)\\s+(the\\s+)?${n}\\b|\\b${n}\\b[^.!?]{0,40}\\b(is|was|does|works|es|est|funciona|fonctionne)\\s+(much\\s+|way\\s+|mucho\\s+|bien\\s+)?(better|mejor|mieux|beter)|(use|using|try|trying|recommend|uso|usar|utilise|prefer\\w*)\\s+${n}\\s+(instead|en su lugar|à la place)`,
		'i'
	);
// "switched from X", "came from X", "left X", "replaced X with", "vengo de X", "je viens de X"
const FROM = (n: string) =>
	new RegExp(
		`(switch\\w*|mov(e|ed|ing)|came|coming|migrat\\w*|chang\\w*|jump\\w*|pasé|cambi\\w*|vengo|venía|passé|viens|overgestapt)\\s+(over\\s+)?(from|de|desde|van)\\s+(the\\s+)?${n}\\b|\\b(left|leaving|ditch\\w*|replac\\w*|dej[ée]\\w*|quitté|abandon\\w*)\\s+(the\\s+)?${n}\\b|\\b${n}\\b[^.!?]{0,30}\\b(priced me out|ruined|got too expensive|is dead)`,
		'i'
	);
/** The part of the review around the sentence that says it (the switch is often at the end of a long review). */
function around(text: string, res: RegExp[]) {
	const t = text.replace(/\s+/g, ' ');
	const at = Math.min(...res.map((re) => t.search(re)).filter((i) => i >= 0), Infinity);
	if (!Number.isFinite(at) || t.length <= 230 || at < 90) return t.length > 230 ? t.slice(0, 228) + '…' : t;
	const start = Math.max(0, t.lastIndexOf(' ', at - 70));
	const out = t.slice(start, start + 228);
	return '…' + out.trim() + (start + 228 < t.length ? '…' : '');
}
const quoteOf = (r: Review, from: string, res: RegExp[]) => ({ id: r.id, text: around(r.text, res), stars: r.stars, source: r.source ?? 'appstore', date: r.date.slice(0, 10), from });

export type Switch = { name: string; icon: string; mentions: number; n: number; quotes: ReturnType<typeof quoteOf>[] };

/** Real "I switched" statements, both ways, found in the reviews of all 4 products:
 *  `lost`: users who say they left you for a competitor; `won`: users who say they came to you from it. */
export function switches(a: Analysis) {
	const me = shortName(a.main.app.name);
	if (me.length < 3) return { lost: [], won: [] };
	const meRe = new RegExp(`\\b${esc(me)}\\b`, 'i');
	const txt = (r: Review) => `${r.title}. ${r.text}`;
	const lost: Switch[] = [];
	const won: Switch[] = [];
	for (const c of a.competitors) {
		const n = shortName(c.app.name);
		if (n.length < 3) continue;
		const cRe = new RegExp(`\\b${esc(n)}\\b`, 'i');
		const mineNaming = a.main.reviews.filter((r) => cRe.test(txt(r)));
		const theirsNaming = c.reviews.filter((r) => meRe.test(txt(r)));
		// left you: "switching to C" in your reviews, "switched from <you>" in theirs
		const l = [...mineNaming.filter((r) => LEAVE(esc(n)).test(txt(r))), ...theirsNaming.filter((r) => FROM(esc(me)).test(txt(r)) && !LEAVE(esc(me)).test(txt(r)))];
		// came to you: "came from C" in your reviews, "going back to <you>" / "use <you> instead" in theirs
		const w = [...mineNaming.filter((r) => FROM(esc(n)).test(txt(r)) && !LEAVE(esc(n)).test(txt(r))), ...theirsNaming.filter((r) => LEAVE(esc(me)).test(txt(r)))];
		const mentions = mineNaming.length + theirsNaming.length;
		const res = [LEAVE(esc(n)), FROM(esc(n)), LEAVE(esc(me)), FROM(esc(me))];
		const pack = (list: Review[]) => ({ name: c.app.name, icon: c.app.icon, mentions, n: list.length, quotes: list.filter((r) => r.text.length > 25).slice(0, 3).map((r) => quoteOf(r, a.main.reviews.includes(r) ? a.main.app.name : c.app.name, res)) });
		if (l.length) lost.push(pack(l));
		if (w.length) won.push(pack(w));
	}
	return { lost: lost.sort((x, y) => y.n - x.n), won: won.sort((x, y) => y.n - x.n) };
}
export const switchIds = (s: ReturnType<typeof switches>) => [...s.lost, ...s.won].flatMap((x) => x.quotes.map((q) => q.id));

// ---------- "I did it": did it work? ----------
/** Share (0-1) of the reviews read before `day` that ask for this: the baseline kept when an idea is marked done. */
export function shareBefore(p: ProductData, themeId: string, day: string) {
	const before = p.reviews.filter((r) => r.date && r.date.slice(0, 10) < day);
	const list = before.length >= 20 ? before : p.reviews; // marked today: everything read so far is "before"
	return list.length ? list.filter((r) => r.theme === themeId).length / list.length : 0;
}

/** Compares the share of reviews asking for it since it was done with the share when it was marked.
 *  Store feeds only keep recent reviews, so a share is fairer than complaints per day.
 *  early = fewer than 14 days or 20 new reviews: too soon to tell. */
export function fixResult(p: ProductData, themeId: string) {
	const f = p.fixes?.[themeId];
	if (!f || f.status !== 'fixed' || !f.at) return null;
	const at = f.at;
	const after = p.reviews.filter((r) => r.date && r.date.slice(0, 10) > at);
	const last = p.reviews.reduce((m, r) => (r.date > m ? r.date : m), '');
	const days = last ? Math.max(0, Math.round((Date.parse(last) - Date.parse(at)) / 864e5)) : 0;
	const old = p.reviews.filter((r) => r.date && r.date.slice(0, 10) < at);
	// no baseline kept and too few older reviews: nothing fair to compare with yet
	const base = f.base ?? (old.length >= 20 ? old.filter((r) => r.theme === themeId).length / old.length : 0);
	const now = after.length ? after.filter((r) => r.theme === themeId).length / after.length : 0;
	const pct = (x: number) => Math.round(x * 1000) / 10;
	const out = { at, days, since: after.length, before: pct(base), after: pct(now) };
	if (days < 14 || after.length < 20 || base === 0) return { state: 'early' as const, ...out };
	if (now <= base / 2) return { state: 'worked' as const, ...out };
	if (now <= base * 0.8) return { state: 'better' as const, ...out };
	return { state: 'same' as const, ...out };
}
export type FixResult = NonNullable<ReturnType<typeof fixResult>>;
