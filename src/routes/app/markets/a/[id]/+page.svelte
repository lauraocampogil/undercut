<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { marketsT, money } from '#lib/markets-i18n.ts';
	let { data } = $props();
	const T = $derived(marketsT(data.lang));
	const a = $derived(data.app);
	let how = $state(false);
</script>

<svelte:head><title>{a.name} · {T.title} · Undercut</title></svelte:head>

<section class="flex max-w-3xl flex-col gap-8">
	<button class="self-start text-sm text-ink-2 hover:text-ink" onclick={() => history.back()}>← {data.niche?.name ?? T.title}</button>

	<header class="flex items-start gap-4">
		<img src={a.icon} alt="" class="size-20 shrink-0 rounded-[22px] border border-line sm:size-24" />
		<div class="flex min-w-0 flex-col gap-1.5">
			<span class="self-start rounded-full bg-tile px-2.5 py-0.5 text-[12px] text-ink-2">{T.short}</span>
			<h1 class="text-[30px] leading-tight font-semibold tracking-tight">{a.name}</h1>
			<p class="text-sm text-muted">{a.seller} · {T.rank(a.rank, a.genre)}</p>
		</div>
	</header>
	<p class="text-sm text-ink-2">{T.shortText}</p>

	<div class="grid gap-3 sm:grid-cols-2">
		<div class="rounded-2xl bg-[#e3f6ea] p-5">
			<p class="text-[12px] text-[#1e7a46]">{T.est}</p>
			<p class="mt-1 text-[28px] font-semibold tracking-tight">{money(a.low, a.high, data.lang)}</p>
			<button class="mt-1 text-xs text-[#1e7a46] underline underline-offset-4" onclick={() => (how = !how)} aria-expanded={how}>{T.how}</button>
			{#if how}<p class="mt-2 text-xs leading-relaxed text-ink-2">{T.howText}</p>{/if}
		</div>
		<div class="flex flex-col gap-2 rounded-2xl bg-tile p-5 text-sm">
			{#if a.rating && a.ratings}<p class="flex items-center gap-2"><Icon name="star" size={15} />{T.rating(a.rating, a.ratings.toLocaleString(data.lang))}</p>{/if}
			{#if a.released}<p class="flex items-center gap-2"><Icon name="calendar" size={15} />{T.released(a.released.slice(0, 4))}</p>{/if}
			{#if data.niche}<p class="flex items-center gap-2"><Icon name="target" size={15} />{T.niche}{data.lang === 'fr' ? ' :' : ':'} <a class="font-medium underline decoration-black/20 underline-offset-4" href="/app/markets/n/{data.niche.key}">{data.niche.name}</a></p>{/if}
		</div>
	</div>

	<div class="flex flex-col gap-2">
		<div class="flex flex-wrap gap-2">
			<a href={a.ads} target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white hover:bg-black"><Icon name="megaphone" size={16} />{T.ads}</a>
			{#if a.url}<a href={a.url} target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-2 rounded-full border border-line bg-white px-5 py-2.5 text-sm font-medium hover:border-black/30"><Icon name="link" size={16} />{T.store}</a>{/if}
		</div>
		<p class="text-xs text-muted">{T.adsText}</p>
	</div>
</section>
