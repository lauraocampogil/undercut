<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import NicheBadge from '#lib/components/NicheBadge.svelte';
	import Pager from '#lib/components/Pager.svelte';
	import { marketsT, money, short } from '#lib/markets-i18n.ts';
	let { data } = $props();
	const T = $derived(marketsT(data.lang));
	const n = $derived(data.niche);
	const why = $derived.by(() => {
		const w = n.why;
		if (!w) return '';
		if (w.rating) return T.why.rating(w.rating);
		if (w.year) return T.why.year(w.year);
		if (w.share) return T.why.share(w.share);
		if (n.label === 'crowded' && w.count) return T.why.crowded(w.count);
		if (n.label === 'open' && w.count) return T.why.open(w.count);
		return '';
	});
	const top = $derived(data.apps.slice(0, 5));
	const rest = $derived(data.apps.slice(5));
	let pg = $state(0);
	const restPage = $derived(rest.slice(pg * 10, pg * 10 + 10));
	const fmt = (x: number) => x.toLocaleString(data.lang);
	const href = (a: { id: string; slug: string | null }) => (a.slug ? `/app/p/${a.slug}` : `/app/markets/a/${a.id}`);
</script>

<svelte:head><title>{n.name} · {T.title} · Undercut</title></svelte:head>

<section class="flex flex-col gap-8">
	<a href="/app/markets" class="self-start text-sm text-ink-2 hover:text-ink">{T.back}</a>
	<header class="flex flex-col gap-3">
		<p class="text-sm text-muted">{n.genre} · {T.apps(n.count)}</p>
		<h1 class="flex flex-wrap items-center gap-3 text-[36px] leading-tight font-semibold tracking-tight">{n.name}<NicheBadge label={n.label} lang={data.lang} /></h1>
		{#if why}<p class="max-w-2xl text-[16px] leading-relaxed text-ink-2">{why}</p>{/if}
	</header>

	<div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
		<div class="rounded-2xl bg-[#e3f6ea] p-4"><p class="text-[12px] text-[#1e7a46]">{T.total} · {T.est}</p><p class="mt-1 text-2xl font-semibold tracking-tight">{money(n.low, n.high, data.lang)}</p></div>
		<div class="rounded-2xl bg-tile p-4"><p class="text-[12px] text-muted">{T.leader}</p><p class="mt-1 text-2xl font-semibold tracking-tight">{Math.round(n.topShare * 100)}%</p></div>
		<div class="rounded-2xl bg-tile p-4"><p class="text-[12px] text-muted">{T.median}</p><p class="mt-1 text-2xl font-semibold tracking-tight">{short(n.median)}{T.perMonth}</p></div>
	</div>

	<section class="flex flex-col gap-3">
		<h2 class="text-xl font-medium tracking-tight">{T.top5}</h2>
		<div class="card divide-y divide-line overflow-hidden p-0">
			{#each top as a, i (a.id)}
				<a href={href(a)} class="flex items-center gap-3 p-4 hover:bg-black/[0.02]">
					<span class="w-5 shrink-0 text-center text-sm font-semibold text-muted">{i + 1}</span>
					<img src={a.icon} alt="" class="size-12 shrink-0 rounded-xl border border-line" loading="lazy" />
					<span class="min-w-0 flex-1">
						<span class="block truncate font-medium">{a.name}</span>
						<span class="block truncate text-xs text-muted">{T.rank(a.rank, n.genre)}{a.rating && a.ratings ? ` · ${T.rating(a.rating, fmt(a.ratings))}` : ''}</span>
					</span>
					<span class="shrink-0 text-right text-sm font-semibold">{money(a.low, a.high, data.lang)}</span>
					{#if a.slug}<span class="hidden shrink-0 rounded-full bg-[#fff1c2] px-2 py-0.5 text-[11px] font-medium text-[#8a6100] sm:inline">Case study</span>{/if}
				</a>
			{/each}
		</div>
	</section>

	<a href="/app/analyses?url={encodeURIComponent(n.nameEn)}" class="group flex flex-col gap-3 rounded-[24px] bg-ink p-6 text-white sm:flex-row sm:items-center sm:justify-between">
		<span class="flex items-start gap-3">
			<span class="grid size-10 shrink-0 place-items-center rounded-xl bg-white/10 text-[#ffd76a]"><Icon name="bulb" /></span>
			<span class="flex flex-col gap-1"><span class="text-lg font-medium">{T.idea}</span><span class="text-sm text-white/60">{T.ideaText}</span></span>
		</span>
		<span class="self-start rounded-full bg-white px-5 py-2.5 text-sm font-medium text-black group-hover:bg-[#ffd76a] sm:self-auto">{T.ideaGo}</span>
	</a>

	{#if rest.length}
		<section class="flex flex-col gap-3">
			<h2 class="text-xl font-medium tracking-tight">{T.others} <span class="text-muted">· {rest.length}</span></h2>
			<div class="grid gap-2 sm:grid-cols-2">
				{#each restPage as a (a.id)}
					<a href={href(a)} class="card flex items-center gap-3 p-3 hover:border-black/20">
						<img src={a.icon} alt="" class="size-10 shrink-0 rounded-xl border border-line" loading="lazy" />
						<span class="min-w-0 flex-1"><span class="block truncate text-sm font-medium">{a.name}</span><span class="block truncate text-xs text-muted">{T.rank(a.rank, n.genre)}</span></span>
						<span class="shrink-0 text-xs font-semibold">{money(a.low, a.high, data.lang)}</span>
					</a>
				{/each}
			</div>
			<Pager bind:page={pg} total={rest.length} lang={data.lang} />
		</section>
	{/if}
</section>
