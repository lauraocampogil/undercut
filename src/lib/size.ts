// "Small app" (Undercut's focus): under a million downloads on Google Play and under 100k ratings.
// Without Google Play data, the ratings decide (under 50k). Big brands with few ratings in one store stay out.
type Sized = { app: { count?: number }; bd?: { installs: string | null; ratings: number | null } | null };
export const installsOf = (s: string | null | undefined) => (s ? Number(s.replace(/[^\d]/g, '')) || 0 : 0);
export function isSmall(r: Sized) {
	const ratings = r.bd?.ratings ?? r.app.count ?? 0;
	const inst = installsOf(r.bd?.installs);
	if (!ratings && !inst) return false;
	return inst ? inst < 1_000_000 && ratings <= 100_000 : ratings <= 50_000;
}
