<script lang="ts">
	import Loading from '#lib/components/Loading.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import IdeaFull from '#lib/components/IdeaFull.svelte';
	import { onMount } from 'svelte';
	import { invalidateAll } from '$app/navigation';
	let { data } = $props();
	// the Reddit search arrives by itself (about 30 seconds the first time)
	onMount(() => {
		if (!data.redditSearching) return;
		let n = 0;
		const t = setInterval(async () => {
			n++;
			await invalidateAll();
			if (!data.redditSearching || n > 20) clearInterval(t);
		}, 5000);
		return () => clearInterval(t);
	});
	const T = $derived(
		{
			en: { title: 'Idea of the day', sub: 'Every day, one product idea the market already asks for, from real complaints of people who already pay for an app.', past: 'Past ideas', pastNote: 'Past ideas are in the paid plan.', none: 'Today’s idea is being prepared. Come back in a minute.', money: 'Is there money in this market?', mStrong: 'Yes: people pay in this market.', mSome: 'Some apps charge: there is a paying public.', mWeak: 'Mostly free apps: it’s hard to charge here.', paid: 'Paid', iap: 'In-app purchases', free: 'Free', case: 'Case study' },
			fr: { title: 'Idée du jour', sub: 'Chaque jour, une idée de produit que le marché demande déjà, tirée des vraies plaintes de gens qui paient déjà une app.', past: 'Idées précédentes', pastNote: 'Les idées précédentes sont dans l’offre payante.', none: 'L’idée du jour est en préparation. Revenez dans une minute.', money: 'Y a-t-il de l’argent dans ce marché ?', mStrong: 'Oui : les gens paient dans ce marché.', mSome: 'Certaines apps font payer : il y a un public qui paie.', mWeak: 'Surtout des apps gratuites : difficile de faire payer ici.', paid: 'Payante', iap: 'Achats intégrés', free: 'Gratuite', case: 'Étude de cas' },
			es: { title: 'Idea del día', sub: 'Cada día, una idea de producto que el mercado ya pide, sacada de quejas reales de gente que ya paga por una app.', past: 'Ideas anteriores', pastNote: 'Las ideas anteriores están en el plan de pago.', none: 'La idea de hoy se está preparando. Vuelve en un minuto.', money: '¿Hay dinero en este mercado?', mStrong: 'Sí: la gente paga en este mercado.', mSome: 'Algunas apps cobran: hay un público que paga.', mWeak: 'Casi todas son gratis: aquí es difícil cobrar.', paid: 'De pago', iap: 'Compras dentro de la app', free: 'Gratis', case: 'Case study' }
		}[(data.lang as 'en' | 'fr' | 'es') ?? 'en']
	);
</script>

<svelte:head><title>{T.title} · Undercut</title></svelte:head>

<section class="flex flex-col gap-10">
	{#if data.idea}
		<IdeaFull idea={data.idea} lang={data.lang} money={data.money} reddit={data.reddit} redditSearching={data.redditSearching} pages={data.pages} />
	{:else}
		<h1 class="text-[34px] font-medium tracking-tight">{T.title}</h1>
		<div class="card p-6"><Loading lines={4} text={T.none} /></div>
	{/if}
	{#if data.past.length}
		<section class="flex flex-col gap-3">
			<h2 class="text-xl font-medium tracking-tight">{T.past}</h2>
			<div class="card overflow-hidden">
				{#each data.past as p (p.date)}
					<a href="/app/idea/{p.date}" class="flex items-center gap-4 border-b border-line px-5 py-3.5 last:border-0 hover:bg-[#fafaf8]">
						<span class="w-24 shrink-0 text-xs text-muted">{p.date}</span>
						<span class="min-w-0 flex-1 truncate">{p.title[data.lang] ?? p.title.en}</span>
						{#if !data.full}<span class="text-xs text-muted"><span class="inline-flex translate-y-[2px]"><Icon name="lock" size={15} /></span> </span>{/if}
					</a>
				{/each}
			</div>
			{#if !data.full}<p class="text-xs text-muted">{T.pastNote}</p>{/if}
		</section>
	{/if}
</section>
