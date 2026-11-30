<script lang="ts">
	// The idea of the day. Compact (landing, dashboard) or full (its own page). Every number comes from the reviews.
	import { kindOf } from '#lib/kinds.ts';
	type Copy = { name: string; title: string; oneLiner: string; problem: string; who: string; build: string[]; whyNow: string; ask: string };
	type Idea = {
		date: string;
		slug: string;
		kind: string;
		apps: { name: string; icon: string; slug: string; asks: number; users: number }[];
		scores: { demand: number; pain: number; failing: number; of: number; users: number };
		quotes: { text: string; stars: number; app: string; source: string; url: string; date: string }[];
		copy: Record<'en' | 'fr' | 'es', Copy>;
	};
	let { idea, lang = 'en', full = false, compact = false, href = '/idea', dark = false }: { idea: Idea; lang?: string; full?: boolean; compact?: boolean; href?: string; dark?: boolean } = $props();
	const L = {
		en: { label: 'Idea of the day', demand: 'reviews ask for it', pain: 'of them are 1–2★', failing: (n: number, of: number) => `${n} of ${of} apps fail at it`, users: 'ratings on these apps', problem: 'The problem', who: 'Who would pay', build: 'Build first', why: 'Why it’s still open', proof: 'Proof: real reviews', from: 'From the reviews of', open: 'See the full idea', start: 'Start this idea', market: 'Open the market', note: 'The numbers come from the reviews. The idea is written by AI from them: check it before you build.' },
		fr: { label: 'Idée du jour', demand: 'avis le demandent', pain: 'sont à 1–2★', failing: (n: number, of: number) => `${n} apps sur ${of} échouent`, users: 'notes sur ces apps', problem: 'Le problème', who: 'Qui paierait', build: 'À construire d’abord', why: 'Pourquoi c’est encore ouvert', proof: 'Preuve : de vrais avis', from: 'D’après les avis de', open: 'Voir l’idée complète', start: 'Lancer cette idée', market: 'Ouvrir le marché', note: 'Les chiffres viennent des avis. L’idée est rédigée par l’IA à partir d’eux : vérifiez avant de construire.' },
		es: { label: 'Idea del día', demand: 'reseñas lo piden', pain: 'son de 1–2★', failing: (n: number, of: number) => `${n} de ${of} apps fallan`, users: 'valoraciones en estas apps', problem: 'El problema', who: 'Quién pagaría', build: 'Qué construir primero', why: 'Por qué sigue libre', proof: 'Prueba: reseñas reales', from: 'Sacada de las reseñas de', open: 'Ver la idea completa', start: 'Empieza esta idea', market: 'Abrir el mercado', note: 'Las cifras salen de las reseñas. La idea la redacta la IA a partir de ellas: compruébala antes de construir.' }
	}[(lang as 'en' | 'fr' | 'es') in { en: 1, fr: 1, es: 1 } ? (lang as 'en' | 'fr' | 'es') : 'en'];
	const c = $derived(idea.copy[(lang as 'en' | 'fr' | 'es')] ?? idea.copy.en);
	const k = $derived(kindOf(idea.kind));
	const big = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}k` : String(n));
	const day = $derived(new Date(idea.date).toLocaleDateString(lang, { weekday: 'long', day: 'numeric', month: 'long' }));
	const src: Record<string, string> = { appstore: 'App Store', googleplay: 'Google Play', hackernews: 'Hacker News', github: 'GitHub', reddit: 'Reddit', trustpilot: 'Trustpilot' };
	const tone = $derived(dark ? { card: 'bg-ink text-white', muted: 'text-white/60', tile: 'bg-white/[0.07]', line: 'border-white/10' } : { card: 'bg-white border border-line', muted: 'text-muted', tile: 'bg-tile', line: 'border-line' });
</script>

<article class="flex flex-col gap-6 rounded-[24px] p-6 sm:p-8 {tone.card}">
	<div class="flex flex-wrap items-center gap-2 text-xs">
		<span class="rounded-full bg-[#ffd76a] px-2.5 py-1 font-semibold text-black">{L.label}</span>
		<span class="first-letter:uppercase {tone.muted}">{day}</span>
		<span class="ml-auto rounded-full px-2.5 py-1 font-medium" style="background:{k.bg};color:{k.fg}">{c.ask}</span>
	</div>

	<div>
		<p class="text-sm {tone.muted}">{c.name}</p>
		<h2 class="mt-1 leading-tight font-medium tracking-tight {compact ? 'text-[24px]' : 'text-[28px] sm:text-[34px]'}">{c.title}</h2>
		<p class="mt-3 max-w-2xl leading-relaxed {compact ? 'text-[15px]' : 'text-[16px]'} {dark ? 'text-white/80' : 'text-ink-2'}">{c.oneLiner}</p>
	</div>

	{#if compact}
		<p class="text-sm {tone.muted}"><b class={dark ? 'text-white' : 'text-ink'}>{idea.scores.demand}</b> {L.demand} · <b class={dark ? 'text-white' : 'text-ink'}>{idea.scores.pain}%</b> {L.pain} · {L.failing(idea.scores.failing, idea.scores.of)}</p>
	{:else}
	<!-- the numbers, all from the reviews -->
	<dl class="grid grid-cols-2 gap-2.5 md:grid-cols-4">
		<div class="rounded-2xl p-4 {tone.tile}"><dd class="big text-3xl">{idea.scores.demand}</dd><dt class="mt-1 text-xs {tone.muted}">{L.demand}</dt></div>
		<div class="rounded-2xl p-4 {tone.tile}"><dd class="big text-3xl">{idea.scores.pain}%</dd><dt class="mt-1 text-xs {tone.muted}">{L.pain}</dt></div>
		<div class="rounded-2xl p-4 {tone.tile}"><dd class="big text-3xl">{idea.scores.failing}/{idea.scores.of}</dd><dt class="mt-1 text-xs {tone.muted}">{L.failing(idea.scores.failing, idea.scores.of)}</dt></div>
		<div class="rounded-2xl p-4 {tone.tile}"><dd class="big text-3xl">{big(idea.scores.users)}</dd><dt class="mt-1 text-xs {tone.muted}">{L.users}</dt></div>
	</dl>

	<div class="flex flex-wrap items-center gap-2 text-xs {tone.muted}">
		<span>{L.from}</span>
		{#each idea.apps as a}
			<a href="/p/{a.slug}" class="inline-flex items-center gap-1.5 rounded-full py-1 pr-2.5 pl-1 hover:underline {tone.tile}">{#if a.icon}<img src={a.icon} alt="" class="size-5 rounded-md" />{/if}<span class={dark ? 'text-white/85' : 'text-ink'}>{a.name}</span><span>· {a.asks}</span></a>
		{/each}
	</div>
	{/if}

	{#if full}
		<div class="grid gap-4 md:grid-cols-2">
			<section class="rounded-2xl p-5 {tone.tile}"><h3 class="text-xs font-semibold tracking-wider uppercase {tone.muted}">{L.problem}</h3><p class="mt-2 leading-relaxed">{c.problem}</p></section>
			<section class="rounded-2xl p-5 {tone.tile}"><h3 class="text-xs font-semibold tracking-wider uppercase {tone.muted}">{L.who}</h3><p class="mt-2 leading-relaxed">{c.who}</p></section>
			<section class="rounded-2xl p-5 {tone.tile}">
				<h3 class="text-xs font-semibold tracking-wider uppercase {tone.muted}">{L.build}</h3>
				<ol class="mt-2 flex flex-col gap-2">{#each c.build as b, i}<li class="flex gap-3"><span class="big {tone.muted}">{i + 1}</span><span>{b}</span></li>{/each}</ol>
			</section>
			<section class="rounded-2xl p-5 {tone.tile}"><h3 class="text-xs font-semibold tracking-wider uppercase {tone.muted}">{L.why}</h3><p class="mt-2 leading-relaxed">{c.whyNow}</p></section>
		</div>
		{#if idea.quotes.length}
			<section class="flex flex-col gap-3">
				<h3 class="text-xs font-semibold tracking-wider uppercase {tone.muted}">{L.proof}</h3>
				<div class="grid gap-3 md:grid-cols-2">
					{#each idea.quotes as q}
						<figure class="rounded-2xl border p-4 {tone.line}">
							<blockquote class="text-[15px] leading-relaxed">“{q.text}”</blockquote>
							<figcaption class="mt-2 flex flex-wrap gap-x-2 text-xs {tone.muted}">
								{#if q.stars}<span class="text-[#e0a800]">{'★'.repeat(q.stars)}<span class="opacity-30">{'★'.repeat(5 - q.stars)}</span></span>{/if}
								<span>{q.app} · {src[q.source] ?? q.source} · {q.date}</span>
								{#if q.url}<a href={q.url} target="_blank" rel="noopener nofollow" class="underline">↗</a>{/if}
							</figcaption>
						</figure>
					{/each}
				</div>
			</section>
		{/if}
		<a href="/app/start?idea={idea.date}" class="self-start rounded-full bg-[#ffd76a] px-6 py-3 text-sm font-medium text-black">{L.start} →</a>
		<p class="text-xs {tone.muted}">{L.note}</p>
	{:else}
		<div class="flex flex-wrap gap-2">
			<a href="/app/start?idea={idea.date}" class="rounded-full bg-[#ffd76a] px-5 py-2.5 text-sm font-medium text-black">{L.start} →</a>
			<a href={href} class="rounded-full px-5 py-2.5 text-sm font-medium {dark ? 'bg-white/10 text-white' : 'border border-line'}">{L.open}</a>
		</div>
	{/if}
</article>
