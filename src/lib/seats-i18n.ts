// The seats left, said the same way on the landing and the waitlist. Real numbers only.
export type Seats = { free: number; freeOf: number; founder: number; founderOf: number };
type L = 'en' | 'fr' | 'es';

const T = {
	en: {
		free: (n: number, of: number) => `${n} of ${of} free-for-life spots left`,
		founder: (n: number, of: number) => `${n} of ${of} founding spots left · 1st month free, then €29`,
		takenFree: (n: number, of: number) => `${n} of ${of} free-for-life spots taken`,
		takenFounder: (n: number, of: number) => `${n} of ${of} founding spots taken`,
		closed: 'Early access',
		recent: 'Analysed in the last 24 hours',
		ago: (m: number) => (m < 60 ? `${Math.max(1, m)} min ago` : `${Math.round(m / 60)} h ago`)
	},
	fr: {
		free: (n: number, of: number) => `Plus que ${n} places gratuites à vie sur ${of}`,
		founder: (n: number, of: number) => `Plus que ${n} places fondateur sur ${of} · 1er mois offert, puis 29 €`,
		takenFree: (n: number, of: number) => `${n} places gratuites à vie prises sur ${of}`,
		takenFounder: (n: number, of: number) => `${n} places fondateur prises sur ${of}`,
		closed: 'Accès anticipé',
		recent: 'Analysés ces dernières 24 heures',
		ago: (m: number) => (m < 60 ? `il y a ${Math.max(1, m)} min` : `il y a ${Math.round(m / 60)} h`)
	},
	es: {
		free: (n: number, of: number) => `Quedan ${n} de ${of} plazas gratis de por vida`,
		founder: (n: number, of: number) => `Quedan ${n} de ${of} plazas de fundador · 1.er mes gratis, luego 29 €`,
		takenFree: (n: number, of: number) => `${n} de ${of} plazas gratis de por vida ya ocupadas`,
		takenFounder: (n: number, of: number) => `${n} de ${of} plazas de fundador ya ocupadas`,
		closed: 'Acceso anticipado',
		recent: 'Analizados en las últimas 24 horas',
		ago: (m: number) => (m < 60 ? `hace ${Math.max(1, m)} min` : `hace ${Math.round(m / 60)} h`)
	}
};

export const seatsT = (lang: string) => T[(lang as L) in T ? (lang as L) : 'en'];

/** The pill text and the bar (taken / of) for the seats that are open now. */
export function seatsView(lang: string, s: Seats | null) {
	const t = seatsT(lang);
	if (!s) return null;
	if (s.free > 0) return { pill: t.free(s.free, s.freeOf), taken: s.freeOf - s.free, of: s.freeOf, bar: t.takenFree(s.freeOf - s.free, s.freeOf) };
	if (s.founder > 0) return { pill: t.founder(s.founder, s.founderOf), taken: s.founderOf - s.founder, of: s.founderOf, bar: t.takenFounder(s.founderOf - s.founder, s.founderOf) };
	return null;
}
