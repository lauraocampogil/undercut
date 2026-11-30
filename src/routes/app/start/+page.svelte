<script lang="ts">
	// "Start this idea": a launch plan from the real market, in the case study's visual language.
	import SectionHead from '#lib/components/SectionHead.svelte';
	import { TONE } from '#lib/tones.ts';
	import { page } from '$app/state';
	let { data } = $props();
	const lang = $derived(((data.lang as 'en' | 'fr' | 'es') ?? 'en') as 'en' | 'fr' | 'es');
	const T = $derived(
		{
			en: { title: 'Start this idea', loading: 'Writing your launch plan from the real market… about 20 seconds the first time.', failed: 'The plan could not be written right now. Reload in a minute.', names: 'Name ideas', sec: { market: 'The market today', build: 'First version', pricing: 'Pricing', users: 'Your first users', week: 'Your first week', apply: 'Build it with AI' }, marketT: 'The apps people already pay for', buildT: 'Build only this', buildSub: 'Everything else waits until people use it.', stack: 'Simple stack', pricingT: 'What to charge', usersT: 'Where to find them', weekT: '7 days to launch', weekSub: 'Tick each day as you go.', done: (d: number) => `${d} of 7 days done`, phases: ['Prepare', 'Build', 'Launch'], day: 'Day', prompts: 'Copy a prompt, paste it in Claude, ChatGPT, Lovable, Bolt or Cursor', pBuild: 'Build the first version', pLanding: 'Write your landing page', pUsers: 'Find your first 100 users', copy: 'Copy', copied: 'Copied ✓', price: 'Price', marketing: 'Marketing', note: 'Plan written by AI from the market data. Adapt it to you.' },
			fr: { title: 'Lancer cette idée', loading: 'Rédaction de votre plan de lancement à partir du vrai marché… environ 20 secondes la première fois.', failed: 'Le plan n’a pas pu être rédigé. Rechargez dans une minute.', names: 'Idées de nom', sec: { market: 'Le marché aujourd’hui', build: 'Première version', pricing: 'Prix', users: 'Vos premiers utilisateurs', week: 'Votre première semaine', apply: 'Construisez-le avec l’IA' }, marketT: 'Les apps que les gens paient déjà', buildT: 'Construisez seulement ceci', buildSub: 'Le reste attend que des gens l’utilisent.', stack: 'Stack simple', pricingT: 'Combien faire payer', usersT: 'Où les trouver', weekT: '7 jours pour lancer', weekSub: 'Cochez chaque jour au fur et à mesure.', done: (d: number) => `${d} jours sur 7 faits`, phases: ['Préparer', 'Construire', 'Lancer'], day: 'Jour', prompts: 'Copiez un prompt, collez-le dans Claude, ChatGPT, Lovable, Bolt ou Cursor', pBuild: 'Construire la première version', pLanding: 'Écrire votre landing page', pUsers: 'Trouver vos 100 premiers utilisateurs', copy: 'Copier', copied: 'Copié ✓', price: 'Prix', marketing: 'Marketing', note: 'Plan rédigé par l’IA à partir des données du marché. Adaptez-le à vous.' },
			es: { title: 'Empieza esta idea', loading: 'Escribiendo tu plan de lanzamiento con el mercado real… unos 20 segundos la primera vez.', failed: 'No se pudo escribir el plan ahora. Recarga en un minuto.', names: 'Ideas de nombre', sec: { market: 'El mercado hoy', build: 'Primera versión', pricing: 'Precios', users: 'Tus primeros usuarios', week: 'Tu primera semana', apply: 'Constrúyelo con IA' }, marketT: 'Las apps por las que la gente ya paga', buildT: 'Construye solo esto', buildSub: 'Todo lo demás espera a que la gente lo use.', stack: 'Stack sencillo', pricingT: 'Cuánto cobrar', usersT: 'Dónde encontrarlos', weekT: '7 días para lanzar', weekSub: 'Marca cada día cuando lo hagas.', done: (d: number) => `${d} de 7 días hechos`, phases: ['Prepara', 'Construye', 'Lanza'], day: 'Día', prompts: 'Copia un prompt y pégalo en Claude, ChatGPT, Lovable, Bolt o Cursor', pBuild: 'Construir la primera versión', pLanding: 'Escribir tu landing page', pUsers: 'Conseguir tus primeros 100 usuarios', copy: 'Copiar', copied: 'Copiado ✓', price: 'Precio', marketing: 'Marketing', note: 'Plan escrito por la IA con los datos del mercado. Adáptalo a ti.' }
		}[lang]
	);
	let copied = $state('');
	const copy = (id: string, s: string) => navigator.clipboard?.writeText(s).then(() => ((copied = id), setTimeout(() => (copied = ''), 1600)));

	// the week: 3 phases, each day can be ticked (kept in this browser)
	const key = $derived(`uc-start-${page.url.searchParams.get('idea') ?? `${page.url.searchParams.get('slug')}-${page.url.searchParams.get('gap')}`}`);
	let done = $state<boolean[]>([]);
	$effect(() => {
		try {
			done = JSON.parse(localStorage.getItem(key) ?? '[]');
		} catch {
			done = [];
		}
	});
	const tick = (i: number) => {
		const next = [...done];
		next[i] = !next[i];
		done = next;
		try {
			localStorage.setItem(key, JSON.stringify(next));
		} catch {
			/* private mode: kept until the page closes */
		}
	};
	const phaseOf = (i: number) => (i < 2 ? 0 : i < 5 ? 1 : 2);
	const PH = [TONE.why, TONE.build, TONE.who];
	const clean = (d: string) => d.replace(/^\s*(d[ií]a|day|jour|d)\s*\d+\s*[:.\-–]\s*/i, '');

	type Plan = NonNullable<Awaited<typeof data.plan>>;
	// ready-to-paste prompts, written in the reader's language (they carry the plan's real data)
	const prompts = (p: Plan) => {
		const mvp = p.mvp.map((f) => `- ${f.feature}: ${f.why}`).join('\n');
		const price = p.pricing.map((x) => `- ${x.plan}: ${x.price}`).join('\n');
		const market = p.market.map((m) => `- ${m.name}${m.pricing ? ` (${m.pricing})` : ''}`).join('\n') || '-';
		const users = p.firstUsers.map((u) => `- ${u.where}: ${u.how}`).join('\n');
		const P = {
			en: [
				`Write the landing page of a new product: "${p.title}". ${p.pitch}\n\nWhat it does first:\n${mvp}\n\nPricing:\n${price}\n\nThe apps it competes with:\n${market}\n\nA starting point you can improve: headline "${p.landing.headline}", subheadline "${p.landing.sub}".\n\nGive: a headline (max 9 words), a subheadline, 3 benefit blocks, a comparison line against the apps above, an FAQ of 4 questions and one call to action.`,
				`I am launching "${p.title}": ${p.pitch}\n\nWhere my first users probably are:\n${users}\n\nGive me a 30-day plan to get my first 100 users with no budget: the exact communities, hashtags and keywords, 5 post ideas, 1 short message I can send, and what to measure each week.`
			],
			fr: [
				`Écris la landing page d’un nouveau produit : « ${p.title} ». ${p.pitch}\n\nCe qu’il fait d’abord :\n${mvp}\n\nPrix :\n${price}\n\nLes apps concurrentes :\n${market}\n\nUn point de départ à améliorer : titre « ${p.landing.headline} », sous-titre « ${p.landing.sub} ».\n\nDonne : un titre (9 mots max), un sous-titre, 3 blocs de bénéfices, une ligne de comparaison avec les apps ci-dessus, une FAQ de 4 questions et un appel à l’action.`,
				`Je lance « ${p.title} » : ${p.pitch}\n\nOù sont sans doute mes premiers utilisateurs :\n${users}\n\nDonne-moi un plan de 30 jours pour avoir mes 100 premiers utilisateurs sans budget : les communautés, hashtags et mots-clés exacts, 5 idées de posts, 1 message court à envoyer, et quoi mesurer chaque semaine.`
			],
			es: [
				`Escribe la landing page de un producto nuevo: "${p.title}". ${p.pitch}\n\nLo que hace primero:\n${mvp}\n\nPrecios:\n${price}\n\nLas apps con las que compite:\n${market}\n\nUn punto de partida que puedes mejorar: titular "${p.landing.headline}", subtítulo "${p.landing.sub}".\n\nDame: un titular (máx. 9 palabras), un subtítulo, 3 bloques de beneficios, una línea de comparación con las apps de arriba, unas FAQ de 4 preguntas y una llamada a la acción.`,
				`Voy a lanzar "${p.title}": ${p.pitch}\n\nDónde están probablemente mis primeros usuarios:\n${users}\n\nDame un plan de 30 días para conseguir mis primeros 100 usuarios sin presupuesto: las comunidades, hashtags y palabras clave exactas, 5 ideas de posts, 1 mensaje corto que pueda enviar y qué medir cada semana.`
			]
		}[lang];
		return [
			{ id: 'build', title: T.pBuild, text: p.prompt },
			{ id: 'landing', title: T.pLanding, text: P[0] },
			{ id: 'users', title: T.pUsers, text: P[1] }
		];
	};
</script>

<svelte:head><title>{T.title} · Undercut</title></svelte:head>

<section class="flex flex-col gap-5">
	{#await data.plan}
		<h1 class="text-[34px] font-medium tracking-tight">{T.title}</h1>
		<div class="card flex items-center gap-3 p-6 text-sm text-ink-2"><span class="size-2 animate-pulse rounded-full bg-ink"></span>{T.loading}</div>
	{:then plan}
		{#if !plan}
			<h1 class="text-[34px] font-medium tracking-tight">{T.title}</h1>
			<p class="card p-6 text-sm text-ink-2">{T.failed}</p>
		{:else}
			<!-- hero -->
			<header class="flex flex-col gap-4 rounded-[28px] bg-ink p-6 text-white sm:p-10">
				<span class="self-start rounded-full bg-[#ffd76a] px-2.5 py-1 text-xs font-semibold text-black">🚀 {T.title}</span>
				<h1 class="max-w-3xl text-[30px] leading-[1.12] font-semibold tracking-tight sm:text-[42px]">{plan.title}</h1>
				<p class="max-w-2xl text-[17px] leading-relaxed text-white/75">{plan.pitch}</p>
				{#if plan.names.length}
					<div class="flex flex-wrap items-center gap-2 text-sm"><span class="text-white/50">{T.names}:</span>{#each plan.names as n}<span class="rounded-full bg-white/10 px-3 py-1">{n}</span>{/each}</div>
				{/if}
			</header>

			<!-- first version -->
			<section class="card flex flex-col gap-5 border-t-4 p-6 sm:p-8" style="border-top-color:{TONE.build.bar}">
				<SectionHead tone="build" eyebrow={T.sec.build} title={T.buildT} sub={T.buildSub} />
				<!-- 1, 2, 3 down the left column, then 4, 5, 6 on the right -->
				<ol class="grid gap-3 sm:grid-flow-col sm:grid-cols-2 sm:[grid-template-rows:repeat(var(--rows),auto)]" style="--rows:{Math.ceil(plan.mvp.length / 2)}">
					{#each plan.mvp as f, i}
						<li class="flex items-start gap-4 rounded-2xl p-4" style="background:{TONE.build.bg}">
							<span class="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-lg font-semibold" style="color:{TONE.build.fg}">{i + 1}</span>
							<span class="flex flex-col gap-1 pt-1"><span class="text-[15px] leading-snug font-semibold">{f.feature}</span><span class="text-sm leading-snug text-ink-2">{f.why}</span></span>
						</li>
					{/each}
				</ol>
				{#if plan.stack.length}
					<div class="flex flex-wrap items-center gap-2 border-t border-line pt-4 text-sm"><span class="text-muted">{T.stack}:</span>{#each plan.stack as s}<span class="rounded-full border border-line px-3 py-1">{s}</span>{/each}</div>
				{/if}
			</section>

			<!-- market + pricing -->
			<div class="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
				{#if plan.market.length}
					<section class="card flex flex-col gap-5 border-t-4 p-6" style="border-top-color:{TONE.market.bar}">
						<SectionHead tone="market" eyebrow={T.sec.market} title={T.marketT} />
						<div class="grid gap-3 sm:grid-cols-2">
							{#each plan.market as m}
								<a href="/app/p/{m.slug}" class="flex flex-col gap-2.5 rounded-2xl border border-line p-4 hover:border-black/25">
									<span class="flex items-center gap-2.5 font-medium">{#if m.icon}<img src={m.icon} alt="" class="size-9 rounded-xl border border-line" />{/if}<span class="truncate">{m.name}</span></span>
									{#if m.pricing}<span class="self-start rounded-full bg-good-bg px-2.5 py-1 text-xs font-medium text-good">{m.pricing}</span>{/if}
									{#if m.channels.length}<span class="flex flex-wrap gap-1">{#each m.channels.slice(0, 4) as ch}<span class="rounded-md px-1.5 py-0.5 text-[11px]" style="background:{TONE.users.bg};color:{TONE.users.fg}">{ch}</span>{/each}</span>{/if}
								</a>
							{/each}
						</div>
					</section>
				{/if}
				<section class="card flex flex-col gap-4 border-t-4 p-6" style="border-top-color:{TONE.money.bar}">
					<SectionHead tone="money" eyebrow={T.sec.pricing} title={T.pricingT} />
					{#each plan.pricing as p, i}
						<div class="rounded-2xl p-4 {i === plan.pricing.length - 1 ? 'bg-ink text-white' : 'bg-tile'}">
							<p class="flex items-baseline justify-between gap-3"><span class="font-medium">{p.plan}</span><span class="big text-2xl">{p.price}</span></p>
							<p class="mt-1 text-sm {i === plan.pricing.length - 1 ? 'text-white/70' : 'text-ink-2'}">{p.why}</p>
						</div>
					{/each}
				</section>
			</div>

			<!-- first users -->
			<section class="card flex flex-col gap-5 border-t-4 p-6 sm:p-8" style="border-top-color:{TONE.users.bar}">
				<SectionHead tone="users" eyebrow={T.sec.users} title={T.usersT} />
				<div class="grid gap-3 sm:grid-cols-2">
					{#each plan.firstUsers as u, i}
						<div class="flex flex-col gap-1.5 rounded-2xl p-4" style="background:{TONE.users.bg}">
							<p class="flex items-center gap-2 font-semibold" style="color:{TONE.users.fg}"><span class="grid size-6 place-items-center rounded-full bg-white text-xs">{i + 1}</span>{u.where}</p>
							<p class="text-sm leading-snug text-ink-2">{u.how}</p>
						</div>
					{/each}
				</div>
			</section>

			<!-- the week: 3 phases, tick each day -->
			{#if plan.week.length}
				{@const n = done.filter(Boolean).length}
				<section class="card flex flex-col gap-5 border-t-4 p-6 sm:p-8" style="border-top-color:{TONE.week.bar}">
					<div class="flex flex-wrap items-end justify-between gap-3">
						<SectionHead tone="week" eyebrow={T.sec.week} title={T.weekT} sub={T.weekSub} />
						<span class="text-sm font-medium">{T.done(n)}</span>
					</div>
					<div class="h-2.5 overflow-hidden rounded-full bg-tile"><div class="h-full rounded-full bg-[#30a46c] transition-all duration-500" style="width:{(n / plan.week.length) * 100}%"></div></div>
					<div class="flex flex-wrap gap-2 text-xs">{#each T.phases as ph, k}<span class="rounded-full px-2.5 py-1 font-medium" style="background:{PH[k].bg};color:{PH[k].fg}">{ph}</span>{/each}</div>
					<ol class="grid gap-3 sm:grid-flow-col sm:grid-cols-2 sm:[grid-template-rows:repeat(4,auto)]">
						{#each plan.week as d, i}
							{@const ph = PH[phaseOf(i)]}
							<li>
								<button type="button" onclick={() => tick(i)} class="flex h-full w-full flex-col gap-2 rounded-2xl border-2 p-4 text-left transition {done[i] ? 'border-[#30a46c] bg-good-bg' : 'border-transparent hover:border-black/10'}" style={done[i] ? '' : `background:${ph.bg}`}>
									<span class="flex items-center justify-between text-xs font-semibold" style="color:{done[i] ? '#1e7a46' : ph.fg}">{T.day} {i + 1}<span class="grid size-5 place-items-center rounded-md border-2 text-[11px] {done[i] ? 'border-[#30a46c] bg-[#30a46c] text-white' : 'border-current bg-white'}">{done[i] ? '✓' : ''}</span></span>
									<span class="text-[15px] leading-snug {done[i] ? 'text-muted line-through' : 'text-ink'}">{clean(d)}</span>
								</button>
							</li>
						{/each}
					</ol>
				</section>
			{/if}

			<!-- prompts: copy and paste, like in the case study -->
			<section class="card flex flex-col gap-5 border-t-4 p-6 sm:p-8" style="border-top-color:{TONE.apply.bar}">
				<SectionHead tone="apply" eyebrow={T.sec.apply} sub={T.prompts} />
				<div class="grid gap-3 md:grid-cols-3">
					{#each prompts(plan) as p}
						<div class="flex flex-col gap-3 rounded-2xl bg-tile p-4">
							<p class="text-sm font-semibold">{p.title}</p>
							<p class="line-clamp-4 text-xs leading-relaxed whitespace-pre-line text-ink-2">{p.text}</p>
							<button class="btn btn-primary mt-auto justify-center" onclick={() => copy(p.id, p.text)}>{copied === p.id ? T.copied : T.copy}</button>
						</div>
					{/each}
				</div>
			</section>
			<p class="text-xs text-muted">{T.note}</p>
		{/if}
	{/await}
</section>
