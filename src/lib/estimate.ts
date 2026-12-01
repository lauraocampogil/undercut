// "Estimación Undercut": a monthly revenue RANGE for an app with no public revenue, always shown as an estimate.
// Made only from public store facts: downloads (or ratings), price, time on the store and the Top Grossing rank.
// The method is shown to the reader (`basis`), so anyone can check it. Never shown as a fact.

export type EstimateIn = {
	installs?: string | null; // Google Play bucket, e.g. "100,000+" / "100K+"
	ratings?: number | null;
	price?: string | null; // paid app price, e.g. "$4.99"
	iap?: string | null; // in-app purchase range, e.g. "$2.99 - $59.99" (or '' / 'yes' when unknown)
	grossing?: { rank: number; genre: string } | null; // US Top Grossing rank in its category
	released?: string | null; // ISO date
};
export type Estimate = { low: number; high: number; basis: { downloads: number | null; ratings: number | null; months: number; price: number | null; rank: number | null; paid: boolean; giant?: boolean; from: 'grossing' | 'downloads' } };

const num = (s: string) => {
	const m = s.replace(/\s/g, '').match(/([\d.,]+)\s*([kKmMbB])?/);
	if (!m) return null;
	let n = Number(m[1].replace(/[.,](?=\d{3}(\D|$))/g, '').replace(',', '.'));
	if (!Number.isFinite(n)) return null;
	const u = (m[2] ?? '').toLowerCase();
	n *= u === 'k' ? 1e3 : u === 'm' ? 1e6 : u === 'b' ? 1e9 : 1;
	return n;
};
const prices = (s?: string | null) => (s ?? '').match(/\d+(?:[.,]\d{1,2})?/g)?.map((x) => Number(x.replace(',', '.'))).filter((x) => x > 0 && x < 1000) ?? [];
const free = (s?: string | null) => !s || /free|gratis|gratuit/i.test(s) || prices(s).length === 0;

export function estimate(i: EstimateIn): Estimate | null {
	const paid = !free(i.price) ? prices(i.price)[0] : null;
	const iapP = prices(i.iap);
	const charges = Boolean(paid || iapP.length || i.iap === 'yes' || i.iap === '');
	if (!charges) return null; // free with nothing to buy: no revenue to estimate
	const months = i.released && Date.parse(i.released) ? Math.max(6, Math.min(96, (Date.now() - Date.parse(i.released)) / (30 * 864e5))) : 36;
	const downloads = i.installs ? num(i.installs) : null;
	const ratings = i.ratings ?? null;

	// 0. giants (tens of millions of downloads, a top-10 rank): a small range would be wrong, say only "over $1M a month"
	const r = i.grossing?.rank ?? null;
	if ((downloads ?? 0) >= 50e6 || (ratings ?? 0) >= 1e6 || (r !== null && r <= 10)) return { low: 1e6, high: Infinity, basis: { downloads, ratings, months: Math.round(months), price: paid ?? iapP[0] ?? null, rank: r, paid: Boolean(paid), giant: true, from: r ? 'grossing' : 'downloads' } };

	// 1. a Top Grossing rank says more than anything else (US, category rank, gross revenue)
	if (r) {
		const [low, high] = r <= 10 ? [800_000, 5_000_000] : r <= 25 ? [300_000, 1_500_000] : r <= 50 ? [120_000, 500_000] : r <= 100 ? [50_000, 200_000] : [15_000, 80_000];
		return { low, high, basis: { downloads, ratings, months: Math.round(months), price: paid ?? iapP[0] ?? null, rank: r, paid: Boolean(paid), from: 'grossing' } };
	}

	// 2. otherwise: downloads a month × the share who pay × what they pay
	const [dLow, dHigh] = downloads ? [downloads, downloads * 1.8] : ratings ? [ratings * 50, ratings * 100] : [0, 0];
	if (!dHigh) return null;
	const mLow = dLow / months;
	const mHigh = dHigh / months;
	let low: number, high: number;
	if (paid) {
		low = mLow * paid;
		high = mHigh * paid;
	} else {
		// subscriptions / in-app purchases: 2.5–4 % of new users pay, and stay 4–6 months on average
		const pLow = iapP.length ? Math.min(...iapP) : 4.99;
		const pHigh = iapP.length ? Math.min(pLow * 2, (pLow + Math.max(...iapP)) / 2, 20) : 9.99;
		low = mLow * 0.025 * 4 * pLow;
		high = mHigh * 0.04 * 6 * pHigh;
	}
	if (high < 50) return null; // too small to say anything useful
	return { low, high, basis: { downloads, ratings, months: Math.round(months), price: paid ?? (iapP.length ? Math.min(...iapP) : null), rank: null, paid: Boolean(paid), from: 'downloads' } };
}

/** "≈ 2–7 k$/mes" in the reader's language. */
export function formatRange(e: Estimate, lang: string) {
	const f = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace('.0', '')}M` : n >= 1e3 ? `${Math.round(n / 1e3)}k` : `${Math.round(n / 10) * 10}`);
	const per = { en: '/mo', fr: '/mois', es: '/mes' }[lang as 'en' | 'fr' | 'es'] ?? '/mo';
	const lo = f(e.low);
	if (!Number.isFinite(e.high)) return `> $${lo}${per}`;
	const hi = f(e.high);
	return lo === hi ? `≈ $${hi}${per}` : `≈ $${lo}–${hi}${per}`;
}

/** The short figure out of a sentence like "~$5.6M/month in-app revenue (Sensor Tower, 2026)" — only when the
 *  sentence gives ONE clear figure (not "no figure found, third parties disagree: …"). Shown compact: "$5.6M/mes". */
export function figureOf(text: string, lang = 'en'): { figure: string; rest: string } | null {
	if (!text) return null;
	const amount = String.raw`(?:[$€£]\s?[\d.,]+\s?(?:[kKmMbB]\b|million|billion)?|[\d.,]+\s?(?:mil millones|[kKmMbB]\b|millones|millions|million|mil|billion|milliards?)?\s?(?:[$€£]|USD|EUR|(?:de\s)?(?:dólares|dollars|euros)))`;
	const period = String.raw`(?:\s?(?:\/|per|por|par|al|a|an?)\s?(?:month|mes|mois|year|año|an|mo|yr))?(?:\s?(?:MRR|ARR))?`;
	const m = text.match(new RegExp(`~?\\s?${amount}(?:\\s?[–-]\\s?${amount})?${period}`, 'i'));
	if (!m || m.index! > 80) return null;
	// "no figure found… a third party says $1M-$10M": not a figure we can show
	if (/no (se )?(encontr|hay)|not found|no (direct|public|reliable)|aucun|pas de chiffre|differ|difieren|divergent|varían|vary/i.test(text.slice(0, m.index!))) return null;
	const rest = text.replace(m[0], '').replace(/^[\s,:;–-]+|[\s,:;–-]+$/g, '').trim();
	return { figure: compact(m[0], text, lang) ?? m[0].trim(), rest };
}

/** "1.110 millones de dólares … anuales" → "$1.1B/año"; a range or anything unclear stays as written. */
function compact(fig: string, text: string, lang: string): string | null {
	if (/[–-]\s?[$€£\d]/.test(fig.replace(/^~/, ''))) return null; // a range: keep it as written
	const raw = fig.match(/[\d.,]+/)?.[0];
	if (!raw) return null;
	// a separator followed by exactly 3 digits groups thousands ("1.110", "40,000"); otherwise it is a decimal ("5.6", "1,5")
	const n0 = Number(/[.,]\d{3}$/.test(raw) && !/[.,]\d{1,2}$/.test(raw) ? raw.replace(/[.,]/g, '') : raw.replace(/[.,](?=\d{3}[.,])/g, '').replace(',', '.'));
	if (!Number.isFinite(n0)) return null;
	const f = fig.toLowerCase();
	const scale = /mil millones|billion|milliard|\d\s?b\b/.test(f) ? 1e9 : /millones|million|\d\s?m\b/.test(f) ? 1e6 : /\d\s?k\b|\bmil\b/.test(f) ? 1e3 : 1;
	const n = n0 * scale;
	const cur = /€|eur/i.test(f) ? '€' : /£/.test(f) ? '£' : '$';
	const t = `${fig} ${text}`;
	const per = /mrr|month|mensual|al mes|par mois|\/\s?mo\b|mes\b|mois\b/i.test(t) ? 'm' : /arr|year|annual|anual|al año|par an|\/\s?yr\b|año\b|\ban\b/i.test(t) ? 'y' : '';
	const P = { en: { m: '/mo', y: '/yr' }, fr: { m: '/mois', y: '/an' }, es: { m: '/mes', y: '/año' } }[(['en', 'fr', 'es'].includes(lang) ? lang : 'en') as 'en' | 'fr' | 'es'];
	const num = n >= 1e9 ? `${(n / 1e9).toFixed(n >= 1e10 ? 0 : 1).replace(/\.0$/, '')}B` : n >= 1e6 ? `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace(/\.0$/, '')}M` : n >= 1e3 ? `${Math.round(n / 1e3)}k` : `${Math.round(n)}`;
	return `${cur}${num}${per ? P[per as 'm' | 'y'] : ''}`;
}
