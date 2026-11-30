<script lang="ts">
	// The whole idea of the day, in the case study's visual language: one colored section per question a builder asks.
	import SectionHead from '#lib/components/SectionHead.svelte';
	import { TONE } from '#lib/tones.ts';
	import { kindOf } from '#lib/kinds.ts';
	import { formatRange } from '#lib/estimate.ts';
	import type { DailyIdea } from '#lib/server/idea-of-day.ts';
	import type { Money } from '#lib/server/money.ts';
	import type { RedditAsks as RA } from '#lib/server/reddit-asks.ts';
	import RedditAsks from '#lib/components/RedditAsks.svelte';
	let { idea, lang = 'en', money = null, reddit = null, redditSearching = false, pages = [] }: { idea: DailyIdea; lang?: string; money?: Money | null; reddit?: RA | null; redditSearching?: boolean; pages?: string[] } = $props();
	const lg = $derived((['en', 'fr', 'es'].includes(lang) ? lang : 'en') as 'en' | 'fr' | 'es');
	const L = $derived(
		{
			en: { label: 'Idea of the day', demand: 'reviews ask for it', pain: 'of them are 1–2★', failing: (n: number, of: number) => `of ${of} apps fail at it`, users: 'ratings on these apps', from: 'From the reviews of', sec: { problem: 'The problem', who: 'Who would pay', money: 'Is there money?', why: 'Why now', build: 'First version', quotes: 'What people say' }, whoT: 'The people already paying for these apps', moneyT: { strong: 'Yes: people pay in this market', some: 'Some apps charge: there is a paying public', weak: 'Mostly free apps: hard to charge here', unknown: 'Not enough data yet' }, whyT: 'Why nobody has solved it yet', buildT: 'Build only this', buildSub: 'The smallest version that solves the problem. Everything else can wait.', quotesT: 'Real reviews, word for word', paid: 'Paid', iap: 'In-app purchases', free: 'Free', est: 'estimate', verified: 'verified', start: 'Start this idea', startSub: 'Your launch plan from this market: what to build, pricing, where your first users are, your first week and ready-to-paste prompts.', note: 'The numbers come from the reviews and the stores. The idea is written by AI from them: check it before you build.' },
			fr: { label: 'Idée du jour', demand: 'avis le demandent', pain: 'sont à 1–2★', failing: (n: number, of: number) => `apps sur ${of} échouent`, users: 'notes sur ces apps', from: 'D’après les avis de', sec: { problem: 'Le problème', who: 'Qui paierait', money: 'Y a-t-il de l’argent ?', why: 'Pourquoi maintenant', build: 'Première version', quotes: 'Ce que disent les gens' }, whoT: 'Les gens qui paient déjà ces apps', moneyT: { strong: 'Oui : les gens paient dans ce marché', some: 'Certaines apps font payer : il y a un public qui paie', weak: 'Surtout des apps gratuites : difficile de faire payer', unknown: 'Pas encore assez de données' }, whyT: 'Pourquoi personne ne l’a encore résolu', buildT: 'Construisez seulement ceci', buildSub: 'La plus petite version qui résout le problème. Le reste peut attendre.', quotesT: 'De vrais avis, mot pour mot', paid: 'Payante', iap: 'Achats intégrés', free: 'Gratuite', est: 'estimation', verified: 'vérifié', start: 'Lancer cette idée', startSub: 'Votre plan de lancement à partir de ce marché : quoi construire, les prix, où sont vos premiers utilisateurs, votre première semaine et des prompts prêts à coller.', note: 'Les chiffres viennent des avis et des stores. L’idée est rédigée par l’IA à partir d’eux : vérifiez avant de construire.' },
			es: { label: 'Idea del día', demand: 'reseñas lo piden', pain: 'son de 1–2★', failing: (n: number, of: number) => `de ${of} apps fallan en esto`, users: 'valoraciones en estas apps', from: 'Sacada de las reseñas de', sec: { problem: 'El problema', who: 'Quién pagaría', money: '¿Hay dinero?', why: 'Por qué ahora', build: 'Primera versión', quotes: 'Lo que dice la gente' }, whoT: 'La gente que ya paga por estas apps', moneyT: { strong: 'Sí: la gente paga en este mercado', some: 'Algunas apps cobran: hay un público que paga', weak: 'Casi todas son gratis: aquí es difícil cobrar', unknown: 'Todavía no hay datos suficientes' }, whyT: 'Por qué nadie lo ha resuelto todavía', buildT: 'Construye solo esto', buildSub: 'La versión más pequeña que resuelve el problema. Todo lo demás puede esperar.', quotesT: 'Reseñas reales, palabra por palabra', paid: 'De pago', iap: 'Compras en la app', free: 'Gratis', est: 'estimación', verified: 'verificado', start: 'Empieza esta idea', startSub: 'Tu plan de lanzamiento con este mercado: qué construir, precios, dónde están tus primeros usuarios, tu primera semana y prompts listos para pegar.', note: 'Las cifras salen de las reseñas y las tiendas. La idea la redacta la IA a partir de ellas: compruébala antes de construir.' }
		}[lg]
	);
	const c = $derived(idea.copy[lg] ?? idea.copy.en);
	const k = $derived(kindOf(idea.kind));
	const big = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}k` : String(n));
	const day = $derived(new Date(idea.date).toLocaleDateString(lg, { weekday: 'long', day: 'numeric', month: 'long' }));
	const src: Record<string, string> = { appstore: 'App Store', googleplay: 'Google Play', hackernews: 'Hacker News', github: 'GitHub', reddit: 'Reddit', trustpilot: 'Trustpilot' };
	const stars = (n: number) => '★'.repeat(n) + '☆'.repeat(Math.max(0, 5 - n));
	const levelColor = { strong: 'bg-good-bg text-good', some: 'bg-[#fff1c2] text-[#8a6100]', weak: 'bg-bad-bg text-bad', unknown: 'bg-tile text-muted' };
</script>

<div class="flex flex-col gap-5">
	<!-- hero: the idea and its numbers -->
	<header class="flex flex-col gap-6 rounded-[28px] bg-ink p-6 text-white sm:p-10">
		<div class="flex flex-wrap items-center gap-2 text-xs">
			<span class="rounded-full bg-[#ffd76a] px-2.5 py-1 font-semibold text-black">{L.label}</span>
			<span class="text-white/50 first-letter:uppercase">{day}</span>
			<span class="ml-auto rounded-full px-2.5 py-1 font-medium" style="background:{k.bg};color:{k.fg}">{c.ask}</span>
		</div>
		<div>
			<p class="text-sm text-white/60">{c.name}</p>
			<h1 class="mt-1 max-w-3xl text-[30px] leading-[1.12] font-semibold tracking-tight sm:text-[42px]">{c.title}</h1>
			<p class="mt-3 max-w-2xl text-[17px] leading-relaxed text-white/75">{c.oneLiner}</p>
		</div>
		<dl class="grid grid-cols-2 gap-2.5 md:grid-cols-4">
			<div class="rounded-2xl bg-white/[0.07] p-4"><dd class="big text-[34px] text-[#ffd76a]">{idea.scores.demand}</dd><dt class="mt-1 text-xs text-white/60">{L.demand}</dt></div>
			<div class="rounded-2xl bg-white/[0.07] p-4"><dd class="big text-[34px] text-[#ff8a8a]">{idea.scores.pain}%</dd><dt class="mt-1 text-xs text-white/60">{L.pain}</dt></div>
			<div class="rounded-2xl bg-white/[0.07] p-4"><dd class="big text-[34px]">{idea.scores.failing}</dd><dt class="mt-1 text-xs text-white/60">{L.failing(idea.scores.failing, idea.scores.of)}</dt></div>
			<div class="rounded-2xl bg-white/[0.07] p-4"><dd class="big text-[34px]">{big(idea.scores.users)}</dd><dt class="mt-1 text-xs text-white/60">{L.users}</dt></div>
		</dl>
		<div class="flex flex-wrap items-center gap-2 text-xs text-white/60">
			<span>{L.from}</span>
			{#each idea.apps as a}<svelte:element this={pages.includes(a.slug) ? 'a' : 'span'} href={pages.includes(a.slug) ? `/app/p/${a.slug}` : undefined} class="inline-flex items-center gap-1.5 rounded-full bg-white/[0.07] py-1 pr-2.5 pl-1 {pages.includes(a.slug) ? 'hover:bg-white/15' : ''}">{#if a.icon}<img src={a.icon} alt="" class="size-5 rounded-md" />{/if}<span class="text-white/90">{a.name}</span></svelte:element>{/each}
		</div>
	</header>

	<!-- problem + who would pay -->
	<div class="grid gap-5 md:grid-cols-2">
		<section class="card flex flex-col gap-4 border-t-4 p-6" style="border-top-color:{TONE.problem.bar}">
			<SectionHead tone="problem" eyebrow={L.sec.problem} />
			<p class="text-[17px] leading-relaxed">{c.problem}</p>
			{#if idea.quotes[0]}<blockquote class="rounded-2xl bg-bad-bg/60 p-4 text-sm leading-relaxed text-ink-2">“{idea.quotes[0].text}” <span class="block pt-1 text-xs text-[#e0a800]">{stars(idea.quotes[0].stars)} <span class="text-muted">· {idea.quotes[0].app}</span></span></blockquote>{/if}
		</section>
		<section class="card flex flex-col gap-4 border-t-4 p-6" style="border-top-color:{TONE.who.bar}">
			<SectionHead tone="who" eyebrow={L.sec.who} />
			<p class="text-[17px] leading-relaxed">{c.who}</p>
			<p class="mt-auto flex flex-wrap items-center gap-2 text-sm text-ink-2"><span class="big text-2xl text-ink">{big(idea.scores.users)}</span> {L.users}</p>
		</section>
	</div>

	<!-- is there money: the apps people already pay for -->
	{#if money?.apps.length}
		<section class="card flex flex-col gap-5 border-t-4 p-6 sm:p-8" style="border-top-color:{TONE.money.bar}">
			<div class="flex flex-wrap items-start justify-between gap-3">
				<SectionHead tone="money" eyebrow={L.sec.money} title={L.moneyT[money.level]} />
				<span class="rounded-full px-3 py-1 text-xs font-semibold {levelColor[money.level]}">{money.charging}/{money.apps.length} {lg === 'en' ? 'charge' : lg === 'fr' ? 'font payer' : 'cobran'}</span>
			</div>
			<div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
				{#each money.apps as x}
					<svelte:element this={x.page ? 'a' : 'div'} href={x.page ? `/app/p/${x.slug}` : undefined} class="flex flex-col gap-3 rounded-2xl border border-line p-4 {x.page ? 'hover:border-black/25' : ''}">
						<span class="flex items-center gap-2.5">{#if x.icon}<img src={x.icon} alt="" class="size-10 rounded-xl border border-line" />{/if}<span class="truncate font-medium">{x.name}</span></span>
						{#if x.revenue}
							<span><span class="big block text-2xl">{x.revenue}</span><span class="text-[11px] text-good">✓ {L.verified}</span></span>
						{:else if x.estimate}
							<span><span class="big block text-2xl">{formatRange(x.estimate, lg)}</span><span class="text-[11px] text-muted">{L.est}</span></span>
						{/if}
						<span class="mt-auto inline-flex self-start rounded-full px-2.5 py-1 text-xs font-medium {x.charges === 'free' ? 'bg-tile text-muted' : 'bg-good-bg text-good'}">{x.charges === 'paid' ? `${L.paid} · ${x.price}` : x.charges === 'iap' ? `${L.iap}${x.iap ? ` · ${x.iap}` : ''}` : x.charges === 'free' ? L.free : '—'}</span>
					</svelte:element>
				{/each}
			</div>
		</section>
	{/if}

	<!-- why now -->
	<section class="card flex flex-col gap-4 border-t-4 p-6 sm:p-8" style="border-top-color:{TONE.why.bar}">
		<SectionHead tone="why" eyebrow={L.sec.why} title={L.whyT} />
		<p class="max-w-3xl text-[17px] leading-relaxed">{c.whyNow}</p>
	</section>

	<!-- first version: only this -->
	<section class="card flex flex-col gap-5 border-t-4 p-6 sm:p-8" style="border-top-color:{TONE.build.bar}">
		<SectionHead tone="build" eyebrow={L.sec.build} title={L.buildT} sub={L.buildSub} />
		<ol class="grid gap-3 sm:grid-flow-col sm:grid-cols-2 sm:[grid-template-rows:repeat(var(--rows),auto)]" style="--rows:{Math.ceil(c.build.length / 2)}">
			{#each c.build as b, i}
				<li class="flex items-start gap-4 rounded-2xl p-4" style="background:{TONE.build.bg}">
					<span class="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-lg font-semibold" style="color:{TONE.build.fg}">{i + 1}</span>
					<span class="pt-1.5 text-[15px] leading-snug font-medium">{b}</span>
				</li>
			{/each}
		</ol>
	</section>

	<!-- what people say -->
	{#if idea.quotes.length}
		<section class="card flex flex-col gap-5 border-t-4 p-6 sm:p-8" style="border-top-color:{TONE.quotes.bar}">
			<SectionHead tone="quotes" eyebrow={L.sec.quotes} title={L.quotesT} />
			<div class="grid gap-3 md:grid-cols-2">
				{#each idea.quotes as q}
					<figure class="flex flex-col gap-2 rounded-2xl bg-tile p-4">
						<span class="text-sm text-[#e0a800]">{stars(q.stars)}</span>
						<blockquote class="text-[15px] leading-relaxed">“{q.text}”</blockquote>
						<figcaption class="mt-auto text-xs text-muted">{q.app} · {src[q.source] ?? q.source} · {q.date}{#if q.url} · <a href={q.url} target="_blank" rel="noopener nofollow" class="underline">↗</a>{/if}</figcaption>
					</figure>
				{/each}
			</div>
		</section>
	{/if}

	<RedditAsks asks={reddit?.asks ?? []} lang={lg} searching={redditSearching} />

	<!-- start it -->
	<a href="/app/start?idea={idea.date}" class="group flex flex-wrap items-center justify-between gap-4 rounded-[28px] bg-[#ffd76a] p-6 text-black sm:p-8">
		<span class="flex max-w-2xl flex-col gap-1"><span class="text-[24px] font-semibold tracking-tight">🚀 {L.start}</span><span class="text-[15px] text-black/70">{L.startSub}</span></span>
		<span class="rounded-full bg-black px-6 py-3 text-sm font-medium text-white group-hover:bg-black/80">{L.start} →</span>
	</a>
	<p class="text-xs text-muted">{L.note}</p>
</div>
