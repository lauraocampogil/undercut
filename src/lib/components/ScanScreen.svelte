<script lang="ts">
	import Loading from '#lib/components/Loading.svelte';
	// What Undercut is really doing while an analysis runs: every step comes from the server (scan events), nothing is staged.
	import { fly, fade, scale } from 'svelte/transition';
	import { Tween } from 'svelte/motion';
	import { cubicOut } from 'svelte/easing';
	import { kindOf } from '#lib/kinds.ts';
	import type { AppDict } from '#lib/app-i18n.ts';

	type Mini = { name: string; icon: string; genre: string; rating: number; count: number };
	type Ev =
		| { stage: 'product'; app: Mini }
		| { stage: 'competitors'; competitors: Mini[] }
		| { stage: 'read'; index: number; kept: number; sources: Record<string, number>; badShare?: number; samples: { text: string; stars: number; source: string }[] }
		| { stage: 'group'; total: number }
		| { stage: 'themes'; labels: { label: string; kind?: string; n: number }[] };

	let { t, input, market = '', events, error = null, done = false, onretry }: { t: AppDict; input: string; market?: string; events: Ev[]; error?: string | null; done?: boolean; onretry?: () => void } = $props();
	const S = $derived(t.scan);

	const product = $derived((events.find((e) => e.stage === 'product') as Extract<Ev, { stage: 'product' }> | undefined)?.app ?? null);
	const comps = $derived((events.find((e) => e.stage === 'competitors') as Extract<Ev, { stage: 'competitors' }> | undefined)?.competitors ?? null);
	const reads = $derived(new Map(events.filter((e) => e.stage === 'read').map((e) => [(e as Extract<Ev, { stage: 'read' }>).index, e as Extract<Ev, { stage: 'read' }>])));
	const group = $derived((events.find((e) => e.stage === 'group') as Extract<Ev, { stage: 'group' }> | undefined) ?? null);
	const themes = $derived((events.find((e) => e.stage === 'themes') as Extract<Ev, { stage: 'themes' }> | undefined)?.labels ?? null);

	// after the topics: the gap, the money and the forums are made before the page opens, so it opens complete
	const FIN = $derived(({ en: 'Finding the gap, the money and what forums ask for…', fr: 'On cherche le trou, l’argent et ce que demandent les forums…', es: 'Buscando el hueco, el dinero y lo que piden los foros…' } as Record<string, string>)[t.locale?.slice(0, 2) ?? 'en'] ?? 'Finding the gap, the money and what forums ask for…');
	const step = $derived(done || themes ? 4 : group ? 3 : comps ? 2 : product ? 1 : 0);
	const tiles = $derived([product, ...(comps ?? [null, null, null])].slice(0, 4) as (Mini | null)[]);

	// a live feed of real reviews that were just read
	const samples = $derived([...reads.values()].flatMap((r) => r.samples.map((s) => ({ ...s, from: tiles[r.index]?.name ?? '' }))));
	let tick = $state(0);
	$effect(() => {
		const id = setInterval(() => tick++, 1700);
		return () => clearInterval(id);
	});
	const feed = $derived(samples.length ? [0, 1, 2].map((k) => ({ ...samples[(tick + k) % samples.length], key: tick + k })).filter((_, k) => k < samples.length) : []);

	// sorting is one long AI step: an honest "still working" bar that slows down, never fake percentages
	let sortStart = $state(0);
	let now = $state(Date.now());
	$effect(() => {
		if (group && !sortStart) sortStart = Date.now();
	});
	$effect(() => {
		const id = setInterval(() => (now = Date.now()), 250);
		return () => clearInterval(id);
	});
	const sortPct = $derived(themes || done ? 100 : sortStart ? Math.round((1 - Math.exp(-(now - sortStart) / 30000)) * 92) : 0);

	const total = new Tween(0, { duration: 900, easing: cubicOut });
	$effect(() => {
		total.target = [...reads.values()].reduce((s, r) => s + Object.values(r.sources).reduce((a, b) => a + b, 0), 0);
	});
	const srcName = (s: string) => S.sources[s] ?? s;
	const maxTheme = $derived(Math.max(1, ...(themes ?? []).map((x) => x.n)));
</script>

<section class="scan card overflow-hidden" aria-live="polite">
	<!-- header + steps -->
	<div class="flex flex-col gap-5 border-b border-white/10 p-6 sm:p-7">
		<div class="flex items-center gap-3">
			<span class="relative flex size-2.5">
				{#if !error && step < 4}<span class="absolute inline-flex size-full animate-ping rounded-full bg-[#7cf29a] opacity-70"></span>{/if}
				<span class="relative inline-flex size-2.5 rounded-full {error ? 'bg-[#ff6b5e]' : 'bg-[#7cf29a]'}"></span>
			</span>
			<h2 class="truncate text-lg font-medium tracking-tight">{market ? S.marketTitle(market) : S.title(product?.name ?? input)}</h2>
		</div>
		<ol class="grid grid-cols-5 gap-1.5">
			{#each S.steps as label, i}
				<li class="flex flex-col gap-2">
					<span class="h-1 overflow-hidden rounded-full bg-white/12">
						<span class="block h-full rounded-full bg-white transition-all duration-700 {i < step ? 'w-full' : i === step ? 'bar-run w-full' : 'w-0'}"></span>
					</span>
					<span class="truncate text-[11px] sm:text-xs {i <= step ? 'text-white' : 'text-white/40'}">{label}</span>
				</li>
			{/each}
		</ol>
	</div>

	<!-- the 4 products: the analysed one and its 3 competitors -->
	<div class="grid grid-cols-2 gap-3 p-6 sm:p-7 md:grid-cols-4">
		{#each tiles as p, i (i)}
			{@const r = reads.get(i)}
			<div class="tile relative flex min-h-[150px] flex-col gap-3 overflow-hidden rounded-2xl p-4 {i === 0 ? 'tile-main' : ''}">
				{#if p && !r && !error}<span class="laser" aria-hidden="true"></span>{/if}
				{#if p}
					<div class="flex items-center gap-2.5" in:scale={{ start: 0.85, duration: 420 }}>
						{#if p.icon}<img src={p.icon} alt="" class="size-10 rounded-xl bg-white/10" />{:else}<span class="grid size-10 place-items-center rounded-xl bg-white/10 text-sm font-semibold">{p.name.slice(0, 1)}</span>{/if}
						<div class="min-w-0">
							<p class="truncate text-sm font-medium">{p.name}</p>
							<p class="truncate text-[11px] text-white/50">{i === 0 ? p.genre : S.found}{p.rating ? ` · ${p.rating.toFixed(1)}★` : ''}</p>
						</div>
					</div>
					{#if r}
						<div class="flex flex-col gap-1.5" in:fade={{ duration: 300 }}>
							{#each Object.entries(r.sources).filter(([, n]) => n > 0) as [s, n]}
								<div class="flex items-center gap-2 text-[11px]">
									<span class="w-20 shrink-0 truncate text-white/60">{srcName(s)}</span>
									<span class="h-1 flex-1 overflow-hidden rounded-full bg-white/10"><span class="grow-in block h-full rounded-full bg-white/80" style="width:{Math.min(100, (n / Math.max(...Object.values(r.sources))) * 100)}%"></span></span>
									<span class="w-8 text-right tabular-nums">{n}</span>
								</div>
							{/each}
							<p class="mt-1 text-[11px] text-white/60">{S.kept(r.kept)}{r.badShare != null ? ` · ${S.bad(r.badShare)}` : ''}</p>
						</div>
					{:else if !error}
						<p class="mt-auto text-[11px] text-white/50">{S.reading}…</p>
					{/if}
				{:else}
					<div class="flex items-center gap-2.5">
						<span class="skeleton size-10 rounded-xl"></span>
						<div class="flex flex-1 flex-col gap-1.5"><span class="skeleton h-3 w-3/4 rounded"></span><span class="skeleton h-2.5 w-1/2 rounded"></span></div>
					</div>
					<p class="mt-auto text-[11px] text-white/45">{i === 0 ? S.starting + '…' : S.lookingFor}</p>
				{/if}
			</div>
		{/each}
	</div>

	<!-- live reviews + what comes out of them -->
	<div class="grid gap-3 px-6 pb-6 sm:px-7 sm:pb-7 md:grid-cols-[1.1fr_1fr]">
		<div class="tile flex min-h-[220px] flex-col gap-3 rounded-2xl p-4">
			<div class="flex items-baseline justify-between">
				<p class="text-xs font-medium text-white/70">{S.live}</p>
				<p class="text-xs tabular-nums text-white/50">{Math.round(total.current).toLocaleString(t.locale)}</p>
			</div>
			<div class="relative flex flex-1 flex-col gap-2 overflow-hidden">
				{#each feed as f (f.key)}
					<div class="rounded-xl bg-white/[0.06] px-3 py-2.5" in:fly={{ y: -18, duration: 450 }} out:fade={{ duration: 200 }}>
						<p class="flex items-center gap-2 text-[11px] text-white/50">{#if f.stars}<span><span class="text-[#ffd76a]">{'★'.repeat(f.stars)}</span><span class="text-white/25">{'★'.repeat(5 - f.stars)}</span></span>{/if}<span>{srcName(f.source)}</span><span>· {f.from}</span></p>
						<p class="mt-1 line-clamp-2 text-[13px] leading-snug text-white/90">“{f.text}”</p>
					</div>
				{:else}
					{#each [0, 1, 2] as k}<div class="skeleton h-14 rounded-xl" style="opacity:{1 - k * 0.25}"></div>{/each}
				{/each}
			</div>
		</div>

		<div class="tile flex min-h-[220px] flex-col gap-3 rounded-2xl p-4">
			{#if themes}
				<p class="text-xs font-medium text-white/70">{S.topics}</p>
				<ol class="flex flex-col gap-2">
					{#each themes as x, i (x.label)}
						{@const k = kindOf(x.kind)}
						<li class="flex items-center gap-2.5" in:fly={{ x: 16, duration: 380, delay: i * 120 }}>
							<span class="w-4 text-[11px] tabular-nums text-white/40">{i + 1}</span>
							<span class="size-2 shrink-0 rounded-full" style="background:{k.fg}"></span>
							<span class="min-w-0 flex-1">
								<span class="block truncate text-[13px]">{x.label}</span>
								<span class="mt-1 block h-1 overflow-hidden rounded-full bg-white/10"><span class="grow-in block h-full rounded-full" style="width:{(x.n / maxTheme) * 100}%;background:{k.fg}"></span></span>
							</span>
							<span class="w-8 text-right text-[12px] tabular-nums text-white/70">{x.n}</span>
						</li>
					{/each}
				</ol>
				{#if done}<p class="mt-auto text-xs text-[#7cf29a]" in:fade>{S.ready}</p>{:else}<div class="mt-auto"><Loading dark small text={FIN} /></div>{/if}
			{:else if group}
				<p class="text-xs font-medium text-white/70">{S.sorting(group.total)}</p>
				<div class="sorter relative flex-1 overflow-hidden rounded-xl" aria-hidden="true">
					{#each Array(14) as _, i}
						<span class="dot" style="--i:{i};--x:{(i * 37) % 100}%;--c:{['#1a56db', '#b45f06', '#6a43d6', '#1e7a3e', '#a3306f'][i % 5]}"></span>
					{/each}
					<div class="absolute inset-x-0 bottom-0 flex justify-around px-3 pb-3">
						{#each ['feature', 'pricing', 'ux', 'support', 'content'] as kk}
							<span class="rounded-full px-2 py-0.5 text-[10px] font-medium" style="background:{kindOf(kk).bg};color:{kindOf(kk).fg}">{t.kinds[kk]}</span>
						{/each}
					</div>
				</div>
				<div class="h-1.5 overflow-hidden rounded-full bg-white/10"><span class="block h-full rounded-full bg-white transition-all duration-300" style="width:{sortPct}%"></span></div>
				<p class="text-[11px] text-white/50">{S.sortingHint}</p>
			{:else}
				<p class="text-xs font-medium text-white/70">{S.topics}</p>
				{#each [0, 1, 2, 3, 4] as k}<div class="flex items-center gap-2.5"><span class="skeleton size-2 rounded-full"></span><span class="skeleton h-3 flex-1 rounded" style="max-width:{90 - k * 12}%"></span></div>{/each}
			{/if}
		</div>
	</div>

	<div class="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 px-6 py-4 text-xs sm:px-7">
		{#if error}
			<p class="text-[#ff9b92]">{error}</p>
			{#if onretry}<button class="rounded-full bg-white px-4 py-2 font-medium text-black" onclick={onretry}>{S.retry}</button>{/if}
		{:else}
			<p class="text-white/50">{S.leave}</p>
		{/if}
	</div>
</section>

<style>
	.scan {
		background: radial-gradient(120% 80% at 0% 0%, #1d1f24 0%, #0d0d0d 55%) #0d0d0d;
		color: white;
		border-color: #0d0d0d;
	}
	.tile {
		background: rgb(255 255 255 / 0.04);
		border: 1px solid rgb(255 255 255 / 0.08);
	}
	.tile-main {
		background: rgb(255 255 255 / 0.07);
		border-color: rgb(255 255 255 / 0.18);
	}
	.skeleton {
		background: linear-gradient(90deg, rgb(255 255 255 / 0.06), rgb(255 255 255 / 0.14), rgb(255 255 255 / 0.06));
		background-size: 200% 100%;
		animation: shimmer 1.4s linear infinite;
	}
	@keyframes shimmer {
		to {
			background-position: -200% 0;
		}
	}
	/* a scan line passing over a product while its reviews are being read */
	.laser {
		position: absolute;
		inset-inline: 0;
		top: 0;
		height: 40%;
		background: linear-gradient(180deg, transparent, rgb(124 242 154 / 0.18) 85%, rgb(124 242 154 / 0.7));
		animation: laser 1.6s ease-in-out infinite;
		pointer-events: none;
	}
	@keyframes laser {
		0% {
			transform: translateY(-100%);
		}
		100% {
			transform: translateY(260%);
		}
	}
	.bar-run {
		animation: barrun 1.4s ease-in-out infinite;
		transform-origin: left;
	}
	@keyframes barrun {
		0% {
			transform: scaleX(0.05);
			opacity: 0.6;
		}
		60% {
			transform: scaleX(0.85);
			opacity: 1;
		}
		100% {
			transform: scaleX(0.05);
			opacity: 0.6;
		}
	}
	.grow-in {
		animation: grow 0.9s cubic-bezier(0.2, 0.8, 0.2, 1) both;
		transform-origin: left;
	}
	@keyframes grow {
		from {
			transform: scaleX(0);
		}
	}
	/* reviews falling into kinds while they are sorted */
	.sorter {
		background: rgb(255 255 255 / 0.03);
		min-height: 120px;
	}
	.dot {
		position: absolute;
		left: var(--x);
		top: -10px;
		width: 22px;
		height: 6px;
		border-radius: 3px;
		background: var(--c);
		opacity: 0.85;
		animation: fall 2.6s cubic-bezier(0.5, 0, 0.6, 1) infinite;
		animation-delay: calc(var(--i) * -0.19s);
	}
	@keyframes fall {
		0% {
			transform: translateY(0);
			opacity: 0;
		}
		15% {
			opacity: 0.9;
		}
		80% {
			opacity: 0.9;
		}
		100% {
			transform: translateY(110px);
			opacity: 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.laser,
		.dot,
		.bar-run,
		.skeleton {
			animation: none;
		}
	}
</style>
