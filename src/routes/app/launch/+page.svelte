<script lang="ts">
	import Loading from '#lib/components/Loading.svelte';
	import Icon from '#lib/components/Icon.svelte';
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
			en: { week2: 'Your week', weekSub: (d: number, n: number) => `${d} of ${n} tasks done`, steal: 'Users you can steal', stealSub: 'New bad reviews of your competitors: people looking for something better. Reach them with a helpful message.', reviewsN: (n: number) => `${n} bad reviews`, message: 'Message to send or post', post: 'Post', tactic: 'Tactic of the latest breakdown, for your app', tasks: 'Your 3 tasks this week', resultPh: 'Result (e.g. 120 views, 4 downloads)', save: 'Save', weekT: 'Get your week', weekS: 'Every Monday: the unhappy users of your competitors (and how to reach them), the tactic of the latest breakdown adapted to your app, and 3 tasks. About 30 seconds.', weekMake: 'Make my week', weekMaking: 'Reading your competitors…', lastWeek: (d: number, n: number) => `Last week: ${d} of ${n} tasks done.`, title: 'My marketing', sub: 'Grow your own app with what really works for the apps like it. One week at a time.', ph: 'Your app: App Store / Google Play link or website', set: 'Add my app', notFound: 'We couldn’t find this app. Paste its App Store or Google Play link.', reading: 'Reading your app and the apps around it (about 20 seconds)…', case: 'Its case study', change: 'Change', plan: 'Your marketing plan', redo: 'Make it again', making: 'Writing your plan…', positioning: 'Your positioning', from: 'Works for', posts: '6 posts to start', month: 'Your first month', week: (n: number) => `Week ${n}.`, measure: 'Watch', prompt: 'Prompt: write your first 10 posts', planT: 'Get your marketing plan', planS: 'We read what works for the apps like yours (their channels, what they post, how they grew) and what your users love and hate. Then: 3 channels with exact tactics, 6 posts and your first month.', make: 'Make my plan', planError: 'The plan couldn’t be made. Try again in a minute.', launches: 'See this week’s launches' },
			fr: { week2: 'Votre semaine', weekSub: (d: number, n: number) => `${d} tâches sur ${n} faites`, steal: 'Des utilisateurs à récupérer', stealSub: 'Les nouveaux avis négatifs de vos concurrents : des gens qui cherchent mieux. Allez vers eux avec un message utile.', reviewsN: (n: number) => `${n} avis négatifs`, message: 'Message à envoyer ou publier', post: 'Post', tactic: 'La tactique du dernier breakdown, pour votre app', tasks: 'Vos 3 tâches de la semaine', resultPh: 'Résultat (ex. 120 vues, 4 téléchargements)', save: 'Enregistrer', weekT: 'Obtenez votre semaine', weekS: 'Chaque lundi : les utilisateurs mécontents de vos concurrents (et comment les toucher), la tactique du dernier breakdown adaptée à votre app, et 3 tâches. Environ 30 secondes.', weekMake: 'Faire ma semaine', weekMaking: 'On lit vos concurrents…', lastWeek: (d: number, n: number) => `La semaine dernière : ${d} tâches sur ${n} faites.`, title: 'Mon marketing', sub: 'Faites grandir votre app avec ce qui marche vraiment pour les apps comme elle. Une semaine à la fois.', ph: 'Votre app : lien App Store / Google Play ou site', set: 'Ajouter mon app', notFound: 'On n’a pas trouvé cette app. Collez son lien App Store ou Google Play.', reading: 'On lit votre app et les apps autour (environ 20 secondes)…', case: 'Son étude de cas', change: 'Changer', plan: 'Votre plan marketing', redo: 'Le refaire', making: 'On écrit votre plan…', positioning: 'Votre positionnement', from: 'Marche pour', posts: '6 posts pour commencer', month: 'Votre premier mois', week: (n: number) => `Semaine ${n}.`, measure: 'À suivre', prompt: 'Prompt : écrire vos 10 premiers posts', planT: 'Obtenez votre plan marketing', planS: 'On lit ce qui marche pour les apps comme la vôtre (leurs canaux, ce qu’elles publient, comment elles ont grandi) et ce que vos utilisateurs aiment et détestent. Puis : 3 canaux avec des tactiques précises, 6 posts et votre premier mois.', make: 'Faire mon plan', planError: 'Le plan n’a pas pu être fait. Réessayez dans une minute.', launches: 'Voir les lancements de la semaine' },
			es: { week2: 'Tu semana', weekSub: (d: number, n: number) => `${d} de ${n} tareas hechas`, steal: 'Usuarios que puedes robar', stealSub: 'Las malas reseñas nuevas de tus competidores: gente que busca algo mejor. Llega a ellos con un mensaje útil.', reviewsN: (n: number) => `${n} malas reseñas`, message: 'Mensaje para enviar o publicar', post: 'Post', tactic: 'La táctica del último breakdown, para tu app', tasks: 'Tus 3 tareas de esta semana', resultPh: 'Resultado (ej. 120 vistas, 4 descargas)', save: 'Guardar', weekT: 'Consigue tu semana', weekS: 'Cada lunes: los usuarios descontentos de tus competidores (y cómo llegar a ellos), la táctica del último breakdown adaptada a tu app y 3 tareas. Unos 30 segundos.', weekMake: 'Crear mi semana', weekMaking: 'Leyendo a tus competidores…', lastWeek: (d: number, n: number) => `La semana pasada: ${d} de ${n} tareas hechas.`, title: 'Mi marketing', sub: 'Haz crecer tu app con lo que funciona de verdad a las apps parecidas. Una semana cada vez.', ph: 'Tu app: enlace del App Store / Google Play o web', set: 'Añadir mi app', notFound: 'No encontramos esta app. Pega su enlace del App Store o Google Play.', reading: 'Leyendo tu app y las apps parecidas (unos 20 segundos)…', case: 'Su case study', change: 'Cambiar', plan: 'Tu plan de marketing', redo: 'Rehacerlo', making: 'Escribiendo tu plan…', positioning: 'Tu posicionamiento', from: 'Le funciona a', posts: '6 posts para empezar', month: 'Tu primer mes', week: (n: number) => `Semana ${n}.`, measure: 'Mide', prompt: 'Prompt: escribe tus 10 primeros posts', planT: 'Consigue tu plan de marketing', planS: 'Leemos lo que funciona a las apps como la tuya (sus canales, lo que publican, cómo crecieron) y lo que tus usuarios aman y odian. Y te damos 3 canales con tácticas exactas, 6 posts y tu primer mes.', make: 'Crear mi plan', planError: 'No se pudo crear el plan. Inténtalo en un minuto.', launches: 'Ver los lanzamientos de la semana' }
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
	// a color and an icon per channel, so the plan reads at a glance (no brand logos)
	const kind = (name: string) => {
		const n = name.toLowerCase();
		if (/tiktok/.test(n)) return { fg: '#111111', bg: '#f1f1ef', icon: 'phone' };
		if (/insta|reel|carrus|carous/.test(n)) return { fg: '#c2185b', bg: '#fde8f1', icon: 'image' };
		if (/reddit|foro|forum|comunidad|communaut|community|discord/.test(n)) return { fg: '#d9480f', bg: '#fff0e6', icon: 'chat' };
		if (/youtube|vídeo|video/.test(n)) return { fg: '#c43d3d', bg: '#fde8e8', icon: 'phone' };
		if (/linkedin/.test(n)) return { fg: '#1a56db', bg: '#e6efff', icon: 'team' };
		if (/\bx\b|twitter|thread/.test(n)) return { fg: '#111111', bg: '#f1f1ef', icon: 'chat' };
		if (/email|newsletter|mail/.test(n)) return { fg: '#6a43d6', bg: '#efe9fd', icon: 'bell' };
		if (/seo|blog|google/.test(n)) return { fg: '#1e7a46', bg: '#e3f6ea', icon: 'search' };
		if (/influenc|creador|créateur|creator|ugc|partner/.test(n)) return { fg: '#b45f06', bg: '#fff0de', icon: 'star' };
		return { fg: '#3f51b5', bg: '#e9ecff', icon: 'megaphone' };
	};
	// one view at a time: this week (when there is one) or the plan
	let view = $state<'week' | 'plan'>(data.week && data.week.id === data.weekNow ? 'week' : data.plan ? 'plan' : 'week');
	let allSteal = $state(false);
	// an app that isn't verified as yours: the one just pasted, or the one saved before verification existed
	const verifyApp = $derived((form && 'verify' in form ? (form.verify as { slug: string; name: string; icon: string }) : null) ?? data.unverified);
	const Z = $derived(
		{
			en: { notYours: (n: string) => `Is ${n} yours?`, prove: 'My marketing is only for an app you work on. Prove it once (2 minutes): a code to an email on its domain, or a tag on its website.', proveBtn: 'Prove it’s mine', yours: 'Your verified apps', start: 'Add your app to get your marketing plan and your week', week: 'This week', plan: 'My plan', more: (n: number) => `See ${n} more`, prompt: 'Copy the prompt for your first 10 posts' },
			fr: { notYours: (n: string) => `${n} est à vous ?`, prove: 'Mon marketing est réservé à une app sur laquelle vous travaillez. Prouvez-le une fois (2 minutes) : un code envoyé à un email de son domaine, ou une balise sur son site.', proveBtn: 'Prouver que c’est la mienne', yours: 'Vos apps vérifiées', start: 'Ajoutez votre app pour recevoir votre plan marketing et votre semaine', week: 'Cette semaine', plan: 'Mon plan', more: (n: number) => `Voir ${n} de plus`, prompt: 'Copier le prompt pour vos 10 premiers posts' },
			es: { notYours: (n: string) => `¿${n} es tuya?`, prove: 'Mi marketing es solo para una app en la que trabajas. Demuéstralo una vez (2 minutos): un código a un email de su dominio o una etiqueta en su web.', proveBtn: 'Demostrar que es mía', yours: 'Tus apps verificadas', start: 'Añade tu app para recibir tu plan de marketing y tu semana', week: 'Esta semana', plan: 'Mi plan', more: (n: number) => `Ver ${n} más`, prompt: 'Copiar el prompt para tus 10 primeros posts' }
		}[lang]
	);
	let copied = $state('');
	const copy = (id: string, text: string) => navigator.clipboard?.writeText(text).then(() => ((copied = id), setTimeout(() => (copied = ''), 1500)));
</script>

<svelte:head><title>{Y.title} · Undercut</title></svelte:head>


<section class="flex max-w-4xl flex-col gap-8">
	<header class="flex flex-col gap-2">
		<h1 class="text-[40px] leading-tight font-semibold tracking-tight">{Y.title}</h1>
		<p class="max-w-2xl text-[16px] leading-relaxed text-ink-2">{Y.sub}</p>
	</header>

	{#if !data.me}
		<!-- 1. add your app: the only thing on the page until then -->
		<div class="flex flex-col gap-4 rounded-[28px] bg-[#e6efff] p-6 sm:p-8">
			<p class="flex items-center gap-3 text-lg font-medium"><span class="grid size-10 place-items-center rounded-xl bg-[#1a56db] text-white"><Icon name="rocket" size={18} /></span>{Z.start}</p>
			<form method="POST" action="?/setApp" use:enhance={go('setApp')} class="flex flex-col gap-2 rounded-[22px] bg-white p-2 sm:flex-row">
				<input name="url" class="min-w-0 flex-1 rounded-2xl px-4 py-3.5 text-[16px] outline-none" placeholder={Y.ph} value={form?.input ?? ''} required />
				<button class="btn btn-primary min-h-12 px-6" disabled={busy === 'setApp'}>{#if busy === 'setApp'}<span class="uc-spin"></span>{:else}{Y.set}{/if}</button>
			</form>
			{#if form?.appError}<p class="rounded-2xl bg-bad-bg px-4 py-3 text-sm text-bad">{Y.notFound}</p>{/if}
			{#if verifyApp}
				<!-- not verified as yours: prove it first -->
				<div class="flex flex-col gap-3 rounded-2xl bg-white p-4">
					<p class="flex items-center gap-3">{#if verifyApp.icon}<img src={verifyApp.icon} alt="" class="size-10 rounded-xl border border-line" />{/if}<span class="font-medium">{Z.notYours(verifyApp.name)}</span></p>
					<p class="text-sm text-ink-2">{Z.prove}</p>
					<a href="/app/story?slug={verifyApp.slug}" class="btn btn-primary self-start">{Z.proveBtn}</a>
				</div>
			{/if}
			{#if data.verified.length}
				<!-- the apps this account already verified -->
				<div class="flex flex-col gap-2">
					<p class="text-sm font-medium">{Z.yours}</p>
					<div class="flex flex-wrap gap-2">
						{#each data.verified as v (v.slug)}
							<form method="POST" action="?/pick" use:enhance={go('pick')}><input type="hidden" name="slug" value={v.slug} /><button class="flex items-center gap-2 rounded-full bg-white py-1.5 pr-4 pl-1.5 text-sm font-medium hover:bg-white/80">{#if v.icon}<img src={v.icon} alt="" class="size-7 rounded-full" />{/if}{v.name}</button></form>
						{/each}
					</div>
				</div>
			{/if}
		</div>
	{:else}
		<!-- your app, small -->
		<div class="flex flex-wrap items-center gap-3">
			<div class="flex min-w-0 flex-1 items-center gap-3 rounded-2xl bg-white px-4 py-3 shadow-[0_1px_0_rgba(0,0,0,0.04)]">
				{#if data.me.icon}<img src={data.me.icon} alt="" class="size-11 rounded-xl border border-line" />{/if}
				<div class="min-w-0 flex-1">
					<p class="truncate font-medium">{data.me.name}</p>
					{#if data.ready}<p class="truncate text-xs text-muted">{data.me.genre}</p>{:else}<Loading small text={Y.reading} />{/if}
				</div>
				{#if data.ready}<a href="/app/p/{data.me.slug}" class="text-sm text-ink-2 underline decoration-black/20 underline-offset-4">{Y.case}</a>{/if}
				<form method="POST" action="?/clearApp" use:enhance={go('clear')}><button class="text-xs text-muted underline">{Y.change}</button></form>
			</div>
			{#if data.ready}
				<a href={data.launched ? '/app/launches' : `/app/story?slug=${data.me.slug}`} class="flex items-center gap-2 rounded-2xl bg-[#fff1c2] px-4 py-3 text-sm font-medium text-[#8a6100] hover:bg-[#ffe9a3]" title={LX.sub}><Icon name="megaphone" size={16} />{data.launched ? LX.see(data.launched.votes) : LX.launch(data.me.name)}</a>
			{/if}
		</div>

		{#if data.ready}
			<!-- two views, one at a time: this week (what to do now) and my plan (the base) -->
			<nav class="flex gap-1 self-start rounded-full bg-black/[0.05] p-1 text-sm" aria-label={Y.title}>
				<button class="rounded-full px-4 py-2 {view === 'week' ? 'bg-white font-medium shadow-sm' : 'text-ink-2 hover:text-ink'}" onclick={() => (view = 'week')}><span class="inline-flex translate-y-[2px]"><Icon name="check" size={15} /></span> {Z.week}</button>
				<button class="rounded-full px-4 py-2 {view === 'plan' ? 'bg-white font-medium shadow-sm' : 'text-ink-2 hover:text-ink'}" onclick={() => (view = 'plan')}><span class="inline-flex translate-y-[2px]"><Icon name="target" size={15} /></span> {Z.plan}</button>
			</nav>

			{#if view === 'week'}
				{#if data.week && data.week.id === data.weekNow}
					{@const W = data.week}
					{@const done = W.tasks.filter((t) => t.done).length}
					<!-- the 3 tasks first, with a progress bar -->
					<section class="flex flex-col gap-4 rounded-[28px] bg-[#e3f6ea] p-6 sm:p-8">
						<div class="flex flex-wrap items-center justify-between gap-3">
							<p class="flex items-center gap-3 text-xl font-medium tracking-tight"><span class="grid size-10 place-items-center rounded-xl bg-[#30a46c] text-white"><Icon name="check" size={18} /></span>{Y.tasks}</p>
							<span class="text-sm font-medium text-[#1e7a46]">{Y.weekSub(done, W.tasks.length)}</span>
						</div>
						<span class="h-2 overflow-hidden rounded-full bg-white"><span class="block h-full rounded-full bg-[#30a46c] transition-all" style="width:{W.tasks.length ? (done / W.tasks.length) * 100 : 0}%"></span></span>
						{#each W.tasks as tk (tk.id)}
							<form method="POST" action="?/task" use:enhance={() => async ({ update }) => update({ reset: false, invalidateAll: true })} class="flex flex-col gap-3 rounded-2xl bg-white p-4 {tk.done ? 'opacity-70' : ''}">
								<input type="hidden" name="id" value={tk.id} />
								<label class="flex items-start gap-3 text-[15px]">
									<input type="checkbox" name="done" checked={tk.done} class="mt-1 size-4 accent-[#30a46c]" onchange={(e) => (e.currentTarget as HTMLInputElement).form?.requestSubmit()} />
									<span class={tk.done ? 'line-through' : ''}>{tk.text}</span>
								</label>
								{#if tk.post}<div class="flex flex-col gap-2 rounded-xl bg-tile p-3 text-sm"><p class="whitespace-pre-line">{tk.post}</p><button type="button" class="self-start text-xs font-medium underline" onclick={() => copy(tk.id, tk.post ?? '')}>{copied === tk.id ? T.copied : T.copy}</button></div>{/if}
								{#if tk.done}<div class="flex flex-wrap items-center gap-2 text-sm"><input name="result" value={tk.result} placeholder={Y.resultPh} class="input max-w-xs py-2" /><button class="text-xs font-medium underline">{Y.save}</button></div>{/if}
							</form>
						{/each}
					</section>

					{#if W.tactic}
						<!-- the tactic of the latest breakdown -->
						<section class="flex flex-col gap-4 rounded-[28px] bg-ink p-6 text-white sm:p-8">
							<p class="flex items-center gap-3 text-[13px] font-medium text-white/60 "><span class="grid size-10 place-items-center rounded-xl bg-[#ffd76a] text-black"><Icon name="bulb" size={18} /></span><span>{Y.tactic} · <a href="/app/p/{W.tactic.from.slug}" class="underline">{W.tactic.from.name}</a></span></p>
							<h3 class="text-[22px] leading-snug font-medium tracking-tight">{W.tactic.title}</h3>
							<p class="text-[15px] text-white/75">{W.tactic.why}</p>
							<ol class="flex flex-col gap-2">{#each W.tactic.steps as st, i}<li class="flex gap-3 text-[15px]"><span class="grid size-6 shrink-0 place-items-center rounded-full bg-[#ffd76a] text-xs font-semibold text-black">{i + 1}</span>{st}</li>{/each}</ol>
							{#if W.tactic.text}<div class="flex flex-col gap-2 rounded-2xl bg-white/[0.07] p-4"><p class="text-sm whitespace-pre-line text-white/85">{W.tactic.text}</p><button type="button" class="self-start text-xs font-medium text-[#ffd76a] underline" onclick={() => copy('tactic', W.tactic!.text)}>{copied === 'tactic' ? T.copied : T.copy}</button></div>{/if}
						</section>
					{/if}

					{#if W.steal.length}
						<!-- unhappy users of the competitors: one at a time, the rest on demand -->
						<section class="flex flex-col gap-4 rounded-[28px] bg-[#fde8e8] p-6 sm:p-8">
							<div class="flex flex-col gap-1">
								<p class="flex items-center gap-3 text-xl font-medium tracking-tight"><span class="grid size-10 place-items-center rounded-xl bg-[#e5484d] text-white"><Icon name="target" size={18} /></span>{Y.steal}</p>
								<p class="text-sm text-ink-2">{Y.stealSub}</p>
							</div>
							{#each W.steal.slice(0, allSteal ? W.steal.length : 1) as st, i}
								<div class="flex flex-col gap-3 rounded-2xl bg-white p-5">
									<p class="flex flex-wrap items-center gap-2">{#if st.icon}<img src={st.icon} alt="" class="size-7 rounded-lg border border-line" />{/if}<b class="font-medium">{st.app}</b><span class="text-ink-2">· {st.label}</span><span class="ml-auto rounded-full bg-bad-bg px-2.5 py-0.5 text-xs text-bad">{Y.reviewsN(st.n)}</span></p>
									{#each st.quotes.slice(0, 2) as q}<blockquote class="rounded-xl bg-[#fdf2f2] px-3 py-2 text-sm text-ink-2">“{q.text}”</blockquote>{/each}
									<div class="grid gap-2 md:grid-cols-2">
										<div class="flex flex-col gap-2 rounded-2xl bg-tile p-4"><p class="text-xs font-medium text-muted">{Y.message}</p><p class="text-sm whitespace-pre-line">{st.message}</p><button type="button" class="self-start text-xs font-medium underline" onclick={() => copy(`m${i}`, st.message)}>{copied === `m${i}` ? T.copied : T.copy}</button></div>
										<div class="flex flex-col gap-2 rounded-2xl bg-tile p-4"><p class="text-xs font-medium text-muted">{Y.post}</p><p class="text-sm whitespace-pre-line">{st.post}</p><button type="button" class="self-start text-xs font-medium underline" onclick={() => copy(`p${i}`, st.post)}>{copied === `p${i}` ? T.copied : T.copy}</button></div>
									</div>
								</div>
							{/each}
							{#if W.steal.length > 1 && !allSteal}<button class="self-start rounded-full bg-white px-4 py-2 text-sm font-medium hover:bg-white/80" onclick={() => (allSteal = true)}>{Z.more(W.steal.length - 1)}</button>{/if}
						</section>
					{/if}
				{:else}
					<form method="POST" action="?/week" use:enhance={go('week')} class="flex flex-col items-start gap-4 rounded-[28px] bg-[#e3f6ea] p-6 sm:p-8">
						<p class="flex items-center gap-3 text-xl font-medium tracking-tight"><span class="grid size-10 place-items-center rounded-xl bg-[#30a46c] text-white"><Icon name="calendar" size={18} /></span>{Y.weekT}</p>
						<p class="max-w-xl text-sm text-ink-2">{Y.weekS}</p>
						<button class="btn btn-primary" disabled={busy === 'week'}>{#if busy === 'week'}<span class="uc-spin mr-2"></span>{Y.weekMaking}{:else}{Y.weekMake}{/if}</button>
						{#if form?.weekError}<p class="text-sm text-bad">{Y.planError}</p>{/if}
						{#if data.past.length}<p class="text-xs text-muted">{Y.lastWeek(data.past[0].done, data.past[0].of)}</p>{/if}
					</form>
				{/if}
			{:else if data.plan}
				{@const P = data.plan}
				<!-- my plan: positioning, 3 channels, 6 posts, the first month -->
				<section class="flex flex-col gap-4 rounded-[28px] bg-ink p-6 text-white sm:p-8">
					<div class="flex flex-wrap items-center justify-between gap-3">
						<p class="flex items-center gap-3 text-[13px] font-medium text-white/60 "><span class="grid size-10 place-items-center rounded-xl bg-[#ffd76a] text-black"><Icon name="flag" size={18} /></span>{Y.positioning}</p>
						<form method="POST" action="?/plan" use:enhance={go('plan')}><button class="text-xs text-white/60 underline" disabled={busy === 'plan'}>{#if busy === 'plan'}<span class="uc-spin mr-2"></span>{Y.making}{:else}{Y.redo}{/if}</button></form>
					</div>
					<p class="text-[22px] leading-snug font-medium tracking-tight">{P.positioning}</p>
					<div class="flex flex-wrap gap-2">{#each P.message as m}<span class="rounded-full bg-white/10 px-3 py-1.5 text-sm text-white/85">✓ {m}</span>{/each}</div>
				</section>

				<div class="grid gap-3 md:grid-cols-3">
					{#each P.channels as c, i}
						{@const k = kind(c.channel)}
						<div class="flex flex-col overflow-hidden rounded-[24px] bg-white shadow-[0_1px_0_rgba(0,0,0,0.04)]">
							<div class="flex flex-col gap-3 p-5" style="background:{k.bg}">
								<p class="flex items-center gap-2.5"><span class="grid size-9 shrink-0 place-items-center rounded-xl text-white" style="background:{k.fg}"><Icon name={k.icon} size={17} /></span><span class="text-[17px] leading-tight font-semibold">{c.channel}</span></p>
								<p class="text-sm leading-relaxed text-ink-2">{c.why}</p>
								<div class="flex flex-wrap gap-1.5">
									{#if c.cadence}<span class="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs font-medium"><Icon name="calendar" size={12} />{c.cadence}</span>{/if}
									{#if c.from}<span class="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs text-ink-2"><Icon name="star" size={12} />{Y.from} {c.from}</span>{/if}
								</div>
							</div>
							<ol class="flex flex-col gap-3 p-5">
								{#each c.tactics as tt, j}<li class="flex gap-3 text-sm leading-relaxed"><span class="grid size-6 shrink-0 place-items-center rounded-full text-[11px] font-semibold text-white" style="background:{k.fg}">{j + 1}</span><span>{tt}</span></li>{/each}
							</ol>
						</div>
					{/each}
				</div>

				<section class="flex flex-col gap-4 rounded-[28px] bg-[#efe9fd] p-6 sm:p-8">
					<p class="flex items-center gap-3 text-xl font-medium tracking-tight"><span class="grid size-10 place-items-center rounded-xl bg-[#6a43d6] text-white"><Icon name="pen" size={18} /></span>{Y.posts}</p>
					<div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
						{#each P.posts as x, i}
							{@const k = kind(x.format)}
							<div class="flex flex-col gap-3 rounded-[20px] bg-white p-4">
								<span class="inline-flex items-center gap-1.5 self-start rounded-full px-2.5 py-1 text-[11px] font-semibold text-white" style="background:{k.fg}"><Icon name={k.icon} size={12} />{x.format}</span>
								<p class="flex-1 text-[16px] leading-snug font-medium">“{x.hook}”</p>
								<button type="button" class="self-start text-xs font-medium text-ink-2 underline" onclick={() => copy(`post${i}`, x.hook)}>{copied === `post${i}` ? T.copied : T.copy}</button>
							</div>
						{/each}
					</div>
					<button type="button" class="self-start rounded-full bg-[#6a43d6] px-4 py-2 text-sm font-medium text-white" onclick={() => copy('prompt', P.prompt)}>{copied === 'prompt' ? T.copied : Z.prompt}</button>
				</section>

				<section class="flex flex-col gap-5 rounded-[28px] bg-[#fff1c2] p-6 sm:p-8">
					<p class="flex items-center gap-3 text-xl font-medium tracking-tight"><span class="grid size-10 place-items-center rounded-xl bg-[#e0b100] text-white"><Icon name="calendar" size={18} /></span>{Y.month}</p>
					<ol class="grid gap-3 md:grid-cols-4">
						{#each P.month as w, i}
							<li class="flex flex-col gap-2 rounded-2xl bg-white p-4">
								<span class="flex items-center gap-2"><span class="grid size-7 shrink-0 place-items-center rounded-full text-xs font-semibold {i === 0 ? 'bg-ink text-white' : 'bg-[#fff1c2] text-[#8a6100]'}">{i + 1}</span><span class="text-[13px] font-semibold text-muted ">{Y.week(i + 1).replace(/\.$/, '')}</span></span>
								<span class="text-sm leading-relaxed">{w.replace(/^(semana|week|semaine)\s*\d+\s*[:.\-–]\s*/i, '')}</span>
							</li>
						{/each}
					</ol>
					{#if P.measure.length}
						<div class="flex flex-col gap-2">
							<p class="text-[13px] font-semibold text-[#8a6100] ">{Y.measure}</p>
							<div class="grid gap-2 sm:grid-cols-3">{#each P.measure as mz}<div class="flex items-start gap-2 rounded-2xl bg-white p-3 text-sm"><span class="mt-0.5 shrink-0 text-[#1e7a46]"><Icon name="chart" size={15} /></span>{mz}</div>{/each}</div>
						</div>
					{/if}
				</section>
			{:else}
				<form method="POST" action="?/plan" use:enhance={go('plan')} class="flex flex-col items-start gap-4 rounded-[28px] bg-ink p-6 text-white sm:p-8">
					<p class="flex items-center gap-3 text-xl font-medium"><span class="grid size-10 place-items-center rounded-xl bg-[#ffd76a] text-black"><Icon name="target" size={18} /></span>{Y.planT}</p>
					<p class="max-w-xl text-sm text-white/70">{Y.planS}</p>
					<button class="rounded-full bg-[#ffd76a] px-5 py-2.5 text-sm font-medium text-black" disabled={busy === 'plan'}>{#if busy === 'plan'}<span class="uc-spin mr-2"></span>{Y.making}{:else}{Y.make}{/if}</button>
					{#if form?.planError}<p class="text-sm text-[#ff9b9b]">{Y.planError}</p>{/if}
				</form>
			{/if}
		{/if}
	{/if}
</section>
