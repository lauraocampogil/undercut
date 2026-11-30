<script lang="ts">
	import { enhance } from '$app/forms';
	import WantsList from '#lib/components/WantsList.svelte';
	import RedditAsks from '#lib/components/RedditAsks.svelte';
	import { kindOf } from '#lib/kinds.ts';
	import { appT } from '#lib/app-i18n.ts';
	import { onMount } from 'svelte';
	import { invalidateAll } from '$app/navigation';
	let { data, form } = $props();
	// what wasn't ready in time (translations, the gap) arrives by itself a few seconds later
	onMount(() => {
		if (!data.pending) return;
		let n = 0;
		const t = setInterval(async () => {
			n++;
			await invalidateAll();
			if (!data.pending || n > 25) clearInterval(t);
		}, 4000);
		return () => clearInterval(t);
	});
	const t = $derived(appT(data.lang));
	const P = $derived(t.product);
	const a = $derived(data.a);
	const r = $derived(data.report);
	const w = $derived(data.w);
	const fmt = (d: string) => (d ? new Date(d).toLocaleDateString(t.locale, { day: 'numeric', month: 'short' }) : '');
	let adding = $state(false);
	let addBusy = $state(false);
	let pickTheme = $state('');
	let boardKey = $state(0);
	function readTopic(id: string) {
		pickTheme = id;
		boardKey++;
		requestAnimationFrame(() => document.getElementById('reviews')?.scrollIntoView({ behavior: 'smooth' }));
	}
	let refreshing = $state(false);
	let copied = $state(false);
	let finding = $state(false);
	let claimOpen = $state(false);
	let checking = $state(false);
	let method = $state<'email' | 'site'>('email');
	$effect(() => {
		if (form && 'site' in form && form.site) method = 'site';
	});
	const site = 'https://getundercut.app';
	// the 3 competitors: where users of each complain less (they do it better) and more (a chance to win them)
	const rivals = $derived(
		a.competitors.map((c, k) => {
			const mineN = Math.max(1, a.main.reviews.length);
			const theirsN = Math.max(1, c.reviews.length);
			const gaps = w.list
				.filter((x) => x.kind !== 'reliability')
				.map((x) => ({ label: x.label, mine: x.n / mineN, theirs: x.others[k] / theirsN, n: x.others[k], m: x.n }));
			const better = gaps.filter((g) => g.m >= 3 && g.mine - g.theirs > 0.02).sort((x, y) => y.mine - y.theirs - (x.mine - x.theirs))[0] ?? null;
			const worse = gaps.filter((g) => g.n >= 3 && g.theirs - g.mine > 0.02).sort((x, y) => y.theirs - y.mine - (x.theirs - x.mine))[0] ?? null;
			const lost = data.sw.lost.find((x) => x.name === c.app.name) ?? null;
			const won = data.sw.won.find((x) => x.name === c.app.name) ?? null;
			return { app: c.app, read: c.reviews.length, better, worse, lost, won };
		})
	);
	const X = $derived(
		{
			en: { paid: 'Paid', iap: 'In-app purchases', free: 'Free', case: 'Case study', angle: 'The gap: what no app here does yet', gapK: 'The gap: asked for in 3 of the 4 apps', start: 'Start this idea', startTop: 'Start with the most asked', see: 'See the reviews', asks: (n: string) => `What ${n} users ask for most`, mStrong: 'There is money here: people pay in this market.', mSome: 'Some apps charge: there is a paying public.', mWeak: 'Mostly free apps: it’s hard to charge here.', mSub: (c: number, k: number, g: number) => `${c} of ${k} apps charge · ${g} in the Top Grossing` },
			fr: { paid: 'Payante', iap: 'Achats intégrés', free: 'Gratuite', case: 'Étude de cas', angle: 'Le trou : ce qu’aucune app ne fait encore', gapK: 'Le trou : demandé dans 3 apps sur 4', start: 'Lancer cette idée', startTop: 'Commencer par le plus demandé', see: 'Voir les avis', asks: (n: string) => `Ce que les utilisateurs de ${n} demandent le plus`, mStrong: 'Il y a de l’argent ici : les gens paient dans ce marché.', mSome: 'Certaines apps font payer : il y a un public qui paie.', mWeak: 'Surtout des apps gratuites : difficile de faire payer ici.', mSub: (c: number, k: number, g: number) => `${c} apps sur ${k} font payer · ${g} dans le Top Grossing` },
			es: { paid: 'De pago', iap: 'Compras dentro de la app', free: 'Gratis', case: 'Case study', angle: 'El hueco: lo que ninguna app hace todavía', gapK: 'El hueco: lo piden en 3 de las 4 apps', start: 'Empieza esta idea', startTop: 'Empieza por lo más pedido', see: 'Ver las reseñas', asks: (n: string) => `Lo que más piden los usuarios de ${n}`, mStrong: 'Aquí hay dinero: la gente paga en este mercado.', mSome: 'Algunas apps cobran: hay un público que paga.', mWeak: 'Casi todas son gratis: aquí es difícil cobrar.', mSub: (c: number, k: number, g: number) => `${c} de ${k} apps cobran · ${g} en el Top Grossing` }
		}[(data.lang as 'en' | 'fr' | 'es') ?? 'en']
	);
	const pct = (x: number) => `${Math.round(x * 100)}%`;
	// idea mode: what users ask for in at least 3 of the 4 apps (nobody does it well) and what one app already solves
	const idea = $derived(a.intent === 'idea');
	const apps = $derived([a.main, ...a.competitors]);
	const gapRows = $derived(
		w.list
			.filter((x) => x.kind !== 'reliability')
			.map((x) => {
				const counts = [x.n, ...x.others];
				const shares = counts.map((n, i) => n / Math.max(1, apps[i].reviews.length));
				const hit = counts.filter((n) => n >= 2).length; // asked for in that app (2+ reviews)
				return { ...x, counts, shares, hit, total: counts.reduce((s, n) => s + n, 0) };
			})
	);
	const gaps = $derived(gapRows.filter((g) => g.hit >= 3 && g.total >= 10).sort((x, y) => y.hit - x.hit || y.total - x.total).slice(0, 6));
	const solved = $derived(
		gapRows
			.filter((g) => g.hit < 3)
			.map((g) => {
				const lo = g.shares.map((s, i) => ({ s, i })).sort((p, q) => p.s - q.s)[0];
				const hi = Math.max(...g.shares);
				return { ...g, by: apps[lo.i].app.name, lo: lo.s, hi };
			})
			.filter((g) => g.hi >= 0.03 && g.lo < g.hi / 3)
			.sort((x, y) => y.hi - x.hi)
			.slice(0, 4)
	);
	const maxShare = $derived(Math.max(0.01, ...gaps.flatMap((g) => g.shares)));
	const badge = $derived(`<a href="${site}/p/${data.slug}"><img src="${site}/p/${data.slug}/badge.svg" alt="Fix score on Undercut" height="28"></a>`);
</script>

<svelte:head><title>{idea ? (a.market ?? a.main.app.name) : a.main.app.name} · Undercut</title></svelte:head>

<section class="flex flex-col gap-7">
	<a href="/app/analyses" class="text-sm text-muted">{P.home}</a>

	<header class="flex flex-wrap items-center gap-4">
		{#if a.main.app.icon}<img src={a.main.app.icon} alt="" class="size-14 rounded-2xl border border-line" />{/if}
		<div class="min-w-[240px] flex-1">
			{#if idea}
				<p class="text-[13px] text-muted">{P.marketSub(a.main.app.name)}</p>
				<h1 class="text-3xl font-medium tracking-tight sm:text-[34px]">{P.marketTitle(a.market ?? a.main.app.name)}</h1>
			{:else}
				<p class="text-[13px] text-muted">{P.wantsFrom}</p>
				<h1 class="text-3xl font-medium tracking-tight sm:text-[34px]">{a.main.app.name}</h1>
			{/if}
			<p class="mt-1 text-[13px] text-muted">{P.read(w.read)}{w.from ? ` · ${fmt(w.from)} – ${fmt(w.to)}` : ''} · App Store, Google Play</p>
		</div>
	</header>

	<!-- the apps of this market: each one opens its case study -->
	<section class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
		{#each apps as p, i}
			{@const m = data.money?.apps[i]}
			{@const has = data.pages.includes(m?.slug ?? '')}
			<svelte:element this={has ? 'a' : 'div'} href={has ? `/app/p/${m?.slug}` : undefined} class="card flex flex-col gap-3 p-4 {has ? 'hover:border-black/25' : ''}">
				<span class="flex items-center gap-3">
					{#if p.app.icon}<img src={p.app.icon} alt="" class="size-11 rounded-xl border border-line" />{:else}<span class="size-11 rounded-xl bg-tile"></span>{/if}
					<span class="min-w-0 flex-1"><span class="block truncate font-medium">{p.app.name}</span><span class="block truncate text-xs text-muted">{m?.rating ? `${m.rating.toFixed(1)}★` : ''}{m?.installs ? ` · ${m.installs}` : ''}</span></span>
				</span>
				{#if m?.charges || m?.grossing}<span class="text-xs text-ink-2">{m.charges === 'paid' ? `${X.paid} · ${m.price}` : m.charges === 'iap' ? `${X.iap}${m.iap ? ` · ${m.iap}` : ''}` : m.charges === 'free' ? X.free : ''}{m.grossing ? ` · #${m.grossing.rank} grossing` : ''}</span>{/if}
				{#if has}<span class="mt-auto text-xs font-medium text-[#1a56db]">{X.case} →</span>{/if}
			</svelte:element>
		{/each}
	</section>
	{#if data.money?.known}
		<p class="-mt-3 text-sm"><b class="font-medium {data.money.level === 'strong' ? 'text-good' : data.money.level === 'weak' ? 'text-bad' : ''}">{data.money.level === 'strong' ? X.mStrong : data.money.level === 'some' ? X.mSome : data.money.level === 'weak' ? X.mWeak : ''}</b> <span class="text-muted">{X.mSub(data.money.charging, data.money.known, data.money.grossing)}</span></p>
	{/if}

	{#if form?.error}<p class="rounded-2xl bg-bad-bg px-4 py-3 text-sm text-bad">{form.error}</p>{/if}
	{#if !w.hasKinds || a.themeNote}
		<form method="POST" action="?/refresh" class="flex flex-wrap items-center gap-3 rounded-2xl bg-warn-bg px-4 py-3 text-sm text-warn" use:enhance={() => { refreshing = true; return async ({ update }) => { await update(); refreshing = false; }; }}>
			<span class="flex-1">{P.oldTopics}</span>
			<button class="font-medium underline" disabled={refreshing}>{refreshing ? P.updatingLong : P.updateNow}</button>
		</form>
	{/if}

	{#if idea}
		<section class="flex flex-col gap-3">
			<div>
				<h2 class="text-xl font-medium tracking-tight">{P.gaps}</h2>
				{#if gaps.length}<p class="mt-1 max-w-2xl text-[13px] text-muted">{P.gapsHint}</p>{/if}
			</div>
				<div class="flex flex-col gap-4 rounded-[24px] bg-ink p-6 text-white sm:p-8">
					{#if data.gapIdea}
						{@const G = data.gapIdea}
						<p class="text-[11px] font-semibold tracking-wider text-[#ffd76a] uppercase">{G.kind === 'gap' ? X.gapK : X.angle}</p>
						<p class="text-[24px] leading-snug font-medium tracking-tight">{G.title}</p>
						<p class="text-[15px] leading-relaxed text-white/75">{G.why}</p>
						{#if G.how.length}<ol class="grid gap-3 md:grid-cols-3">{#each G.how as h, i}<li class="flex flex-col gap-1.5 rounded-2xl bg-white/[0.07] p-4 text-sm text-white/85"><span class="big text-lg text-[#ffd76a]">{i + 1}</span>{h}</li>{/each}</ol>{/if}
						<a href="/app/start?slug={encodeURIComponent(data.slug)}&gap={encodeURIComponent(G.raw)}" class="self-start rounded-full bg-[#ffd76a] px-5 py-2.5 text-sm font-medium text-black">{X.start} →</a>
					{:else}
						<p class="text-sm text-white/70">{P.noGaps}</p>
					{/if}
				</div>
			{#if gaps.length}
				<div class="grid gap-3 md:grid-cols-2">
					{#each gaps as g, gi (g.id)}
						{@const k = kindOf(g.kind)}
						<div class="card flex flex-col gap-4 p-5">
							<div class="flex items-center gap-2">
								<span class="big text-xl text-[#c4c4bf]">{gi + 1}</span>
								<span class="rounded-full px-2.5 py-0.5 text-xs font-medium" style="background:{k.bg};color:{k.fg}">{t.kinds[g.kind] ?? k.label}</span>
								<span class="ml-auto text-xs text-muted">{P.gapIn(g.hit, apps.length)}</span>
							</div>
							<p class="text-[17px] leading-snug font-medium tracking-tight">{g.label}</p>
							<div class="flex flex-col gap-1.5">
								{#each apps as p, i}
									<div class="grid grid-cols-[22px_1fr_44px] items-center gap-2.5 text-[11px] text-muted">
										{#if p.app.icon}<img src={p.app.icon} alt={p.app.name} title={p.app.name} class="size-5 rounded-md" />{:else}<span class="grid size-5 place-items-center rounded-md bg-tile">{p.app.name.slice(0, 1)}</span>{/if}
										<span class="h-1.5 overflow-hidden rounded-full bg-[#f1f1ee]"><span class="block h-full rounded-full" style="width:{(g.shares[i] / maxShare) * 100}%;background:{k.fg}"></span></span>
										<span class="text-right tabular-nums">{g.counts[i]}</span>
									</div>
								{/each}
							</div>
							<div class="mt-auto flex flex-wrap items-center gap-3 border-t border-line pt-3">
								<a href="/app/start?slug={encodeURIComponent(data.slug)}&gap={encodeURIComponent(a.themes.find((x) => x.id === g.id)?.label ?? g.label)}" class="rounded-full bg-[#ffd76a] px-4 py-2 text-sm font-medium text-black">{X.start} →</a>
								<a href="/app/analyses/{a.id}/{g.id}" class="text-sm text-muted underline">{X.see}</a>
							</div>
						</div>
					{/each}
				</div>
			{/if}
			{#if solved.length}
				<div class="card flex flex-col gap-2 p-5">
					<p class="text-xs font-semibold tracking-wider text-good uppercase">{P.solved}</p>
					{#each solved as g (g.id)}
						<a href="/app/analyses/{a.id}/{g.id}" class="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 border-b border-line py-2 last:border-0 hover:text-ink">
							<span class="text-[15px] font-medium">{g.label}</span>
							<span class="text-xs text-muted">{P.solvedBy(g.by)}</span>
						</a>
					{/each}
				</div>
			{/if}
		</section>
	{/if}

	{#if rivals.length && !idea}
		<section class="flex flex-col gap-3">
			<div>
				<h2 class="text-xl font-medium tracking-tight">{P.vs}</h2>
				<p class="mt-1 max-w-2xl text-[13px] text-muted">{P.vsHint}</p>
			</div>
			<div class="grid gap-3 md:grid-cols-3">
				{#each rivals as c}
					<article class="card flex flex-col gap-4 p-5">
						<div class="flex items-center gap-3">
							{#if c.app.icon}<img src={c.app.icon} alt="" class="size-11 rounded-xl border border-line" />{:else}<span class="grid size-11 place-items-center rounded-xl bg-tile font-semibold">{c.app.name.slice(0, 1)}</span>{/if}
							<div class="min-w-0 flex-1">
								<p class="truncate font-medium">{c.app.name}</p>
								<p class="truncate text-xs text-muted">{c.app.rating ? `${c.app.rating.toFixed(1)}★ · ` : ''}{P.reviewsRead(c.read)}</p>
							</div>
						</div>
						{#if c.better || c.worse}
							<div class="flex flex-col gap-3 text-[13px]">
								{#if c.better}
									<div>
										<p class="text-xs text-muted">{P.betterAt}</p>
										<p class="mt-0.5 font-medium">{c.better.label}</p>
										<div class="mt-1.5 flex items-center gap-2 text-[11px] text-muted">
											<span class="h-1.5 flex-1 overflow-hidden rounded-full bg-tile"><span class="block h-full rounded-full bg-bad" style="width:{Math.min(100, c.better.mine * 400)}%"></span></span><span class="w-20">{a.main.app.name.slice(0, 10)} {pct(c.better.mine)}</span>
										</div>
										<div class="mt-1 flex items-center gap-2 text-[11px] text-muted">
											<span class="h-1.5 flex-1 overflow-hidden rounded-full bg-tile"><span class="block h-full rounded-full bg-good" style="width:{Math.min(100, c.better.theirs * 400)}%"></span></span><span class="w-20">{c.app.name.slice(0, 10)} {pct(c.better.theirs)}</span>
										</div>
									</div>
								{/if}
								{#if c.worse}
									<div class="rounded-xl bg-good-bg px-3 py-2.5">
										<p class="text-xs text-good">{P.worseAt} · {P.winThem}</p>
										<p class="mt-0.5 font-medium">{c.worse.label}</p>
										<p class="mt-0.5 text-[11px] text-ink-2">{c.app.name} {pct(c.worse.theirs)} · {a.main.app.name} {pct(c.worse.mine)}</p>
									</div>
								{/if}
							</div>
						{:else}
							<p class="text-[13px] text-muted">{P.even}</p>
						{/if}
						{#if c.lost || c.won}
							<div class="flex flex-col gap-2.5 border-t border-line pt-3.5 text-[13px]">
								{#if c.lost}
									<div>
										<p class="font-medium text-bad">{P.lost(c.lost.n, c.app.name)}</p>
										<p class="mt-1 text-ink-2">“{c.lost.quotes[0]?.text}”</p>
									</div>
								{/if}
								{#if c.won}
									<div>
										<p class="font-medium text-good">{P.won(c.won.n, c.app.name)}</p>
										<p class="mt-1 text-ink-2">“{c.won.quotes[0]?.text}”</p>
									</div>
								{/if}
							</div>
						{/if}
					</article>
				{/each}
			</div>
		</section>
	{/if}

	{#if idea}<RedditAsks asks={data.reddit?.asks ?? []} lang={data.lang} searching={data.redditSearching} />{/if}

	{#if w.list.length}<h2 class="-mb-3 text-xl font-medium tracking-tight">{idea ? P.leaderAsks(a.main.app.name) : X.asks(a.main.app.name)}</h2>{/if}
	{#if w.list.length}
		<WantsList {w} base="/app/analyses/{a.id}" {t} kpis={false} simple />

	{:else if !a.themeNote}
		<div class="card p-8 text-sm text-ink-2">{P.noTopics}</div>
	{/if}

	<div class="flex flex-wrap gap-5 border-t border-line pt-5">
		<form method="POST" action="?/refresh" use:enhance={() => { refreshing = true; return async ({ update }) => { await update(); refreshing = false; }; }}>
			<button class="text-xs text-muted underline" disabled={refreshing}>{refreshing ? P.updating : P.update}</button>
		</form>
		<form method="POST" action="?/remove" onsubmit={(e) => { if (!confirm(P.confirmDelete)) e.preventDefault(); }}>
			<button class="text-xs text-muted underline">{P.delete}</button>
		</form>
	</div>
</section>
