import { getProduct } from '#lib/server/public.ts';
import { happyOf } from '#lib/server/ranking.ts';

// <img> badge for a verified product's website: "undercut | ✓ 86% happy users". Only verified products get the check.
export const GET = async ({ params }) => {
	const p = await getProduct(params.slug).catch(() => null);
	const happy = p ? happyOf(p) : null;
	const value = !p ? 'not on Undercut' : p.verified ? (happy != null ? `✓ ${happy}% happy users` : '✓ Verified') : happy != null ? `${happy}% happy users` : 'not ranked yet';
	const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
	const left = 88;
	const w = left + 18 + value.length * 7.2;
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(w)}" height="34" viewBox="0 0 ${Math.round(w)} 34" role="img" aria-label="Undercut: ${esc(value)}"><rect width="${Math.round(w)}" height="34" rx="17" fill="#0d0d0d"/><rect x="${left}" y="3" width="${Math.round(w - left - 3)}" height="28" rx="14" fill="#fff"/><text x="16" y="21.5" font-family="Inter,Arial,sans-serif" font-size="13" font-weight="700" letter-spacing="-0.5" fill="#fff">undercut</text><text x="${left + (w - left - 3) / 2}" y="21.5" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-size="12.5" font-weight="600" fill="${p?.verified ? '#1e7a3e' : '#0d0d0d'}">${esc(value)}</text></svg>`;
	return new Response(svg, { headers: { 'content-type': 'image/svg+xml', 'cache-control': 'public, max-age=3600' } });
};
