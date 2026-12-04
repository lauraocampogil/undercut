// Notion: Laura's marketing hub on her phone. Each published post becomes a row in "Posts" (caption, X text, the
// slides as images, the suggested sound), and every morning 20 founders to contact land in "Outreach".
// NOTION_TOKEN = an internal integration (notion.so/profile/integrations) shared with the "Undercut · Marketing" page
// NOTION_POSTS_DB / NOTION_OUTREACH_DB = the two database ids (from their URLs)
const env = process.env;
export const notionReady = () => Boolean(env.NOTION_TOKEN && env.NOTION_POSTS_DB);

async function notion(path: string, body: object, method: 'POST' | 'PATCH' = 'POST') {
	const res = await fetch(`https://api.notion.com/v1/${path}`, {
		method,
		headers: { authorization: `Bearer ${env.NOTION_TOKEN}`, 'notion-version': '2022-06-28', 'content-type': 'application/json' },
		body: JSON.stringify(body),
		signal: AbortSignal.timeout(20_000)
	});
	if (!res.ok) throw new Error(`Notion ${path} ${res.status}: ${(await res.text()).slice(0, 300)}`);
	return res.json();
}
// Notion text fields hold 2000 characters per piece
const rich = (s: string) => (s.match(/[\s\S]{1,1900}/g) ?? ['']).slice(0, 50).map((c) => ({ type: 'text', text: { content: c } }));
const para = (s: string) => ({ object: 'block', type: 'paragraph', paragraph: { rich_text: rich(s) } });
const head = (s: string) => ({ object: 'block', type: 'heading_3', heading_3: { rich_text: rich(s) } });
const image = (url: string) => ({ object: 'block', type: 'image', image: { type: 'external', external: { url } } });
const code = (s: string) => ({ object: 'block', type: 'code', code: { language: 'plain text', rich_text: rich(s) } });

const KIND: Record<string, string> = { rising: 'App que sube', niche: 'Nicho', market: 'Mercado', idea: 'Idea', bd: 'Breakdown', promo: 'Vídeo', tip: 'Tips' };
const slotOf = (hour: number) => (hour < 12 ? '9:00' : hour < 18 ? '12:00' : '18:00');

/** One published post → a row in Posts, with everything to copy from the phone. */
export async function notionPost(p: { key: string; title: string; caption: string; x: string; images: string[]; day: string; hour: number; sound?: string; failed?: string }) {
	if (!notionReady()) return;
	const kind = KIND[p.key.split('-')[0]] ?? 'Extra';
	await notion('pages', {
		parent: { database_id: env.NOTION_POSTS_DB },
		properties: {
			Post: { title: rich(p.title.slice(0, 120)) },
			Fecha: { date: { start: p.day } },
			Hora: { select: { name: p.key.startsWith('promo') ? 'Extra' : slotOf(p.hour) } },
			Tipo: { select: { name: kind } },
			Caption: { rich_text: rich(p.caption) },
			'Texto X': { rich_text: rich(p.x) },
			Sonido: { rich_text: rich(p.sound ?? '') },
			Estado: { status: { name: p.failed ? 'Ha fallado' : 'Publicado' } }
		},
		children: [
			head('Caption (Instagram / TikTok)'),
			code(p.caption),
			head('Texto para X'),
			code(p.x),
			...(p.sound ? [head('Sonido sugerido'), para(p.sound)] : []),
			...(p.failed ? [head('Error'), para(p.failed)] : []),
			head('Imágenes (mantén pulsado para guardar)'),
			...p.images.slice(0, 20).map(image)
		]
	});
}

/** One founder to contact → a row in Outreach, with the message ready to paste. */
export async function notionLead(l: { app: string; day: string; founder: string; contact: string; where: 'X' | 'Email' | 'Web'; message: string; why: string }) {
	if (!env.NOTION_TOKEN || !env.NOTION_OUTREACH_DB) return;
	await notion('pages', {
		parent: { database_id: env.NOTION_OUTREACH_DB },
		properties: {
			App: { title: rich(l.app) },
			Fecha: { date: { start: l.day } },
			Founder: { rich_text: rich(l.founder) },
			Contacto: { url: l.contact || null },
			Dónde: { select: { name: l.where } },
			Mensaje: { rich_text: rich(l.message) },
			'Por qué': { rich_text: rich(l.why) },
			Estado: { status: { name: 'Por enviar' } }
		},
		children: [head('Mensaje'), code(l.message), para(l.why)]
	});
}

const plain = (p: { rich_text?: { plain_text?: string }[]; title?: { plain_text?: string }[] } | undefined) => (p?.rich_text ?? p?.title ?? []).map((t) => t.plain_text ?? '').join('');
/** The Outreach rows still to send by email (whatever day they were made). */
export async function emailLeadsToSend(): Promise<{ id: string; app: string; email: string; message: string }[]> {
	if (!env.NOTION_TOKEN || !env.NOTION_OUTREACH_DB) return [];
	const r = await notion(`databases/${env.NOTION_OUTREACH_DB}/query`, { page_size: 100, filter: { and: [{ property: 'Estado', status: { equals: 'Por enviar' } }, { property: 'Dónde', select: { equals: 'Email' } }] } });
	return (r.results ?? [])
		.map((pg: { id: string; properties: Record<string, any> }) => ({ id: pg.id, app: plain(pg.properties.App), email: String(pg.properties.Contacto?.url ?? '').replace(/^mailto:/, ''), message: plain(pg.properties.Mensaje) }))
		.filter((l: { email: string; message: string }) => /@/.test(l.email) && l.message);
}
export async function markLead(id: string, estado: 'Enviado' | 'No') {
	await notion(`pages/${id}`, { properties: { Estado: { status: { name: estado } } } }, 'PATCH');
}
