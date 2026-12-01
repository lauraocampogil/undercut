<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	// Launches inside the app: launch your app, follow your launch (votes, comments, its kit), vote for the others.
	import { enhance } from '$app/forms';
	let { data, form } = $props();
	const lang = $derived((data.lang as 'en' | 'fr' | 'es') ?? 'en');
	const T = $derived(
		{
			en: { title: 'Launches', sub: 'Small apps launched on Undercut, with their story and their numbers. Members vote and leave feedback.', launch: 'Launch my app', finish: (n: string) => `Finish the launch of ${n}`, launched: 'Your app is launched! Share its page now: the first hours decide the ranking.', yours: 'Your launch', scheduled: (d: string) => `Scheduled for ${d}`, live: 'Live', rank: (n: number) => `#${n} this week`, votes: 'votes', comments: 'comments', see: 'See the page', edit: 'Edit', kit: 'Your launch kit', kitSub: 'Copy, paste, share. Each vote and each comment brings more people to your page.', link: 'Your link', posts: { x: 'Post for X', li: 'Post for LinkedIn', maker: 'Message for a forum or community' }, image: 'Image to share', download: 'Download the image', badge: 'Badge for your site', copy: 'Copy', copied: 'Copied ✓', last: 'Latest comments', noComments: 'No comment yet. Share your link: members leave feedback on your page.', week: 'This week', upcoming: 'Coming soon', earlier: 'Earlier launches', empty: 'No launch yet this week. Be the first: it’s free.', by: (n: string) => `by ${n}`, vote: 'Vote', voted: 'Voted', onlyMembers: 'Members vote', reset: 'The ranking: launches of the last 7 days, by votes. One vote per account.', caseLive: 'Its case study is live, with your story', upTitle: 'With the membership, your launch also gets:', upItems: ['A place in the weekly ranking, with votes', 'Feedback from builders, an email for each comment', 'The launch kit: posts, image, badge'], upCta: 'See the membership' },
			fr: { title: 'Lancements', sub: 'Les petites apps lancées sur Undercut, avec leur histoire et leurs chiffres. Les membres votent et laissent leurs retours.', launch: 'Lancer mon app', finish: (n: string) => `Terminer le lancement de ${n}`, launched: 'Votre app est lancée ! Partagez sa page maintenant : les premières heures font le classement.', yours: 'Votre lancement', scheduled: (d: string) => `Prévu le ${d}`, live: 'En ligne', rank: (n: number) => `n° ${n} cette semaine`, votes: 'votes', comments: 'commentaires', see: 'Voir la page', edit: 'Modifier', kit: 'Votre kit de lancement', kitSub: 'Copiez, collez, partagez. Chaque vote et chaque commentaire amène plus de monde sur votre page.', link: 'Votre lien', posts: { x: 'Post pour X', li: 'Post pour LinkedIn', maker: 'Message pour un forum ou une communauté' }, image: 'Image à partager', download: 'Télécharger l’image', badge: 'Badge pour votre site', copy: 'Copier', copied: 'Copié ✓', last: 'Derniers commentaires', noComments: 'Pas encore de commentaire. Partagez votre lien : les membres laissent leurs retours sur votre page.', week: 'Cette semaine', upcoming: 'Bientôt', earlier: 'Lancements précédents', empty: 'Aucun lancement cette semaine. Soyez le premier : c’est gratuit.', by: (n: string) => `par ${n}`, vote: 'Voter', voted: 'Voté', onlyMembers: 'Les membres votent', reset: 'Le classement : les lancements des 7 derniers jours, par votes. Un vote par compte.', caseLive: 'Son étude de cas est en ligne, avec votre histoire', upTitle: 'Avec l’abonnement, votre lancement a aussi :', upItems: ['Une place dans le classement de la semaine, avec des votes', 'Les retours de builders, un email à chaque commentaire', 'Le kit de lancement : posts, image, badge'], upCta: 'Voir l’abonnement' },
			es: { title: 'Lanzamientos', sub: 'Las apps pequeñas lanzadas en Undercut, con su historia y sus números. Los miembros votan y dejan su feedback.', launch: 'Lanzar mi app', finish: (n: string) => `Termina el lanzamiento de ${n}`, launched: '¡Tu app está lanzada! Comparte su página ahora: las primeras horas deciden el ranking.', yours: 'Tu lanzamiento', scheduled: (d: string) => `Programado para el ${d}`, live: 'En directo', rank: (n: number) => `#${n} esta semana`, votes: 'votos', comments: 'comentarios', see: 'Ver la página', edit: 'Editar', kit: 'Tu kit de lanzamiento', kitSub: 'Copia, pega y comparte. Cada voto y cada comentario trae más gente a tu página.', link: 'Tu enlace', posts: { x: 'Post para X', li: 'Post para LinkedIn', maker: 'Mensaje para un foro o comunidad' }, image: 'Imagen para compartir', download: 'Descargar la imagen', badge: 'Badge para tu web', copy: 'Copiar', copied: 'Copiado ✓', last: 'Últimos comentarios', noComments: 'Todavía no hay comentarios. Comparte tu enlace: los miembros dejan su feedback en tu página.', week: 'Esta semana', upcoming: 'Próximamente', earlier: 'Lanzamientos anteriores', empty: 'Todavía no hay lanzamientos esta semana. Sé el primero: es gratis.', by: (n: string) => `por ${n}`, vote: 'Votar', voted: 'Votado', onlyMembers: 'Votan los miembros', reset: 'El ranking: los lanzamientos de los últimos 7 días, por votos. Un voto por cuenta.', caseLive: 'Su case study está publicado, con tu historia', upTitle: 'Con la membresía, tu lanzamiento también tiene:', upItems: ['Un sitio en el ranking de la semana, con votos', 'Feedback de builders, con un email por cada comentario', 'El kit de lanzamiento: posts, imagen y badge'], upCta: 'Ver la membresía' }
		}[lang]
	);
	type Row = (typeof data.week)[number];
	const fmt = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString(lang, { weekday: 'long', day: 'numeric', month: 'long' });
	const medal = (i: number | null) => (i ? (['🥇', '🥈', '🥉'][i - 1] ?? `#${i}`) : '');
	const linkOf = (r: Row) => `${data.site}/p/${r.slug}?ref=launch`;
	const badge = (r: Row) => `<a href="${data.site}/p/${r.slug}"><img src="${data.site}/p/${r.slug}/badge.svg" alt="${r.name} on Undercut" height="34"></a>`;
	const posts = (r: Row) => {
		const l = linkOf(r);
		return {
			en: { x: `Today I'm launching ${r.name} on Undercut 🚀\n\n${r.headline}\n\nI told the whole story (how it started, my first users, the numbers). A vote or a comment would help a lot 🙏\n${l}`, li: `I'm launching ${r.name} today.\n\n${r.headline}\n\nOn Undercut I shared how I built it: why I started, how I got my first users and what makes it grow. If you build apps too, I'd love your honest feedback.\n\n👉 ${l}`, maker: `Hi! I'm ${r.founder}, I built ${r.name}: ${r.headline}\nI just launched it and I'm looking for honest feedback: what would you improve, and would you pay for it?\n${l}` },
			fr: { x: `Aujourd’hui je lance ${r.name} sur Undercut 🚀\n\n${r.headline}\n\nJ’ai raconté toute l’histoire (le début, mes premiers utilisateurs, les vrais chiffres). Un vote ou un commentaire m’aiderait beaucoup 🙏\n${l}`, li: `Je lance ${r.name} aujourd’hui.\n\n${r.headline}\n\nSur Undercut, j’ai partagé comment je l’ai construite : pourquoi j’ai commencé, comment j’ai eu mes premiers utilisateurs et ce qui la fait grandir. Si vous construisez des apps, vos retours honnêtes m’intéressent.\n\n👉 ${l}`, maker: `Bonjour ! Je suis ${r.founder}, j’ai construit ${r.name} : ${r.headline}\nJe viens de la lancer et je cherche des retours honnêtes : qu’amélioreriez-vous, et la paieriez-vous ?\n${l}` },
			es: { x: `Hoy lanzo ${r.name} en Undercut 🚀\n\n${r.headline}\n\nHe contado toda la historia (cómo empezó, mis primeros usuarios y los números reales). Un voto o un comentario me ayuda muchísimo 🙏\n${l}`, li: `Hoy lanzo ${r.name}.\n\n${r.headline}\n\nEn Undercut he contado cómo la construí: por qué empecé, cómo conseguí mis primeros usuarios y qué la hace crecer. Si tú también construyes apps, me encantaría tu feedback sincero.\n\n👉 ${l}`, maker: `¡Hola! Soy ${r.founder} y he construido ${r.name}: ${r.headline}\nLa acabo de lanzar y busco feedback sincero: ¿qué mejorarías y pagarías por ella?\n${l}` }
		}[lang];
	};
	let copied = $state('');
	const copy = (id: string, s: string) => navigator.clipboard?.writeText(s).then(() => ((copied = id), setTimeout(() => (copied = ''), 1600)));
	let busy = $state('');

	// the image to share: drawn in the browser (1200×630, the size every network shows well)
	async function download(r: Row) {
		const c = document.createElement('canvas');
		c.width = 1200;
		c.height = 630;
		const g = c.getContext('2d')!;
		g.fillStyle = '#0b0b0b';
		g.fillRect(0, 0, 1200, 630);
		const font = getComputedStyle(document.body).fontFamily || 'sans-serif';
		g.fillStyle = '#ffd76a';
		g.beginPath();
		g.roundRect(80, 70, 330, 52, 26);
		g.fill();
		g.fillStyle = '#000';
		g.font = `600 26px ${font}`;
		g.fillText(lang === 'en' ? '🚀 Launched on Undercut' : lang === 'fr' ? '🚀 Lancé sur Undercut' : '🚀 Lanzada en Undercut', 100, 105);
		const icon = await new Promise<HTMLImageElement | null>((res) => {
			if (!r.icon) return res(null);
			const i = new Image();
			i.crossOrigin = 'anonymous';
			i.onload = () => res(i);
			i.onerror = () => res(null);
			i.src = r.icon;
		});
		let x = 80;
		if (icon) {
			g.save();
			g.beginPath();
			g.roundRect(80, 180, 140, 140, 32);
			g.clip();
			g.drawImage(icon, 80, 180, 140, 140);
			g.restore();
			x = 250;
		}
		g.fillStyle = '#fff';
		g.font = `700 72px ${font}`;
		g.fillText(r.name.slice(0, 22), x, 270);
		g.fillStyle = 'rgba(255,255,255,.7)';
		g.font = `400 34px ${font}`;
		// the headline on up to 3 lines
		const words = r.headline.split(' ');
		let line = '';
		let y = 400;
		for (const w of words) {
			if (g.measureText(`${line}${w} `).width > 1040) {
				g.fillText(line.trim(), 80, y);
				line = '';
				y += 48;
				if (y > 496) break;
			}
			line += `${w} `;
		}
		if (y <= 496) g.fillText(line.trim(), 80, y);
		g.fillStyle = '#ffd76a';
		g.font = `600 30px ${font}`;
		g.fillText(`▲ ${r.votes}   ·   ${lang === 'en' ? `by ${r.founder}` : lang === 'fr' ? `par ${r.founder}` : `por ${r.founder}`}`, 80, 575);
		g.fillStyle = 'rgba(255,255,255,.5)';
		g.font = `500 26px ${font}`;
		g.textAlign = 'right';
		g.fillText('getundercut.app', 1120, 575);
		const a = document.createElement('a');
		try {
			a.href = c.toDataURL('image/png');
		} catch {
			return; // an icon from another site that blocks drawing: nothing to download
		}
		a.download = `${r.slug}-undercut.png`;
		a.click();
	}
</script>

<svelte:head><title>{T.title} · Undercut</title></svelte:head>

{#snippet row(r: Row, ranked: boolean)}
	<div class="card flex items-center gap-4 p-4 sm:p-5">
		{#if ranked}<span class="w-8 shrink-0 text-center text-lg">{medal(r.rank)}</span>{/if}
		<a href="/app/p/{r.slug}" class="group flex min-w-0 flex-1 items-center gap-4">
			{#if r.icon}<img src={r.icon} alt="" class="size-14 shrink-0 rounded-2xl border border-line" loading="lazy" />{:else}<span class="size-14 shrink-0 rounded-2xl bg-tile"></span>{/if}
			<span class="min-w-0">
				<span class="block truncate text-[17px] font-medium group-hover:underline">{r.name}</span>
				<span class="block truncate text-sm text-ink-2">{r.headline}</span>
				<span class="mt-1 block truncate text-xs text-muted">{T.by(r.founder)} · {r.genre} · <span class="inline-flex translate-y-[2px]"><Icon name="chat" size={15} /></span> {r.comments}</span>
			</span>
		</a>
		{#if r.live}
			<form method="POST" action="?/vote" use:enhance={() => { busy = r.slug; return async ({ update }) => { await update({ reset: false }); busy = ''; }; }}>
				<input type="hidden" name="slug" value={r.slug} />
				<button class="flex w-16 flex-col items-center rounded-2xl border px-2 py-2 text-sm transition-colors {r.mine ? 'border-ink bg-ink text-white' : 'border-line hover:border-ink'} disabled:cursor-not-allowed disabled:opacity-60" aria-label="{r.mine ? T.voted : T.vote} · {r.name}" title={data.member ? '' : T.onlyMembers} disabled={busy === r.slug || !data.member}>
					<span class="text-xs">{#if data.member}▲{:else}<Icon name="lock" size={13} />{/if}</span><span class="font-semibold tabular-nums">{r.votes}</span>
				</button>
			</form>
		{:else}
			<span class="shrink-0 rounded-full bg-tile px-3 py-1 text-xs text-muted">{fmt(r.day)}</span>
		{/if}
	</div>
{/snippet}

<section class="flex flex-col gap-8">
	<header class="flex flex-wrap items-end justify-between gap-4">
		<div class="flex flex-col gap-2">
			<h1 class="text-[40px] leading-tight font-semibold tracking-tight">{T.title}</h1>
			<p class="max-w-2xl text-[16px] leading-relaxed text-ink-2">{T.sub}</p>
		</div>
		<a href="/app/story" class="btn btn-primary"><span class="inline-flex translate-y-[2px]"><Icon name="rocket" size={15} /></span> {T.launch}</a>
	</header>

	{#if data.launched}<p class="rounded-2xl bg-good-bg px-5 py-4 text-[15px] font-medium text-good"><span class="inline-flex translate-y-[2px]"><Icon name="party" size={15} /></span> {T.launched}</p>{/if}
	{#each data.verifiedNoStory as m}<a href="/app/story?slug={m.slug}" class="rounded-2xl border-2 border-dashed border-[#e0b100] bg-[#fff8e1] px-5 py-4 text-[15px] font-medium hover:bg-[#fff1c2]"><span class="inline-flex translate-y-[2px]"><Icon name="rocket" size={15} /></span> {T.finish(m.name)}</a>{/each}

	<!-- a free launch: the case study is live; the ranking, the feedback and the kit come with the membership -->
	{#each data.ownFree as m (m.slug)}
		<section class="flex flex-col gap-5 rounded-[28px] bg-white p-6 shadow-sm sm:p-8">
			<div class="flex flex-wrap items-center gap-4">
				{#if m.icon}<img src={m.icon} alt="" class="size-16 rounded-[18px] border border-line" />{/if}
				<div class="min-w-0 flex-1">
					<p class="text-[13px] font-semibold text-[#8a6100] ">{T.yours}</p>
					<p class="truncate text-2xl font-semibold tracking-tight">{m.name}</p>
					<p class="mt-1 text-sm text-good">✓ {T.caseLive}</p>
				</div>
				<a href="/app/story?slug={m.slug}" class="text-sm text-muted underline">{T.edit}</a>
				<a href="/app/p/{m.slug}" class="btn btn-primary">{T.see}</a>
			</div>
			<div class="flex flex-col gap-3 rounded-2xl bg-ink p-5 text-white sm:p-6">
				<p class="flex items-center gap-2 font-semibold"><Icon name="lock" size={16} />{T.upTitle}</p>
				<ul class="grid gap-2 text-sm text-white/80 sm:grid-cols-3">{#each T.upItems as it}<li class="flex gap-2"><span class="text-[#ffd76a]">✓</span>{it}</li>{/each}</ul>
				<a href="/app/members" class="self-start rounded-full bg-[#ffd76a] px-5 py-2.5 text-sm font-medium text-black">{T.upCta}</a>
			</div>
		</section>
	{/each}

	<!-- your launch: status, comments and the kit -->
	{#each data.own as r (r.slug)}
		{@const P = posts(r)}
		{@const last = data.latest.find((x) => x.slug === r.slug)?.comments ?? []}
		<section class="flex flex-col gap-5 rounded-[28px] bg-white p-6 shadow-sm sm:p-8">
			<div class="flex flex-wrap items-center gap-4">
				{#if r.icon}<img src={r.icon} alt="" class="size-16 rounded-[18px] border border-line" />{/if}
				<div class="min-w-0 flex-1">
					<p class="text-[13px] font-semibold text-[#8a6100] ">{T.yours}</p>
					<p class="truncate text-2xl font-semibold tracking-tight">{r.name}</p>
				</div>
				<a href="/app/story?slug={r.slug}" class="text-sm text-muted underline">{T.edit}</a>
				<a href="/app/p/{r.slug}" class="btn btn-primary">{T.see}</a>
			</div>
			<div class="grid gap-3 sm:grid-cols-3">
				<div class="rounded-2xl bg-tile p-4"><p class="text-xs text-muted">{#if r.live}{T.live}{:else}<Icon name="calendar" size={14} />{/if}</p><p class="mt-1 text-lg font-semibold">{r.live ? (r.rank ? T.rank(r.rank) : T.live) : T.scheduled(fmt(r.day))}</p></div>
				<div class="rounded-2xl bg-tile p-4"><p class="text-xs text-muted">▲ {T.votes}</p><p class="big mt-1 text-3xl">{r.votes}</p></div>
				<div class="rounded-2xl bg-tile p-4"><p class="text-xs text-muted"><span class="inline-flex translate-y-[2px]"><Icon name="chat" size={15} /></span> {T.comments}</p><p class="big mt-1 text-3xl">{r.comments}</p></div>
			</div>
			<div class="flex flex-col gap-2">
				<p class="text-sm font-medium">{T.last}</p>
				{#each last as c}<blockquote class="rounded-2xl bg-[#fafaf8] p-3 text-sm text-ink-2">“{c.text}” <span class="text-xs text-muted">· {c.name}</span></blockquote>{:else}<p class="text-sm text-muted">{T.noComments}</p>{/each}
			</div>

			<div class="flex flex-col gap-4 border-t border-line pt-5">
				<div><p class="text-lg font-semibold"><span class="inline-flex translate-y-[2px]"><Icon name="megaphone" size={15} /></span> {T.kit}</p><p class="text-sm text-muted">{T.kitSub}</p></div>
				<div class="flex items-center gap-2 rounded-xl bg-tile p-3">
					<span class="text-xs text-muted">{T.link}</span>
					<code class="min-w-0 flex-1 truncate text-sm">{linkOf(r)}</code>
					<button type="button" class="text-sm font-medium underline" onclick={() => copy(`l-${r.slug}`, linkOf(r))}>{copied === `l-${r.slug}` ? T.copied : T.copy}</button>
				</div>
				<div class="grid gap-3 md:grid-cols-3">
					{#each [['x', P.x], ['li', P.li], ['maker', P.maker]] as [k, text]}
						<div class="flex flex-col gap-3 rounded-2xl bg-tile p-4">
							<p class="text-sm font-semibold">{T.posts[k as 'x' | 'li' | 'maker']}</p>
							<p class="line-clamp-5 text-xs leading-relaxed whitespace-pre-line text-ink-2">{text}</p>
							<button class="btn btn-primary mt-auto justify-center" onclick={() => copy(`${k}-${r.slug}`, text)}>{copied === `${k}-${r.slug}` ? T.copied : T.copy}</button>
						</div>
					{/each}
				</div>
				<div class="grid gap-3 md:grid-cols-2">
					<div class="flex flex-col items-start gap-3 rounded-2xl bg-tile p-4">
						<p class="text-sm font-semibold"><span class="inline-flex translate-y-[2px]"><Icon name="image" size={15} /></span> {T.image}</p>
						<button class="btn btn-primary" onclick={() => download(r)}>{T.download}</button>
					</div>
					<div class="flex flex-col gap-3 rounded-2xl bg-tile p-4">
						<p class="text-sm font-semibold"><span class="inline-flex translate-y-[2px]"><Icon name="tag" size={15} /></span> {T.badge}</p>
						<img src="/p/{r.slug}/badge.svg" alt="" height="34" class="self-start" />
						<div class="flex items-center gap-2"><code class="min-w-0 flex-1 truncate text-xs">{badge(r)}</code><button type="button" class="text-xs font-medium underline" onclick={() => copy(`b-${r.slug}`, badge(r))}>{copied === `b-${r.slug}` ? T.copied : T.copy}</button></div>
					</div>
				</div>
			</div>
		</section>
	{/each}

	<section class="flex flex-col gap-3">
		<div class="flex flex-wrap items-baseline justify-between gap-2">
			<h2 class="text-2xl font-semibold tracking-tight">{T.week}</h2>
			<p class="flex items-center gap-1 text-xs text-muted">{T.reset}{#if !data.member}<span>·</span><Icon name="lock" size={12} />{T.onlyMembers}{/if}</p>
		</div>
		{#each data.week as r (r.slug)}{@render row(r, true)}{:else}
			<a href="/app/story" class="rounded-[20px] border border-dashed border-black/20 p-8 text-center text-ink-2 hover:border-black/40">{T.empty}</a>
		{/each}
	</section>

	{#if data.upcoming.length}
		<section class="flex flex-col gap-3">
			<h2 class="text-2xl font-semibold tracking-tight">{T.upcoming}</h2>
			{#each data.upcoming as r (r.slug)}{@render row(r, false)}{/each}
		</section>
	{/if}

	{#if data.earlier.length}
		<section class="flex flex-col gap-3">
			<h2 class="text-2xl font-semibold tracking-tight">{T.earlier}</h2>
			{#each data.earlier as r (r.slug)}{@render row(r, false)}{/each}
		</section>
	{/if}
</section>
