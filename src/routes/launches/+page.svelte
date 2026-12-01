<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import SiteNav from '#lib/components/SiteNav.svelte';
	import { reveal } from '#lib/motion.ts';
	let { data } = $props();
	const L = $derived(
		{
			en: { title: 'Launches', sub: 'Indie apps launched on Undercut this week. Each one comes with its case study, told by its founder: how it started, its first users, what makes it grow.', week: 'This week', earlier: 'Earlier launches', empty: 'No launch yet this week. Be the first: it’s free.', launch: 'Launch your app', vote: 'Vote', voted: 'Voted', by: (n: string) => `by ${n}`, read: 'Read the case study', resets: 'The ranking: launches of the last 7 days, by votes. Undercut members vote.', join: '', upcoming: 'Coming soon' },
			fr: { title: 'Lancements', sub: 'Les apps indie lancées sur Undercut cette semaine. Chacune a son étude de cas, racontée par son fondateur : le début, les premiers utilisateurs, ce qui la fait grandir.', week: 'Cette semaine', earlier: 'Lancements précédents', empty: 'Aucun lancement cette semaine. Soyez le premier : c’est gratuit.', launch: 'Lancer votre app', vote: 'Voter', voted: 'Voté', by: (n: string) => `par ${n}`, read: 'Lire l’étude de cas', resets: 'Le classement : les lancements des 7 derniers jours, par votes. Les membres d’Undercut votent.', join: '', upcoming: 'Bientôt' },
			es: { title: 'Lanzamientos', sub: 'Las apps indie lanzadas en Undercut esta semana. Cada una viene con su case study, contado por su founder: cómo empezó, sus primeros usuarios y qué la hace crecer.', week: 'Esta semana', earlier: 'Lanzamientos anteriores', empty: 'Todavía no hay lanzamientos esta semana. Sé el primero: es gratis.', launch: 'Lanza tu app', vote: 'Votar', voted: 'Votado', by: (n: string) => `por ${n}`, read: 'Leer el case study', resets: 'El ranking: los lanzamientos de los últimos 7 días, por votos. Votan los miembros de Undercut.', join: '', upcoming: 'Próximamente' }
		}[(data.lang as 'en' | 'fr' | 'es') ?? 'en']
	);
	const medal = (i: number | null) => (i ? (['🥇', '🥈', '🥉'][i - 1] ?? `#${i}`) : '');
	const launchHref = '/launch';
</script>

<svelte:head>
	<title>{L.title} · Undercut</title>
	<meta name="description" content={L.sub} />
	<link rel="canonical" href="https://getundercut.app/launches" />
</svelte:head>

{#snippet row(r: (typeof data.week)[number], ranked: boolean)}
	<div class="group flex items-center gap-4 rounded-[20px] border border-line bg-white p-4 transition-colors hover:border-black/25 sm:p-5" use:reveal>
		{#if ranked}<span class="w-8 shrink-0 text-center text-lg">{medal(r.rank)}</span>{/if}
		<a href="/p/{r.slug}" class="flex min-w-0 flex-1 items-center gap-4">
			{#if r.icon}<img src={r.icon} alt="" class="size-14 shrink-0 rounded-2xl border border-line" loading="lazy" />{:else}<span class="size-14 shrink-0 rounded-2xl bg-tile"></span>{/if}
			<span class="min-w-0">
				<span class="block truncate text-[17px] font-medium group-hover:underline">{r.name}</span>
				<span class="block truncate text-sm text-ink-2">{r.headline}</span>
				<span class="mt-1 block truncate text-xs text-muted">{L.by(r.founder)} · {r.genre}{r.installs ? ` · ${r.installs}` : ''}{r.revenue ? ` · ${r.revenue}` : ''}</span>
			</span>
		</a>
		<span class="flex w-16 flex-col items-center rounded-2xl border border-line px-2 py-2 text-sm"><span class="text-xs">▲</span><span class="font-semibold tabular-nums">{r.votes}</span></span>
	</div>
{/snippet}

<div class="min-h-dvh bg-[#f6f6f4]" lang={data.lang}>
	<SiteNav signedIn={data.signedIn} lang={data.lang} />
	<main class="mx-auto flex max-w-[860px] flex-col gap-10 px-5 pt-32 pb-24 sm:px-8">
		<header class="flex flex-col gap-4" use:reveal>
			<h1 class="display text-5xl sm:text-6xl">{L.title}</h1>
			<p class="max-w-2xl text-[17px] leading-relaxed text-ink-2">{L.sub}</p>
			<a href={launchHref} class="btn btn-primary self-start"><span class="inline-flex translate-y-[2px]"><Icon name="rocket" size={15} /></span> {L.launch}</a>
		</header>

		<section class="flex flex-col gap-3">
			<div class="flex flex-wrap items-baseline justify-between gap-2">
				<h2 class="text-2xl font-medium tracking-tight">{L.week}</h2>
				<p class="text-xs text-muted">{L.resets}</p>
			</div>
			{#each data.week as r (r.slug)}{@render row(r, true)}{:else}
				<a href={launchHref} class="rounded-[20px] border border-dashed border-black/20 p-8 text-center text-ink-2 hover:border-black/40">{L.empty}</a>
			{/each}
		</section>

		{#if data.upcoming.length}
			<section class="flex flex-col gap-3">
				<h2 class="text-2xl font-medium tracking-tight">{L.upcoming}</h2>
				{#each data.upcoming as r (r.slug)}{@render row(r, false)}{/each}
			</section>
		{/if}

		{#if data.earlier.length}
			<section class="flex flex-col gap-3">
				<h2 class="text-2xl font-medium tracking-tight">{L.earlier}</h2>
				{#each data.earlier as r (r.slug)}{@render row(r, false)}{/each}
			</section>
		{/if}
	</main>
</div>
