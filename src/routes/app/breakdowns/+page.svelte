<script lang="ts">
	import Loading from '#lib/components/Loading.svelte';
	import BreakdownTabs from '#lib/components/BreakdownTabs.svelte';
	let { data } = $props();
	const L = $derived(
		{
			en: { title: 'Breakdowns', sub: 'Every 3 days, one app taken apart: why it works, how it makes money, what it does on social media and what its users hate.', ep: (n: number) => `Breakdown #${n}`, how: (n: string) => `How ${n} works`, read: 'Read the breakdown', next: (d: number) => (d <= 0 ? 'Next breakdown: today' : d === 1 ? 'Next breakdown: tomorrow' : `Next breakdown in ${d} days`), archive: 'All breakdowns', search: 'Search an app or a topic', all: 'All', none: 'No breakdown matches.', first: 'The first breakdown is being written. Come back in a minute.', cases: (n: number) => `Looking for a specific app? Browse the ${n} case studies`, downloads: 'downloads', downloadsT: 'Downloads (Google Play)', revenue: 'Revenue', est: 'estimate' },
			fr: { title: 'Breakdowns', sub: 'Tous les 3 jours, une app décortiquée : pourquoi elle marche, comment elle gagne de l’argent, ce qu’elle fait sur les réseaux et ce que ses utilisateurs détestent.', ep: (n: number) => `Breakdown n° ${n}`, how: (n: string) => `Comment marche ${n}`, read: 'Lire le breakdown', next: (d: number) => (d <= 0 ? 'Prochain breakdown : aujourd’hui' : d === 1 ? 'Prochain breakdown : demain' : `Prochain breakdown dans ${d} jours`), archive: 'Tous les breakdowns', search: 'Chercher une app ou un sujet', all: 'Tous', none: 'Aucun breakdown ne correspond.', first: 'Le premier breakdown est en cours d’écriture. Revenez dans une minute.', cases: (n: number) => `Vous cherchez une app précise ? Parcourez les ${n} études de cas`, downloads: 'téléchargements', downloadsT: 'Téléchargements (Google Play)', revenue: 'Revenus', est: 'estimation' },
			es: { title: 'Breakdowns', sub: 'Cada 3 días, una app desmontada: por qué funciona, cómo gana dinero, qué hace en redes sociales y qué odian sus usuarios.', ep: (n: number) => `Breakdown #${n}`, how: (n: string) => `Cómo funciona ${n}`, read: 'Leer el breakdown', next: (d: number) => (d <= 0 ? 'Próximo breakdown: hoy' : d === 1 ? 'Próximo breakdown: mañana' : `Próximo breakdown en ${d} días`), archive: 'Todos los breakdowns', search: 'Busca una app o un tema', all: 'Todos', none: 'Ningún breakdown coincide.', first: 'Estamos escribiendo el primer breakdown. Vuelve en un minuto.', cases: (n: number) => `¿Buscas una app concreta? Mira los ${n} case studies`, downloads: 'descargas', downloadsT: 'Descargas (Google Play)', revenue: 'Ingresos', est: 'estimación' }
		}[(data.lang as 'en' | 'fr' | 'es') ?? 'en']
	);
	const date = (d: string) => new Date(d).toLocaleDateString(data.lang, { day: 'numeric', month: 'long' });
	const top = $derived(data.eps[0]);
	const rest = $derived(data.eps.slice(1));
	const nextIn = $derived(top ? Math.ceil((Date.parse(top.at) + 3 * 864e5 - Date.now()) / 864e5) : 0);

	// the archive: search + category, so it never becomes an endless scroll
	let q = $state('');
	let cat = $state('');
	const cats = $derived([...new Set(rest.map((e) => e.genre))].sort());
	const shown = $derived(rest.filter((e) => (!cat || e.genre === cat) && (!q || `${e.name} ${e.thesis} ${e.genre}`.toLowerCase().includes(q.toLowerCase()))));
</script>

<svelte:head><title>{L.title} · Undercut</title></svelte:head>

<section class="flex flex-col gap-10">
	<BreakdownTabs lang={data.lang} total={data.total} />
	<header class="flex flex-wrap items-end justify-between gap-4">
		<div class="flex flex-col gap-2">
			<h1 class="text-[40px] leading-tight font-semibold tracking-tight">{L.title}</h1>
			<p class="max-w-2xl text-[16px] leading-relaxed text-ink-2">{L.sub}</p>
		</div>
		{#if top}<span class="rounded-full bg-[#fff1c2] px-3.5 py-1.5 text-sm font-medium text-[#8a6100]">⏱ {L.next(nextIn)}</span>{/if}
	</header>

	{#if top}
		<a href="/app/p/{top.slug}" class="group grid gap-6 overflow-hidden rounded-[28px] bg-ink p-7 text-white sm:p-10 md:grid-cols-[1fr_auto]">
			<div class="flex flex-col gap-4">
				<p class="flex items-center gap-2 text-xs"><span class="rounded-full bg-[#ffd76a] px-2.5 py-1 font-semibold text-black">{L.ep(top.n)}</span><span class="text-white/50">{date(top.at)}</span></p>
				<p class="text-sm text-white/60">{top.name} · {top.genre}</p>
				<h2 class="max-w-3xl text-[30px] leading-[1.15] font-medium tracking-tight sm:text-[40px]">{top.thesis || L.how(top.name)}</h2>
				{#if top.summary && top.summary !== top.thesis}<p class="max-w-2xl text-[16px] leading-relaxed text-white/70">{top.summary}</p>{/if}
				{#if top.installs || top.revenue}
					<div class="flex flex-wrap gap-2">
						{#if top.revenue}<span class="flex flex-col rounded-2xl bg-white/[0.08] px-4 py-2.5"><span class="text-[11px] text-white/50">{L.revenue}{top.revenueEst ? ` · ${L.est}` : ''}</span><span class="text-lg font-semibold">{top.revenue}</span></span>{/if}
						{#if top.installs}<span class="flex flex-col rounded-2xl bg-white/[0.08] px-4 py-2.5"><span class="text-[11px] text-white/50">{L.downloadsT}</span><span class="text-lg font-semibold">{top.installs}</span></span>{/if}
					</div>
				{/if}
				<span class="mt-2 self-start rounded-full bg-white px-5 py-2.5 text-sm font-medium text-black group-hover:bg-[#ffd76a]">{L.read}</span>
			</div>
			{#if top.icon}<img src={top.icon} alt="" class="size-28 self-start rounded-[28px] border border-white/10 sm:size-36" />{/if}
		</a>
	{:else}
		<div class="card p-6"><Loading lines={4} text={L.first} /></div>
	{/if}

	{#if rest.length}
		<section class="flex flex-col gap-4">
			<div class="flex flex-wrap items-end justify-between gap-3">
				<h2 class="text-xl font-medium tracking-tight">{L.archive} <span class="text-muted">· {rest.length}</span></h2>
				{#if rest.length > 6}<input class="input w-full max-w-xs" placeholder={L.search} bind:value={q} />{/if}
			</div>
			{#if cats.length > 1}
				<div class="flex flex-wrap gap-2 text-sm">
					<button class="rounded-full px-3.5 py-1.5 {cat === '' ? 'bg-ink text-white' : 'bg-tile hover:bg-black/[0.08]'}" onclick={() => (cat = '')}>{L.all}</button>
					{#each cats as c}<button class="rounded-full px-3.5 py-1.5 {cat === c ? 'bg-ink text-white' : 'bg-tile hover:bg-black/[0.08]'}" onclick={() => (cat = cat === c ? '' : c)}>{c}</button>{/each}
				</div>
			{/if}
			<div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
				{#each shown as e (e.slug)}
					<a href="/app/p/{e.slug}" class="card group flex flex-col gap-3 p-4 hover:border-black/25">
						<span class="flex items-center gap-3">
							{#if e.icon}<img src={e.icon} alt="" class="size-11 shrink-0 rounded-xl border border-line" loading="lazy" />{/if}
							<span class="min-w-0"><span class="block text-xs text-muted">#{e.n} · {date(e.at)}</span><span class="block truncate font-medium">{e.name}</span></span>
						</span>
						<span class="line-clamp-2 text-[15px] leading-snug text-ink-2 group-hover:text-ink">{e.thesis || L.how(e.name)}</span>
						{#if e.revenue}<span class="mt-auto text-xs text-muted"><b class="font-semibold text-ink">{e.revenue}</b>{e.revenueEst ? ` · ${L.est}` : ''}</span>{/if}
					</a>
				{:else}
					<p class="text-sm text-muted">{L.none}</p>
				{/each}
			</div>
		</section>
	{/if}

</section>
