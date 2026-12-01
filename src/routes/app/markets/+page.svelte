<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import Icon from '#lib/components/Icon.svelte';
	import NicheBadge from '#lib/components/NicheBadge.svelte';
	import MarketMap from '#lib/components/MarketMap.svelte';
	import Pager from '#lib/components/Pager.svelte';
	import ZoneSelect from '#lib/components/ZoneSelect.svelte';
	import { marketsT, money, short } from '#lib/markets-i18n.ts';
	let { data } = $props();
	const T = $derived(marketsT(data.lang));

	// the first markets of the day are being made: check again every 5 s
	$effect(() => {
		if (!data.pending) return;
		const t = setInterval(() => invalidateAll(), 5000);
		return () => clearInterval(t);
	});

	let cat = $state('');
	let how = $state(false);
	const niches = $derived(data.pending ? [] : data.niches.filter((n) => !cat || n.genre === cat));
	// the niches in pages of 10 (back to the first page when the category changes)
	let pg = $state(0);
	$effect(() => {
		cat;
		pg = 0;
	});
	const pageNiches = $derived(niches.slice(pg * 10, pg * 10 + 10));
	const whyText = (n: { label: string | null; why: { rating?: number; year?: number; share?: number; count?: number } | null }) => {
		const w = n.why;
		if (!w) return '';
		if (w.rating) return T.why.rating(w.rating);
		if (w.year) return T.why.year(w.year);
		if (w.share) return T.why.share(w.share);
		if (n.label === 'crowded' && w.count) return T.why.crowded(w.count);
		if (n.label === 'open' && w.count) return T.why.open(w.count);
		return '';
	};
	const appHref = (a: { id: string; slug: string | null }) => (a.slug ? `/app/p/${a.slug}` : `/app/markets/a/${a.id}`);
</script>

<svelte:head><title>{T.title} · Undercut</title></svelte:head>

<section class="flex flex-col gap-10">
	<header class="flex flex-col gap-3">
		<h1 class="text-[40px] leading-tight font-semibold tracking-tight">{T.title}</h1>
		<p class="max-w-2xl text-[16px] leading-relaxed text-ink-2">{T.sub}</p>
		<div class="flex flex-wrap items-center gap-2 text-sm">
			<span class="text-ink-2">{T.est}</span>
			<button class="rounded-full px-3 py-1 text-ink-2 underline decoration-black/20 underline-offset-4 hover:text-ink" onclick={() => (how = !how)} aria-expanded={how}>{T.how}</button>
			{#if !data.pending}<span class="text-muted">{T.updated(data.updated)}</span>{/if}
		</div>
		{#if how}<p class="max-w-2xl rounded-2xl bg-tile p-4 text-sm leading-relaxed text-ink-2">{T.howText}</p>{/if}
	</header>

	{#if data.pending}
		<div class="card flex items-start gap-4 p-6">
			<span class="mt-1 size-3 shrink-0 animate-pulse rounded-full bg-[#30a46c]"></span>
			<div class="flex flex-col gap-1">
				<p class="font-medium">{T.preparing}</p>
				{#if data.job.running}<p class="text-sm text-ink-2">{T.preparingText(data.job.done, data.job.total)}</p>{/if}
			</div>
		</div>
	{:else}
		<!-- rising this week -->
		<section class="flex flex-col gap-4">
			<div class="flex flex-col gap-1">
				<h2 class="flex items-center gap-2 text-xl font-medium tracking-tight"><span class="text-[#1e7a46]"><Icon name="trend" /></span>{T.rising}</h2>
				<p class="text-sm text-muted">{data.movers?.length && data.moverSpan ? T.risingText(data.moverSpan) : T.youngText}</p>
				<!-- where these apps rise: the countries of the zone -->
				<p class="text-xs text-muted">App Store · {data.countries.join(', ')}</p>
			</div>
			<div class="self-start"><ZoneSelect zones={data.zones} zone={data.zone} /></div>
			{#if data.movers?.length}
				<div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
					{#each data.movers as m (m.id)}
						<a href={appHref(m.app!)} class="card flex items-center gap-3 p-4 hover:border-black/20">
							<img src={m.app!.icon} alt="" class="size-12 shrink-0 rounded-xl border border-line" loading="lazy" />
							<span class="min-w-0 flex-1">
								<span class="block truncate font-medium">{m.app!.name}</span>
								<span class="block truncate text-xs text-muted">{m.app!.genre} · {money(m.app!.low, m.app!.high, data.lang)}</span>
							</span>
							<span class="shrink-0 rounded-full bg-[#e3f6ea] px-2.5 py-1 text-xs font-semibold text-[#1e7a46]">{m.from ? `#${m.from} → #${m.to}` : `${T.newIn} · #${m.to}`}</span>
						</a>
					{/each}
				</div>
			{:else if data.young?.length}
				<div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
					{#each data.young as m (m.id)}
						<a href={appHref(m.app!)} class="card flex items-center gap-3 p-4 hover:border-black/20">
							<img src={m.app!.icon} alt="" class="size-12 shrink-0 rounded-xl border border-line" loading="lazy" />
							<span class="min-w-0 flex-1">
								<span class="block truncate font-medium">{m.app!.name}</span>
								<span class="block truncate text-xs text-muted">{m.app!.genre} · {money(m.app!.low, m.app!.high, data.lang)}</span>
							</span>
							<span class="shrink-0 rounded-full bg-[#e3f6ea] px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-[#1e7a46]">{m.released && !isNaN(Date.parse(m.released)) ? `${T.out(new Date(m.released).toLocaleDateString(data.lang, { month: 'short', year: 'numeric' }))} · ` : ''}#{m.app!.rank}</span>
						</a>
					{/each}
				</div>
			{/if}
		</section>

		<!-- market map -->
		<section class="flex flex-col gap-4">
			<div class="flex flex-col gap-1">
				<h2 class="flex items-center gap-2 text-xl font-medium tracking-tight"><span class="text-[#3f51b5]"><Icon name="grid" /></span>{T.map}</h2>
				<p class="text-sm text-muted">{T.mapText(null)}</p>
			</div>
			<MarketMap cats={data.cats} lang={data.lang} bind:selected={cat} per={T.perMonth} on={data.on} store={`App Store · ${data.countries.join(", ")}`} spans={data.spanDays} zones={data.zones} zone={data.zone} />
		</section>

		<!-- niches -->
		<section class="flex flex-col gap-4">
			<div class="flex flex-col gap-1">
				<h2 class="flex items-center gap-2 text-xl font-medium tracking-tight"><span class="text-[#b45f06]"><Icon name="target" /></span>{T.niches}</h2>
				<p class="text-sm text-muted">{T.nichesText}</p>
			</div>
			<label class="relative self-start">
				<span class="sr-only">{T.niches}</span>
				<select bind:value={cat} class="appearance-none rounded-full border border-line bg-white py-2.5 pr-10 pl-4 text-sm font-medium hover:border-black/30 focus:border-ink focus:outline-none">
					<option value="">{T.all} · {data.niches.length}</option>
					{#each data.cats as c (c.genre)}<option value={c.genre}>{c.name} · {data.niches.filter((n) => n.genre === c.genre).length}</option>{/each}
				</select>
				<span class="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-muted">▾</span>
			</label>
			{#if niches.length}
				<div class="card divide-y divide-line overflow-hidden p-0">
					{#each pageNiches as n (n.key)}
						<a href="/app/markets/n/{n.key}" class="flex flex-col gap-3 p-4 hover:bg-black/[0.02] sm:flex-row sm:items-center sm:gap-5">
							<span class="flex min-w-0 flex-1 items-center gap-3">
								<span class="flex shrink-0 -space-x-2">
									{#each n.icons as ic, i (i)}<img src={ic} alt="" class="size-9 rounded-xl border-2 border-white bg-white" loading="lazy" />{/each}
								</span>
								<span class="min-w-0">
									<span class="flex flex-wrap items-center gap-2"><span class="font-medium">{n.name}</span><NicheBadge label={n.label} lang={data.lang} /></span>
									<span class="block truncate text-xs text-muted">{data.cats.find((c) => c.genre === n.genre)?.name} · {T.apps(n.count)}{whyText(n) ? ` · ${whyText(n)}` : ''}</span>
								</span>
							</span>
							<span class="grid shrink-0 grid-cols-3 gap-4 text-sm sm:w-[360px]">
								<span class="flex flex-col"><span class="text-[11px] text-muted">{T.total}</span><span class="font-semibold">{money(n.low, n.high, data.lang)}</span></span>
								<span class="flex flex-col"><span class="text-[11px] text-muted">{T.leader}</span><span class="font-semibold">{Math.round(n.topShare * 100)}%</span></span>
								<span class="flex flex-col"><span class="text-[11px] text-muted">{T.median}</span><span class="font-semibold">{short(n.median)}{T.perMonth}</span></span>
							</span>
						</a>
					{/each}
				</div>
				<Pager bind:page={pg} total={niches.length} lang={data.lang} />
			{:else}
				<p class="card p-6 text-sm text-ink-2">{T.none}</p>
			{/if}
		</section>
	{/if}
</section>
