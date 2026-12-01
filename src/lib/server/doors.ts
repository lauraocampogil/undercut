// "Doors open": Undercut opens in rounds. The waitlist stays; on opening day the next people in line (by place,
// friends move you up) get their access email, up to the seats of that round (60 by default, at €49/month).
// Everyone who gets in is asked for feedback. When the seats are given or the closing date passes, doors close again.
import { readMeta, writeMeta } from './public.ts';
import { early, placeOf, setAnswers } from './waitlist.ts';
import { invite } from './beta.ts';
import { sendEmail } from './email.ts';
import { appUrl, button, layout, unsubscribeLink } from './mails.ts';
import { PRICE } from '#lib/pricing.ts';

export type Doors = { open: boolean; round: number; seats: number; given: number; openedAt: string | null; closesAt: string | null; next: string | null };
const KEY = 'doors';
const EMPTY: Doors = { open: false, round: 0, seats: PRICE.roundSeats, given: 0, openedAt: null, closesAt: null, next: null };

/** The state of the doors (closes them by itself once the seats are given or the date passed). */
export async function doors(): Promise<Doors> {
	const d = { ...EMPTY, ...(await readMeta<Doors>(KEY, EMPTY).catch(() => EMPTY)) };
	// the first round is open from the start: until the first 60 members are in, anyone who joins gets in
	if (d.round === 0) Object.assign(d, { open: d.given < d.seats, round: 1, openedAt: d.openedAt ?? null, closesAt: null });
	if (d.open && (d.given >= d.seats || (d.closesAt && Date.now() > Date.parse(d.closesAt)))) {
		d.open = false;
		await writeMeta(KEY, d).catch(() => null);
	}
	return d;
}

/** Admin: the date of the next opening, shown on the site (or null). */
export async function setNext(date: string | null) {
	const d = await doors();
	await writeMeta(KEY, { ...d, next: date });
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const T = {
	en: { subject: 'Doors are open: your place in Undercut', hi: 'Hi', body: (n: number, d: string) => `Undercut is opening its doors to ${n} people, and you are one of them. Your place is kept until ${d}.`, price: `It’s ${PRICE.full.replace('/mo', '')}/month: a new app breakdown every 3 days, the idea of the day from real bad reviews, and a marketing plan for your own app.`, ask: 'One thing in exchange: tell me what you think after a week (what you use, what is missing). It decides what I build next.', cta: 'Create my account', end: 'Reply to this email anytime, I read everything.' },
	fr: { subject: 'Les portes sont ouvertes : votre place dans Undercut', hi: 'Bonjour', body: (n: number, d: string) => `Undercut ouvre ses portes à ${n} personnes, et vous en faites partie. Votre place est gardée jusqu’au ${d}.`, price: `C’est ${PRICE.full.replace('/mo', '')}/mois : un nouveau breakdown d’app tous les 3 jours, l’idée du jour tirée de vrais avis négatifs, et un plan marketing pour votre app.`, ask: 'Une chose en échange : dites-moi ce que vous en pensez après une semaine (ce que vous utilisez, ce qui manque). Ça décide de ce que je construis ensuite.', cta: 'Créer mon compte', end: 'Répondez à cet email quand vous voulez, je lis tout.' },
	es: { subject: 'Abrimos las puertas: tu plaza en Undercut', hi: 'Hola', body: (n: number, d: string) => `Undercut abre sus puertas a ${n} personas y tú eres una de ellas. Tu plaza se guarda hasta el ${d}.`, price: `Son ${PRICE.full.replace('/mo', '')}/mes: un breakdown de una app nueva cada 3 días, la idea del día sacada de malas reseñas reales y un plan de marketing para tu propia app.`, ask: 'A cambio solo te pido una cosa: cuéntame qué te parece después de una semana (qué usas, qué falta). Decide lo que construyo después.', cta: 'Crear mi cuenta', end: 'Responde a este email cuando quieras, lo leo todo.' }
};
const L = (l?: string) => (l === 'fr' || l === 'es' ? l : 'en') as 'en' | 'fr' | 'es';

/** Admin: open the doors for `seats` people for `days` days. The next people in line get their access now. */
export async function openDoors(seats = PRICE.roundSeats, days = 7) {
	const prev = await doors();
	const closesAt = new Date(Date.now() + days * 864e5).toISOString();
	const d: Doors = { open: true, round: prev.round + 1, seats, given: 0, openedAt: new Date().toISOString(), closesAt, next: null };
	await writeMeta(KEY, d);
	// the line: everyone still waiting (no access yet, still subscribed), by place
	const rows = (await early()).filter((x) => !x.row.code && !x.a.unsubscribed);
	const ranked = (await Promise.all(rows.map(async (x) => ({ x, p: (await placeOf(x.row.email))?.place ?? 1e9 })))).sort((a, b) => a.p - b.p);
	let sent = 0;
	for (const { x } of ranked.slice(0, seats)) {
		const row = await invite(x.row.id).catch(() => null);
		if (!row?.code) continue;
		await setAnswers(x.row.email, { ...x.a, tier: x.a.tier ?? 'regular', round: d.round } as typeof x.a);
		const t = T[L(x.a.lang)];
		const until = new Date(closesAt).toLocaleDateString(L(x.a.lang), { day: 'numeric', month: 'long' });
		const first = esc(x.row.name.split(' ')[0] || '');
		const html = layout(`<p style="margin-top:0">${t.hi}${first ? ` ${first}` : ''},</p><p>${t.body(seats, until)}</p><p>${t.price}</p>${button(`${appUrl()}/signup?code=${row.code}`, t.cta)}<p>${t.ask}</p><p>${t.end}</p><p style="margin-bottom:0">Laura</p>`, { lang: x.a.lang, to: x.row.email });
		if (await sendEmail(x.row.email, t.subject, html, unsubscribeLink(x.row.email)).catch(() => false)) sent++;
		await new Promise((r) => setTimeout(r, 600)); // stay under the email provider's rate limit
	}
	await writeMeta(KEY, { ...d, given: sent });
	return { ...d, given: sent };
}

/** Admin: close the doors now. */
export async function closeDoors() {
	const d = await doors();
	await writeMeta(KEY, { ...d, open: false });
}
