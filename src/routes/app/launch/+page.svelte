<script lang="ts">
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import { PUB } from '#lib/public-i18n.ts';
	let { data, form } = $props();
	const lang = $derived((data.lang as 'en' | 'fr' | 'es') ?? 'en');
	const D = $derived(PUB[lang]);
	const T = $derived(D.add);
	const L = $derived(
		{
			en: { title: 'Launch your app on Undercut', sub: 'Tell how you built it. We turn it into a case study with your real numbers from the stores, a link to your app, and a badge for your site. Free.', get: 'What you get', g1: 'A case study on Google, with a link to your app', g2: '“Told by the founder” in the case studies people browse for ideas', g3: 'A badge for your website', steps: ['Your app', 'Prove it’s yours', 'Tell your story'], step3: '3 · Tell your story', step3Sub: 'Short answers are fine. We only publish what you write: nothing is invented.', name: 'Your name', link: 'Your X, LinkedIn or site (optional, https://…)', revenue: 'Revenue, if you want to share it (e.g. $300/month)', started: 'How did it start? Why this app?', firstUsers: 'How did you get your first users?', growth: 'What makes it grow now?', stack: 'What is it built with?', advice: 'One piece of advice for someone starting', publish: 'Publish my case study', writing: 'Writing your case study…', short: 'Write a little more about how it started or your first users (a few sentences).', notYours: 'This product isn’t verified with your account.', told: 'Your case study is live', see: 'See the case study', edit: 'Edit my story', badge: 'Your badge' },
			fr: { title: 'Lancez votre app sur Undercut', sub: 'Racontez comment vous l’avez construite. On en fait une étude de cas avec vos vrais chiffres des stores, un lien vers votre app et un badge pour votre site. Gratuit.', get: 'Ce que vous obtenez', g1: 'Une étude de cas sur Google, avec un lien vers votre app', g2: '« Raconté par le fondateur » dans les études que les gens parcourent pour trouver des idées', g3: 'Un badge pour votre site', steps: ['Votre app', 'Prouvez qu’elle est à vous', 'Racontez votre histoire'], step3: '3 · Racontez votre histoire', step3Sub: 'Des réponses courtes suffisent. On publie seulement ce que vous écrivez : rien n’est inventé.', name: 'Votre nom', link: 'Votre X, LinkedIn ou site (facultatif, https://…)', revenue: 'Revenus, si vous voulez les partager (ex. 300 $/mois)', started: 'Comment ça a commencé ? Pourquoi cette app ?', firstUsers: 'Comment avez-vous eu vos premiers utilisateurs ?', growth: 'Qu’est-ce qui la fait grandir maintenant ?', stack: 'Avec quoi est-elle faite ?', advice: 'Un conseil pour quelqu’un qui commence', publish: 'Publier mon étude de cas', writing: 'On écrit votre étude…', short: 'Écrivez un peu plus sur le début ou vos premiers utilisateurs (quelques phrases).', notYours: 'Ce produit n’est pas vérifié avec votre compte.', told: 'Votre étude de cas est en ligne', see: 'Voir l’étude de cas', edit: 'Modifier mon histoire', badge: 'Votre badge' },
			es: { title: 'Lanza tu app en Undercut', sub: 'Cuenta cómo la construiste. La convertimos en un case study con tus números reales de las tiendas, un enlace a tu app y un badge para tu web. Gratis.', get: 'Lo que consigues', g1: 'Un case study en Google, con enlace a tu app', g2: '“Contado por el founder” en los case studies que la gente mira para buscar ideas', g3: 'Un badge para tu web', steps: ['Tu app', 'Demuestra que es tuya', 'Cuenta tu historia'], step3: '3 · Cuenta tu historia', step3Sub: 'Basta con respuestas cortas. Solo publicamos lo que escribes: no inventamos nada.', name: 'Tu nombre', link: 'Tu X, LinkedIn o web (opcional, https://…)', revenue: 'Ingresos, si quieres compartirlos (ej. 300 $/mes)', started: '¿Cómo empezó? ¿Por qué esta app?', firstUsers: '¿Cómo conseguiste tus primeros usuarios?', growth: '¿Qué la hace crecer ahora?', stack: '¿Con qué está hecha?', advice: 'Un consejo para alguien que empieza', publish: 'Publicar mi case study', writing: 'Escribiendo tu case study…', short: 'Escribe un poco más sobre cómo empezó o tus primeros usuarios (unas frases).', notYours: 'Este producto no está verificado con tu cuenta.', told: 'Tu case study está publicado', see: 'Ver el case study', edit: 'Editar mi historia', badge: 'Tu badge' }
		}[lang]
	);
	const Y = $derived(
		{
			en: { week2: 'Your week', weekSub: (d: number, n: number) => `${d} of ${n} tasks done`, steal: 'Users you can steal', stealSub: 'New bad reviews of your competitors: people looking for something better. Reach them with a helpful message.', reviewsN: (n: number) => `${n} bad reviews`, message: 'Message to send or post', post: 'Post', tactic: 'Tactic of the latest breakdown, for your app', tasks: 'Your 3 tasks this week', resultPh: 'Result (e.g. 120 views, 4 downloads)', save: 'Save', weekT: 'Get your week', weekS: 'Every Monday: the unhappy users of your competitors (and how to reach them), the tactic of the latest breakdown adapted to your app, and 3 tasks. About 30 seconds.', weekMake: 'Make my week', weekMaking: 'Reading your competitors…', lastWeek: (d: number, n: number) => `Last week: ${d} of ${n} tasks done.`, title: 'Your app', sub: 'The marketing of your own product, based on what really works for the apps around it.', ph: 'Your app: App Store / Google Play link or website', set: 'Add my app', notFound: 'We couldn’t find this app. Paste its App Store or Google Play link.', reading: 'Reading your app and the apps around it (about 20 seconds)…', case: 'Its case study', change: 'Change', plan: 'Your marketing plan', redo: 'Make it again', making: 'Writing your plan…', positioning: 'Your positioning', from: 'Works for', posts: '6 posts to start', month: 'Your first month', week: (n: number) => `Week ${n}.`, measure: 'Watch', prompt: 'Prompt: write your first 10 posts', planT: 'Get your marketing plan', planS: 'We read what works for the apps like yours (their channels, what they post, how they grew) and what your users love and hate. Then: 3 channels with exact tactics, 6 posts and your first month.', make: 'Make my plan', planError: 'The plan couldn’t be made. Try again in a minute.', launches: 'See this week’s launches' },
			fr: { week2: 'Votre semaine', weekSub: (d: number, n: number) => `${d} tâches sur ${n} faites`, steal: 'Des utilisateurs à récupérer', stealSub: 'Les nouveaux avis négatifs de vos concurrents : des gens qui cherchent mieux. Allez vers eux avec un message utile.', reviewsN: (n: number) => `${n} avis négatifs`, message: 'Message à envoyer ou publier', post: 'Post', tactic: 'La tactique du dernier breakdown, pour votre app', tasks: 'Vos 3 tâches de la semaine', resultPh: 'Résultat (ex. 120 vues, 4 téléchargements)', save: 'Enregistrer', weekT: 'Obtenez votre semaine', weekS: 'Chaque lundi : les utilisateurs mécontents de vos concurrents (et comment les toucher), la tactique du dernier breakdown adaptée à votre app, et 3 tâches. Environ 30 secondes.', weekMake: 'Faire ma semaine', weekMaking: 'On lit vos concurrents…', lastWeek: (d: number, n: number) => `La semaine dernière : ${d} tâches sur ${n} faites.`, title: 'Votre app', sub: 'Le marketing de votre propre produit, basé sur ce qui marche vraiment pour les apps autour.', ph: 'Votre app : lien App Store / Google Play ou site', set: 'Ajouter mon app', notFound: 'On n’a pas trouvé cette app. Collez son lien App Store ou Google Play.', reading: 'On lit votre app et les apps autour (environ 20 secondes)…', case: 'Son étude de cas', change: 'Changer', plan: 'Votre plan marketing', redo: 'Le refaire', making: 'On écrit votre plan…', positioning: 'Votre positionnement', from: 'Marche pour', posts: '6 posts pour commencer', month: 'Votre premier mois', week: (n: number) => `Semaine ${n}.`, measure: 'À suivre', prompt: 'Prompt : écrire vos 10 premiers posts', planT: 'Obtenez votre plan marketing', planS: 'On lit ce qui marche pour les apps comme la vôtre (leurs canaux, ce qu’elles publient, comment elles ont grandi) et ce que vos utilisateurs aiment et détestent. Puis : 3 canaux avec des tactiques précises, 6 posts et votre premier mois.', make: 'Faire mon plan', planError: 'Le plan n’a pas pu être fait. Réessayez dans une minute.', launches: 'Voir les lancements de la semaine' },
			es: { week2: 'Tu semana', weekSub: (d: number, n: number) => `${d} de ${n} tareas hechas`, steal: 'Usuarios que puedes robar', stealSub: 'Las malas reseñas nuevas de tus competidores: gente que busca algo mejor. Llega a ellos con un mensaje útil.', reviewsN: (n: number) => `${n} malas reseñas`, message: 'Mensaje para enviar o publicar', post: 'Post', tactic: 'La táctica del último breakdown, para tu app', tasks: 'Tus 3 tareas de esta semana', resultPh: 'Resultado (ej. 120 vistas, 4 descargas)', save: 'Guardar', weekT: 'Consigue tu semana', weekS: 'Cada lunes: los usuarios descontentos de tus competidores (y cómo llegar a ellos), la táctica del último breakdown adaptada a tu app y 3 tareas. Unos 30 segundos.', weekMake: 'Crear mi semana', weekMaking: 'Leyendo a tus competidores…', lastWeek: (d: number, n: number) => `La semana pasada: ${d} de ${n} tareas hechas.`, title: 'Tu app', sub: 'El marketing de tu propio producto, basado en lo que funciona de verdad a las apps parecidas.', ph: 'Tu app: enlace del App Store / Google Play o web', set: 'Añadir mi app', notFound: 'No encontramos esta app. Pega su enlace del App Store o Google Play.', reading: 'Leyendo tu app y las apps parecidas (unos 20 segundos)…', case: 'Su case study', change: 'Cambiar', plan: 'Tu plan de marketing', redo: 'Rehacerlo', making: 'Escribiendo tu plan…', positioning: 'Tu posicionamiento', from: 'Le funciona a', posts: '6 posts para empezar', month: 'Tu primer mes', week: (n: number) => `Semana ${n}.`, measure: 'Mide', prompt: 'Prompt: escribe tus 10 primeros posts', planT: 'Consigue tu plan de marketing', planS: 'Leemos lo que funciona a las apps como la tuya (sus canales, lo que publican, cómo crecieron) y lo que tus usuarios aman y odian. Y te damos 3 canales con tácticas exactas, 6 posts y tu primer mes.', make: 'Crear mi plan', planError: 'No se pudo crear el plan. Inténtalo en un minuto.', launches: 'Ver los lanzamientos de la semana' }
		}[lang]
	);
	const LX = $derived(
		{
			en: { launch: (n: string) => `Launch ${n} on Undercut`, see: (v: number) => `Your launch on Undercut · ▲ ${v}`, sub: 'Free: a page on Google, votes and feedback from builders. Do it in your first week.' },
			fr: { launch: (n: string) => `Lancez ${n} sur Undercut`, see: (v: number) => `Votre lancement sur Undercut · ▲ ${v}`, sub: 'Gratuit : une page sur Google, des votes et les retours de builders. À faire dès la première semaine.' },
			es: { launch: (n: string) => `Lanza ${n} en Undercut`, see: (v: number) => `Tu lanzamiento en Undercut · ▲ ${v}`, sub: 'Gratis: una página en Google, votos y feedback de builders. Hazlo en tu primera semana.' }
		}[lang]
	);
	// while the app is being read, the page refreshes by itself
	$effect(() => {
		if (!data.me || data.ready) return;
		const t = setInterval(() => invalidateAll(), 5000);
		return () => clearInterval(t);
	});
	let busy = $state('');
	const go = (name: string) => () => {
		busy = name;
		return async ({ update }: { update: (o?: { reset?: boolean }) => Promise<void> }) => {
			await update({ reset: false });
			busy = '';
		};
	};
	let copied = $state('');
	const copy = (id: string, text: string) => navigator.clipboard?.writeText(text).then(() => ((copied = id), setTimeout(() => (copied = ''), 1500)));
</script>

<svelte:head><title>{Y.title} · Undercut</title></svelte:head>


<section class="flex max-w-4xl flex-col gap-8">
	<header>
		<h1 class="text-[40px] leading-tight font-semibold tracking-tight">{Y.title}</h1>
		<p class="mt-1 max-w-2xl text-[16px] leading-relaxed text-ink-2">{Y.sub}</p>
	</header>

	<!-- 1. your app -->
	{#if !data.me}
		<form method="POST" action="?/setApp" use:enhance={go('setApp')} class="flex flex-col gap-2 rounded-[22px] border border-line bg-white p-2 sm:flex-row">
			<input name="url" class="min-w-0 flex-1 rounded-2xl px-4 py-3.5 text-[16px] outline-none" placeholder={Y.ph} value={form?.input ?? ''} required />
			<button class="btn btn-primary min-h-12 px-6" disabled={busy === 'setApp'}>{busy === 'setApp' ? '…' : Y.set}</button>
		</form>
		{#if form?.appError}<p class="rounded-2xl bg-bad-bg px-4 py-3 text-sm text-bad">{Y.notFound}</p>{/if}
	{:else}
		<div class="card flex flex-wrap items-center gap-4 p-5">
			{#if data.me.icon}<img src={data.me.icon} alt="" class="size-14 rounded-2xl border border-line" />{/if}
			<div class="min-w-0 flex-1">
				<p class="truncate text-lg font-medium">{data.me.name}</p>
				<p class="text-sm text-muted">{data.ready ? data.me.genre : Y.reading}</p>
			</div>
			{#if data.ready}<a href="/app/p/{data.me.slug}" class="text-sm underline">{Y.case}</a>{/if}
			<form method="POST" action="?/clearApp" use:enhance={go('clear')}><button class="text-xs text-muted underline">{Y.change}</button></form>
		</div>
		{#if data.ready}
			<a href={data.launched ? '/app/launches' : `/app/story?slug=${data.me.slug}`} class="flex items-center gap-3 rounded-2xl border-2 border-dashed border-[#e0b100] bg-[#fff8e1] px-5 py-4 hover:bg-[#fff1c2]">
				<span class="text-2xl">🚀</span>
				<span class="flex-1"><span class="block font-medium">{data.launched ? LX.see(data.launched.votes) : LX.launch(data.me.name)}</span><span class="block text-sm text-ink-2">{LX.sub}</span></span>
				<span>→</span>
			</a>
		{/if}

		<!-- 2. your week: users to steal, the tactic of the latest breakdown, 3 tasks -->
		{#if data.ready}
			{#if data.week && data.week.id === data.weekNow}
				{@const W = data.week}
				<section class="flex flex-col gap-5">
					<div class="flex flex-wrap items-end justify-between gap-3">
						<div>
							<h2 class="text-2xl font-medium tracking-tight">{Y.week2}</h2>
							<p class="text-sm text-muted">{Y.weekSub(W.tasks.filter((t) => t.done).length, W.tasks.length)}</p>
						</div>
					</div>

					{#if W.steal.length}
						<div class="flex flex-col gap-3">
							<h3 class="text-lg font-medium tracking-tight">🎯 {Y.steal}</h3>
							<p class="-mt-2 text-sm text-muted">{Y.stealSub}</p>
							{#each W.steal as st, i}
								<div class="card flex flex-col gap-3 p-5">
									<p class="flex flex-wrap items-center gap-2">{#if st.icon}<img src={st.icon} alt="" class="size-7 rounded-lg border border-line" />{/if}<b class="font-medium">{st.app}</b><span class="text-ink-2">· {st.label}</span><span class="ml-auto rounded-full bg-bad-bg px-2.5 py-0.5 text-xs text-bad">{Y.reviewsN(st.n)}</span></p>
									{#each st.quotes as q}<blockquote class="border-l-2 border-line pl-3 text-sm text-ink-2">“{q.text}” <span class="text-xs text-muted">· {'★'.repeat(q.stars)}</span></blockquote>{/each}
									<div class="grid gap-2 md:grid-cols-2">
										<div class="flex flex-col gap-2 rounded-2xl bg-tile p-4"><p class="text-xs font-medium text-muted">{Y.message}</p><p class="text-sm whitespace-pre-line">{st.message}</p><button type="button" class="self-start text-xs font-medium underline" onclick={() => copy(`m${i}`, st.message)}>{copied === `m${i}` ? T.copied : T.copy}</button></div>
										<div class="flex flex-col gap-2 rounded-2xl bg-tile p-4"><p class="text-xs font-medium text-muted">{Y.post}</p><p class="text-sm whitespace-pre-line">{st.post}</p><button type="button" class="self-start text-xs font-medium underline" onclick={() => copy(`p${i}`, st.post)}>{copied === `p${i}` ? T.copied : T.copy}</button></div>
									</div>
								</div>
							{/each}
						</div>
					{/if}

					{#if W.tactic}
						<div class="flex flex-col gap-4 rounded-[24px] bg-ink p-6 text-white sm:p-8">
							<p class="text-xs font-medium tracking-wide text-white/50 uppercase">{Y.tactic} · <a href="/app/p/{W.tactic.from.slug}" class="underline">Breakdown #{W.tactic.from.n} · {W.tactic.from.name}</a></p>
							<h3 class="text-[22px] leading-snug font-medium tracking-tight">{W.tactic.title}</h3>
							<p class="text-[15px] text-white/75">{W.tactic.why}</p>
							<ol class="flex flex-col gap-2">{#each W.tactic.steps as st, i}<li class="flex gap-3 text-[15px]"><span class="grid size-6 shrink-0 place-items-center rounded-full bg-[#ffd76a] text-xs font-semibold text-black">{i + 1}</span>{st}</li>{/each}</ol>
							{#if W.tactic.text}<div class="flex flex-col gap-2 rounded-2xl bg-white/[0.07] p-4"><p class="text-sm whitespace-pre-line text-white/85">{W.tactic.text}</p><button type="button" class="self-start text-xs font-medium text-[#ffd76a] underline" onclick={() => copy('tactic', W.tactic!.text)}>{copied === 'tactic' ? T.copied : T.copy}</button></div>{/if}
						</div>
					{/if}

					<div class="flex flex-col gap-3">
						<h3 class="text-lg font-medium tracking-tight">✅ {Y.tasks}</h3>
						{#each W.tasks as tk (tk.id)}
							<form method="POST" action="?/task" use:enhance={() => async ({ update }) => update({ reset: false, invalidateAll: true })} class="card flex flex-col gap-3 p-4 {tk.done ? 'opacity-70' : ''}">
								<input type="hidden" name="id" value={tk.id} />
								<label class="flex items-start gap-3 text-[15px]">
									<input type="checkbox" name="done" checked={tk.done} class="mt-1 size-4 accent-black" onchange={(e) => (e.currentTarget as HTMLInputElement).form?.requestSubmit()} />
									<span class={tk.done ? 'line-through' : ''}>{tk.text}</span>
								</label>
								{#if tk.post}<div class="flex flex-col gap-2 rounded-xl bg-tile p-3 text-sm"><p class="whitespace-pre-line">{tk.post}</p><button type="button" class="self-start text-xs font-medium underline" onclick={() => copy(tk.id, tk.post ?? '')}>{copied === tk.id ? T.copied : T.copy}</button></div>{/if}
								{#if tk.done}
									<div class="flex flex-wrap items-center gap-2 text-sm"><input name="result" value={tk.result} placeholder={Y.resultPh} class="input max-w-xs py-2" /><button class="text-xs font-medium underline">{Y.save}</button></div>
								{/if}
							</form>
						{/each}
					</div>
				</section>
			{:else}
				<form method="POST" action="?/week" use:enhance={go('week')} class="flex flex-col items-start gap-3 rounded-[24px] border-2 border-[#ffd76a] bg-[#fff8e1] p-6 sm:p-8">
					<p class="text-xl font-medium">{Y.weekT}</p>
					<p class="max-w-xl text-sm text-ink-2">{Y.weekS}</p>
					<button class="btn btn-primary" disabled={busy === 'week'}>{busy === 'week' ? Y.weekMaking : Y.weekMake}</button>
					{#if form?.weekError}<p class="text-sm text-bad">{Y.planError}</p>{/if}
					{#if data.past.length}<p class="text-xs text-muted">{Y.lastWeek(data.past[0].done, data.past[0].of)}</p>{/if}
				</form>
			{/if}
		{/if}

		<!-- 3. the marketing plan (the base) -->
		{#if data.plan}
			{@const P = data.plan}
			<details class="group flex flex-col gap-5" open={!data.week}>
				<summary class="flex cursor-pointer list-none flex-wrap items-end justify-between gap-3">
					<h2 class="text-2xl font-medium tracking-tight">{Y.plan} <span class="text-base text-muted transition group-open:rotate-90">›</span></h2>
					<form method="POST" action="?/plan" use:enhance={go('plan')}><button class="text-sm text-muted underline" disabled={busy === 'plan'}>{busy === 'plan' ? Y.making : Y.redo}</button></form>
				</summary>
				<div class="mt-5 flex flex-col gap-5">
				<div class="rounded-[24px] bg-ink p-6 text-white sm:p-8">
					<p class="text-xs font-medium tracking-wide text-white/50 uppercase">{Y.positioning}</p>
					<p class="mt-2 text-[22px] leading-snug font-medium tracking-tight">{P.positioning}</p>
					<ul class="mt-4 flex flex-col gap-1.5">{#each P.message as m}<li class="flex gap-2 text-[15px] text-white/80"><span class="text-[#ffd76a]">✓</span>{m}</li>{/each}</ul>
				</div>
				<div class="grid gap-3 md:grid-cols-3">
					{#each P.channels as c, i}
						<div class="card flex flex-col gap-3 p-5">
							<p class="flex items-center gap-2"><span class="grid size-6 place-items-center rounded-full bg-[#ffd76a] text-xs font-semibold">{i + 1}</span><span class="font-semibold">{c.channel}</span></p>
							<p class="text-sm text-ink-2">{c.why}</p>
							{#if c.from}<p class="text-xs text-muted">{Y.from} {c.from}</p>{/if}
							<ul class="flex flex-col gap-1.5 border-t border-line pt-3 text-sm">{#each c.tactics as tt}<li class="flex gap-2"><span class="text-muted">→</span>{tt}</li>{/each}</ul>
							<p class="mt-auto text-xs text-muted">{c.cadence}</p>
						</div>
					{/each}
				</div>
				<div class="grid gap-3 md:grid-cols-2">
					<div class="card flex flex-col gap-3 p-5">
						<p class="font-semibold">{Y.posts}</p>
						{#each P.posts as x}<p class="text-sm">“{x.hook}” <span class="text-xs text-muted">· {x.format}</span></p>{/each}
					</div>
					<div class="card flex flex-col gap-3 p-5">
						<p class="font-semibold">{Y.month}</p>
						{#each P.month as w, i}<p class="text-sm"><b class="font-medium">{Y.week(i + 1)}</b> {w}</p>{/each}
						<p class="mt-2 border-t border-line pt-3 text-xs text-muted">{Y.measure}: {P.measure.join(' · ')}</p>
					</div>
				</div>
				<div class="flex flex-col gap-3 rounded-2xl bg-tile p-5">
					<p class="font-semibold">{Y.prompt}</p>
					<p class="line-clamp-3 text-xs whitespace-pre-line text-ink-2">{P.prompt}</p>
					<button type="button" class="btn btn-primary self-start" onclick={() => copy('prompt', P.prompt)}>{copied === 'prompt' ? T.copied : T.copy}</button>
				</div>
				</div>
			</details>
		{:else if data.ready}
			<form method="POST" action="?/plan" use:enhance={go('plan')} class="flex flex-col items-start gap-3 rounded-[24px] bg-ink p-6 text-white sm:p-8">
				<p class="text-xl font-medium">{Y.planT}</p>
				<p class="max-w-xl text-sm text-white/70">{Y.planS}</p>
				<button class="rounded-full bg-[#ffd76a] px-5 py-2.5 text-sm font-medium text-black" disabled={busy === 'plan'}>{busy === 'plan' ? Y.making : Y.make}</button>
				{#if form?.planError}<p class="text-sm text-[#ff9b9b]">{Y.planError}</p>{/if}
			</form>
		{/if}
	{/if}

</section>
