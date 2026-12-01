// The idea of the day by email, every morning, to each account (one per workspace). Unsubscribe in one click.
import { ideaOf } from './idea-of-day.ts';
import { getAccount, readData, writeData } from './store.ts';
import { emailReady, sendEmail } from './email.ts';
import { appUrl, layout, mailLang, unsubscribeLink } from './mails.ts';
import { topOfWeek } from './launches.ts';

const T = {
	en: { subject: (t: string) => `💡 ${t}`, intro: 'Today’s idea, from real complaints of people who already pay for an app:', demand: 'reviews ask for it', pain: 'are 1–2★', failing: (n: number, of: number) => `${n} of ${of} apps fail at it`, open: 'Read the full idea', start: 'Start this idea', week: 'Your week is ready: the unhappy users of your competitors and 3 tasks for your app.', weekBtn: 'Open my week', launches: 'Launched this week on Undercut' },
	fr: { subject: (t: string) => `💡 ${t}`, intro: 'L’idée du jour, tirée de vraies plaintes de gens qui paient déjà une app :', demand: 'avis le demandent', pain: 'sont à 1–2★', failing: (n: number, of: number) => `${n} apps sur ${of} échouent`, open: 'Lire l’idée complète', start: 'Lancer cette idée', week: 'Votre semaine est prête : les utilisateurs mécontents de vos concurrents et 3 tâches pour votre app.', weekBtn: 'Ouvrir ma semaine', launches: 'Lancées cette semaine sur Undercut' },
	es: { subject: (t: string) => `💡 ${t}`, intro: 'La idea de hoy, sacada de quejas reales de gente que ya paga por una app:', demand: 'reseñas lo piden', pain: 'son de 1–2★', failing: (n: number, of: number) => `${n} de ${of} apps fallan`, open: 'Leer la idea completa', start: 'Empieza esta idea', week: 'Tu semana está lista: los usuarios descontentos de tus competidores y 3 tareas para tu app.', weekBtn: 'Abrir mi semana', launches: 'Lanzadas esta semana en Undercut' }
};
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** Runs inside a workspace (scheduler). Sends at most once a day, after 7:00 (Brussels ≈ 6:00 UTC). */
export async function sendIdeaEmail() {
	const { brussels } = await import('./marketing.ts');
	if (brussels().hour < 12) return; // the idea of the day goes out at noon, Brussels time
	const day = new Date().toISOString().slice(0, 10);
	if (readData<string | null>('idea-email.json', null) === day) return;
	const acc = getAccount();
	if (!emailReady() || !acc.email || acc.noEmails) return;
	if (acc.maker && !acc.marketing) return; // a free account (made to launch) gets Undercut's emails only if it said yes
	const idea = await ideaOf();
	if (!idea || idea.date !== day) return; // never yesterday's idea in today's email
	writeData('idea-email.json', day);
	const monday = new Date().getUTCDay() === 1 && Boolean(readData<unknown>('my-app.json', null)); // Mondays: the member's week is waiting
	const m = await ideaEmail(idea, acc.language, acc.email, monday);
	await sendEmail(acc.email, m.subject, m.html, unsubscribeLink(acc.email)).catch((e) => console.warn('[idea email]', (e as Error).message));
}

/** The idea email itself (also sent as a test from the admin page). */
export async function ideaEmail(idea: NonNullable<Awaited<ReturnType<typeof ideaOf>>>, language: string, to: string, monday = false) {
	const lang = mailLang(language);
	const t = T[lang];
	const c = idea.copy[lang] ?? idea.copy.en;
	const app = appUrl();
	const btn = (href: string, label: string, primary: boolean) =>
		`<a href="${href}" style="display:inline-block;margin:6px 8px 6px 0;padding:12px 20px;border-radius:999px;text-decoration:none;font-weight:600;font-size:14px;${primary ? 'background:#ffd76a;color:#0d0d0d' : 'background:#0d0d0d;color:#ffffff'}">${label}</a>`;
	// the top 3 launches of the week: small apps get seen by every member
	const top = await topOfWeek(lang).catch(() => []);
	const launchesHtml = top.length
		? `<hr style="border:none;border-top:1px solid #eee;margin:24px 0"><p style="font-size:15px;font-weight:600">🚀 ${t.launches}</p>${top.map((r, i) => `<p style="margin:8px 0;font-size:14px">${['🥇', '🥈', '🥉'][i]} <a href="${app}/app/p/${r.slug}" style="color:#0d0d0d;font-weight:600">${esc(r.name)}</a> · ▲ ${r.votes}<br><span style="color:#666">${esc(r.headline)}</span></p>`).join('')}<p>${btn(`${app}/app/launches`, t.launches, false)}</p>`
		: '';
	const html = layout(
		`<p style="margin-top:0;color:#666">${t.intro}</p>
<p style="font-size:24px;line-height:1.25;font-weight:600;margin:10px 0">${esc(c.title)}</p>
<p style="font-size:16px;line-height:1.55;color:#333">${esc(c.oneLiner)}</p>
<p style="font-size:14px;color:#333;background:#f4f4f2;border-radius:14px;padding:14px 16px"><b>${idea.scores.demand}</b> ${t.demand} · <b>${idea.scores.pain}%</b> ${t.pain} · ${t.failing(idea.scores.failing, idea.scores.of)}</p>
<p>${btn(`${app}/app/start?idea=${idea.date}`, t.start, true)}${btn(`${app}/app/idea`, t.open, false)}</p>${monday ? `<hr style="border:none;border-top:1px solid #eee;margin:24px 0"><p style="font-size:15px">${t.week}</p><p>${btn(`${app}/app/launch`, t.weekBtn, false)}</p>` : ''}${launchesHtml}`,
		{ lang, to }
	);
	return { subject: t.subject(c.title), html };
}
