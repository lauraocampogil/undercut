<script lang="ts">
	import { onDestroy } from 'svelte';
	import { replaceState, goto } from '$app/navigation';
	import { enhance, applyAction } from '$app/forms';
	import ScanScreen from '#lib/components/ScanScreen.svelte';
	import DailyIdea from '#lib/components/DailyIdea.svelte';
	import { fly } from 'svelte/transition';
	import { page } from '$app/state';
	import { kindOf } from '#lib/kinds.ts';
	import { appT } from '#lib/app-i18n.ts';
	let { data, form } = $props();
	const t = $derived(appT(data.lang));
	const H = $derived(t.home);
	let busy = $state(false);
	let formEl = $state<HTMLFormElement>();
	// the field shows what was just typed; a failed run keeps it so it can be corrected
	let url = $state('');
	$effect.pre(() => {
		url = form?.input ?? data.prefill ?? '';
	});
	// the scan: real steps from the server while the analysis runs in the background
	let scanInput = $state('');
	// two ways in: your own product, or a kind of app to explore before building
	let mode = $state<'own' | 'idea'>(page.url.searchParams.get('mode') === 'own' ? 'own' : 'idea');
	$effect.pre(() => {
		if (form && 'mode' in form) mode = form.mode === 'idea' ? 'idea' : 'own';
	});
	let scanMode = $state<'own' | 'idea'>('own');
	let scanEvents = $state<any[]>([]);
	let scanError = $state<string | null>(null);
	let scanDone = $state(false);
	let polling = 0;
	async function follow(job: string) {
		const me = ++polling;
		while (me === polling) {
			await new Promise((r) => setTimeout(r, 700));
			const res = await fetch(`/app/analyses/scan?id=${job}`).catch(() => null);
			if (!res || me !== polling) continue;
			if (res.status === 404) {
				scanError = H.lost;
				return;
			}
			const j = await res.json();
			scanEvents = j.events;
			if (j.error) {
				scanError = j.error;
				return;
			}
			if (j.done) {
				scanDone = true;
				await new Promise((r) => setTimeout(r, 1800)); // let the top asks show for a moment
				if (me === polling) goto(`/app/analyses/${j.done}`);
				return;
			}
		}
	}
	// leaving the page stops following the scan: it goes on on the server and shows up in "your earlier searches",
	// but it never pulls you back here from another page
	onDestroy(() => polling++);
	function resetScan() {
		polling++;
		busy = false;
		scanEvents = [];
		scanError = null;
		scanDone = false;
	}
	const submit = () => {
		if (busy) return ({ cancel }: any) => cancel();
		busy = true;
		scanInput = url;
		scanMode = mode;
		scanEvents = [];
		scanError = null;
		scanDone = false;
		return async ({ result, update }: any) => {
			if (result.type === 'success' && result.data?.job) return void follow(result.data.job);
			busy = false;
			if (result.type === 'redirect') return void goto(result.location);
			await applyAction(result);
			await update({ reset: false });
		};
	};
	// coming from the site or the database with ?url=…: start once, then remove ?url= so going back never re-runs an old link
	let autoDone = false;
	$effect(() => {
		if (autoDone || !data.prefill || form || !formEl) return;
		autoDone = true;
		const u = new URL(page.url.href);
		u.searchParams.delete('url');
		replaceState(u, {});
		formEl.requestSubmit();
	});
	const X = $derived(
		{
			en: { title: 'What do you want to build?', sub: 'Type a kind of app. Undercut reads the small apps of that niche and shows you the gap nobody fills, whether people pay, and how to start.', ph: 'e.g. football workout app, budget app for students…', cta: 'Find the gap', try: 'Try', examples: ['Football workout app', 'Habit tracker', 'Recipe app'], searches: 'Your earlier searches', searchesSub: 'The niches you already explored with “What do you want to build?”: open one to see its gaps again, free.', gapsN: (n: number) => `${n} gap${n > 1 ? 's' : ''} found`, noGaps: 'No clear gap', caseStudy: 'Case study', none: 'Your searches will be here. Start with a niche above, or open today’s idea.', read: 'Case studies to read', all: 'All case studies', paid: 'Paid', iap: 'In-app purchases', free: 'Free', told: 'founder', launchT: 'Have an app?', launchS: 'Tell your story: we write its case study with your real numbers, free.', launch: 'Launch your app' },
			fr: { title: 'Que voulez-vous construire ?', sub: 'Tapez un type d’app. Undercut lit les petites apps de cette niche et vous montre le trou que personne ne comble, si les gens paient, et comment commencer.', ph: 'ex. app d’entraînement de foot, app de budget pour étudiants…', cta: 'Trouver le trou', try: 'Essayez', examples: ['App d’entraînement de foot', 'Suivi d’habitudes', 'App de recettes'], searches: 'Vos recherches précédentes', searchesSub: 'Les niches que vous avez déjà explorées avec « Que voulez-vous construire ? » : rouvrez-en une pour revoir ses trous, gratuitement.', gapsN: (n: number) => `${n} trou${n > 1 ? 's' : ''} trouvé${n > 1 ? 's' : ''}`, noGaps: 'Pas de trou net', caseStudy: 'Étude de cas', none: 'Vos recherches seront ici. Commencez par une niche ci-dessus, ou ouvrez l’idée du jour.', read: 'Études de cas à lire', all: 'Toutes les études', paid: 'Payante', iap: 'Achats intégrés', free: 'Gratuite', told: 'fondateur', launchT: 'Vous avez une app ?', launchS: 'Racontez votre histoire : on écrit son étude de cas avec vos vrais chiffres, gratuitement.', launch: 'Lancer votre app' },
			es: { title: '¿Qué quieres construir?', sub: 'Escribe un tipo de app. Undercut lee las apps pequeñas de ese nicho y te enseña el hueco que nadie llena, si la gente paga y cómo empezar.', ph: 'ej. app de fútbol de workout, app de presupuesto para estudiantes…', cta: 'Encontrar el hueco', try: 'Prueba', examples: ['App de fútbol de workout', 'Tracker de hábitos', 'App de recetas'], searches: 'Tus búsquedas anteriores', searchesSub: 'Los nichos que ya exploraste con «¿Qué quieres construir?»: ábrelos para volver a ver sus huecos, gratis.', gapsN: (n: number) => `${n} hueco${n > 1 ? 's' : ''} encontrado${n > 1 ? 's' : ''}`, noGaps: 'Sin hueco claro', caseStudy: 'Case study', none: 'Aquí aparecerán tus búsquedas. Empieza con un nicho arriba o abre la idea del día.', read: 'Case studies para leer', all: 'Todos los case studies', paid: 'De pago', iap: 'Compras dentro de la app', free: 'Gratis', told: 'founder', launchT: '¿Tienes una app?', launchS: 'Cuenta tu historia: escribimos su case study con tus números reales, gratis.', launch: 'Lanza tu app' }
		}[(data.lang as 'en' | 'fr' | 'es') ?? 'en']
	);
	const fmt = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : String(n));
</script>

<svelte:head><title>{t.nav.idea} · Undercut</title></svelte:head>

<section class="flex flex-col gap-10">
	<!-- 1. one question, one box: what do you want to build? -->
	<div class="flex flex-col gap-4">
		<p class="text-sm text-muted">{data.hello.date}{data.hello.name ? ` · ${H.hi} ${data.hello.name}` : ''}</p>
		<h1 class="text-[34px] leading-tight font-semibold tracking-tight sm:text-[44px]">{X.title}</h1>
		<p class="max-w-2xl text-[16px] leading-relaxed text-ink-2">{X.sub}</p>
		<form method="POST" action="?/analyze" bind:this={formEl} class="flex flex-col gap-2 rounded-[22px] border border-line bg-white p-2 shadow-[0_1px_0_rgba(0,0,0,0.03)] focus-within:border-black/30 sm:flex-row" use:enhance={submit}>
			<input type="hidden" name="mode" value={mode} />
			<label for="analyze-url" class="sr-only">{X.ph}</label>
			<input id="analyze-url" name="url" required bind:value={url} placeholder={mode === 'own' ? H.placeholder : X.ph} class="min-w-0 flex-1 rounded-2xl px-4 py-3.5 text-[16px] outline-none" readonly={busy} />
			<button class="btn btn-primary min-h-12 px-6 text-[15px]" aria-busy={busy} disabled={busy}>{busy ? H.scanning : X.cta}</button>
		</form>
		{#if form?.error}<p class="rounded-2xl bg-bad-bg px-4 py-3 text-sm text-bad">{form.error}{#if form && 'limited' in form && form.limited} <a href="/app/settings/billing" class="font-medium underline">{H.unlock}</a>{/if}</p>{/if}
		{#if !busy}
			<div class="flex flex-wrap items-center gap-2 text-sm">
				<span class="text-muted">{X.try}:</span>
				{#each X.examples as ex}
					<button type="button" class="rounded-full bg-tile px-3.5 py-1.5 hover:bg-black/[0.08]" onclick={() => { url = ex; mode = 'idea'; setTimeout(() => formEl?.requestSubmit(), 0); }}>{ex}</button>
				{/each}
				<span class="ml-auto text-xs text-muted">{H.left(data.left, data.limit)}</span>
			</div>
		{/if}
	</div>

	{#if busy}
		<div in:fly={{ y: 12, duration: 350 }}><ScanScreen {t} input={scanInput} market={scanMode === 'idea' ? scanInput : ''} events={scanEvents} error={scanError} done={scanDone} onretry={resetScan} /></div>
	{:else}
		<!-- 2. today's idea + your searches -->
		<div class="flex flex-col gap-8">
			{#if data.idea}<DailyIdea idea={data.idea} lang={data.lang} href="/app/idea" compact />{/if}
			<section class="flex flex-col gap-3">
				<div><h2 class="text-lg font-medium tracking-tight">{X.searches}</h2><p class="text-sm text-muted">{X.searchesSub}</p></div>
				{#if data.cards.filter((c) => c.market).length}
					<div class="card divide-y divide-line">
						{#each data.cards.filter((c) => c.market) as c (c.id)}
							<a href={c.market ? `/app/analyses/${c.id}` : `/app/p/${c.slug}`} class="flex items-center gap-3 px-4 py-3.5 hover:bg-[#fafaf8]">
								<span class="flex shrink-0 -space-x-2">
									{#each [{ icon: c.icon, name: c.name }, ...c.rivals.slice(0, 2)] as r}{#if r.icon}<img src={r.icon} alt="" class="size-8 rounded-lg border-2 border-white" />{:else}<span class="size-8 rounded-lg border-2 border-white bg-tile"></span>{/if}{/each}
								</span>
								<span class="min-w-0 flex-1">
									<span class="block truncate text-[15px] font-medium">{c.market || c.name}</span>
									<span class="block truncate text-xs text-muted">{c.market ? (c.gaps ? X.gapsN(c.gaps) : X.noGaps) : X.caseStudy}{c.top[0] ? ` · ${c.top[0].label}` : ''}</span>
								</span>
								<span class="text-muted">→</span>
							</a>
						{/each}
					</div>
				{:else}
					<p class="card p-5 text-sm leading-relaxed text-ink-2">{X.none}</p>
				{/if}
			</section>
		</div>

	{/if}
</section>

<style>
	.read-pulse {
		animation: readpulse 1.6s ease-in-out infinite;
	}
	@keyframes readpulse {
		0%,
		100% {
			transform: translateY(0);
			opacity: 1;
		}
		50% {
			transform: translateY(-5px);
			opacity: 0.6;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.read-pulse {
			animation: none;
		}
	}
</style>
