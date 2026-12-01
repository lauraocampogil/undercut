import { librarySlugs, listProducts } from './public.ts';
import { isRegion, REGIONS } from './markets.ts';

const G = globalThis as unknown as { __ucMkLib?: { at: number; v: Map<string, string> } };

/** App Store id → slug of its case study, for the apps of the library (the others get a short card). */
export async function libraryByIos(): Promise<Map<string, string>> {
	if (G.__ucMkLib && Date.now() - G.__ucMkLib.at < 5 * 60_000) return G.__ucMkLib.v;
	const [lib, rows] = await Promise.all([librarySlugs(), listProducts()]);
	const v = new Map<string, string>();
	for (const r of rows) if (lib.has(r.slug) && r.app.iosId) v.set(String(r.app.iosId), r.slug);
	G.__ucMkLib = { at: Date.now(), v };
	return v;
}

/** The zone the reader looks at: ?zona= sets it (and remembers it), otherwise the remembered one, otherwise North America. */
export function zoneOf(cookies: { get(n: string): string | undefined; set(n: string, v: string, o: { path: string; maxAge: number; httpOnly?: boolean }): void }, url: URL) {
	const q = url.searchParams.get('zona');
	if (isRegion(q)) {
		cookies.set('mkzone', q, { path: '/', maxAge: 31536000, httpOnly: false });
		return q;
	}
	const c = cookies.get('mkzone');
	return isRegion(c) ? c : 'na';
}
export const zoneNames = (lang: 'en' | 'fr' | 'es') => (Object.keys(REGIONS) as (keyof typeof REGIONS)[]).map((k) => ({ key: k, name: REGIONS[k].name[lang] }));
