<script lang="ts">
	import BreakdownTabs from '#lib/components/BreakdownTabs.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { isSmall } from '#lib/size.ts';
	import { goto } from '$app/navigation';
	import { PRICE } from '#lib/pricing.ts';
	import { appT } from '#lib/app-i18n.ts';
	let { data } = $props();
	const t = $derived(appT(data.lang));
	const D = $derived(t.db);

	type Row = (typeof data.rows)[number];
	type SortKey = 'rank' | 'name' | 'rate' | 'reviews' | 'score' | 'size' | 'grossing';

	let q = $state('');
	let cat = $state('');
	let size = $state<'' | 'indie' | 'big'>('');
	let chip = $state('');
	let niche = $state('');
	const X = $derived(
		{
			en: { title: 'Case studies', intro: 'Apps, from tiny indie apps to the big ones: how much they make when it’s public, how they charge, how they grow, what they run on, and the gap their users leave.', ask: 'Look for an idea in a niche', askPh: 'e.g. “football workout app”, “calorie counter for students”…', askBtn: 'Find the gaps', try: 'Try', chips: [['founder', '✓ Told by the founder'], ['money', 'In the Top Grossing'], ['tiktok', 'Grow with TikTok'], ['seo', 'Grow with a blog / SEO'], ['stripe', 'Use Stripe or RevenueCat'], ['paid', 'Paid apps']], told: 'founder', grows: 'Where it markets itself', more: (n: number) => `${n} more case studies in the full plan`, charges: 'Charges', paid: 'Paid', iap: 'In-app', free: 'Free', launch: 'Have an app? Tell your story and get a free case study', launchBtn: 'Launch your app', apps: 'apps', founders: 'told by their founder' },
			fr: { title: 'Études de cas', intro: 'Des apps, des petites apps indie aux grandes : ce qu’elles gagnent quand c’est public, comment elles font payer, comment elles grandissent, leurs outils, et le trou que leurs utilisateurs laissent.', ask: 'Chercher une idée dans une niche', askPh: 'ex. « app d’entraînement de foot », « compteur de calories pour étudiants »…', askBtn: 'Trouver les trous', try: 'Essayez', chips: [['founder', '✓ Raconté par le fondateur'], ['money', 'Dans le Top Grossing'], ['tiktok', 'Grandissent avec TikTok'], ['seo', 'Grandissent avec un blog / SEO'], ['stripe', 'Utilisent Stripe ou RevenueCat'], ['paid', 'Apps payantes']], told: 'fondateur', grows: 'Où elle fait son marketing', more: (n: number) => `${n} études de cas de plus dans l’offre complète`, charges: 'Fait payer', paid: 'Payante', iap: 'Intégré', free: 'Gratuite', launch: 'Vous avez une app ? Racontez votre histoire et obtenez une étude gratuite', launchBtn: 'Lancer votre app', apps: 'apps', founders: 'racontées par leur fondateur' },
			es: { title: 'Case studies', intro: 'Apps, desde apps indie pequeñas hasta las grandes: cuánto ganan cuando es público, cómo cobran, cómo crecen, con qué están hechas y el hueco que dejan a sus usuarios.', ask: 'Busca una idea en un nicho', askPh: 'ej. “app de fútbol de workout”, “contador de calorías para estudiantes”…', askBtn: 'Encontrar los huecos', try: 'Prueba', chips: [['founder', '✓ Contado por el founder'], ['money', 'En el Top Grossing'], ['tiktok', 'Crecen con TikTok'], ['seo', 'Crecen con blog / SEO'], ['stripe', 'Usan Stripe o RevenueCat'], ['paid', 'Apps de pago']], told: 'founder', grows: 'Dónde hace marketing', more: (n: number) => `${n} case studies más en el plan completo`, charges: 'Cobra', paid: 'De pago', iap: 'In-app', free: 'Gratis', launch: '¿Tienes una app? Cuenta tu historia y consigue un case study gratis', launchBtn: 'Lanza tu app', apps: 'apps', founders: 'contadas por su founder' }
		}[(data.lang as 'en' | 'fr' | 'es') ?? 'en']
	);
	const chipOk = (r: Row) =>
		!chip ||
		(chip === 'founder' && r.founder) ||
		(chip === 'money' && Boolean(r.bd?.grossing)) ||
		(chip === 'tiktok' && (r.bd?.channels ?? []).includes('TikTok')) ||
		(chip === 'seo' && (r.bd?.channels ?? []).includes('Blog / SEO')) ||
		(chip === 'stripe' && (r.bd?.tools ?? []).some((x) => x === 'Stripe' || x === 'RevenueCat')) ||
		(chip === 'paid' && (r.bd?.model === 'paid' || r.bd?.model === 'iap'));
	const findNiche = (e: SubmitEvent) => {
		e.preventDefault();
		if (niche.trim()) goto(`/app/analyses?url=${encodeURIComponent(niche.trim())}`);
	};
	const ratingsOf = (r: Row) => r.bd?.ratings ?? r.app.count ?? 0;
	const isIndie = (r: Row) => isSmall(r);
	let sort = $state<SortKey>('rate');
	let dir = $state<1 | -1>(-1);
	let shown = $state(25);

	const value = (r: Row, k: SortKey): number | string =>
		k === 'name' ? r.app.name.toLowerCase() : k === 'size' ? ratingsOf(r) : k === 'grossing' ? -(r.bd?.grossing ?? 999) : k === 'rate' ? (r.stats.reviews >= 30 ? (r.stats.complaintRate ?? -1) : -2) : k === 'reviews' ? r.stats.reviews : k === 'score' ? (r.score ?? -1) : r.rank;

	const list = $derived.by(() => {
		const s = q.trim().toLowerCase();
		const out = data.rows.filter(
			(r) =>
				(!cat || r.app.genre === cat) &&
				chipOk(r) &&
				!r.locked &&
				(!size || (size === 'indie' ? isIndie(r) : !isIndie(r))) &&
				(!s || (!r.locked && (r.app.name.toLowerCase().includes(s) || (r.app.domain ?? '').includes(s) || (r.stats.topComplaint?.label ?? '').toLowerCase().includes(s) || r.competitors.some((c) => c.name.toLowerCase().includes(s)))))
		);
		return out.sort((a, b) => {
			// locked rows always after the open ones, so sorting never "reveals" anything
			if (a.locked !== b.locked) return a.locked ? 1 : -1;
			const x = value(a, sort);
			const y = value(b, sort);
			return (x < y ? -1 : x > y ? 1 : 0) * dir;
		});
	});
	const filtered = $derived(Boolean(q || cat || size || chip));
	$effect(() => {
		q;
		cat;
		size;
		chip;
		sort;
		shown = 25;
	});
	function by(k: SortKey) {
		if (sort === k) dir = dir === 1 ? -1 : 1;
		else (sort = k), (dir = k === 'name' || k === 'rank' ? 1 : -1);
	}
	const clear = () => ((q = ''), (cat = ''), (size = ''), (chip = ''));
	const fmt = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : String(n));
	const medal = (i: number) => ['🥇', '🥈', '🥉'][i] ?? '';
</script>

<svelte:head><title>{X.title} · Undercut</title></svelte:head>

{#snippet th(k: SortKey, label: string, cls = '')}
	<th class="px-4 py-3 font-normal {cls}" aria-sort={sort === k ? (dir === 1 ? 'ascending' : 'descending') : 'none'}>
		<button class="inline-flex items-center gap-1 hover:text-ink {sort === k ? 'text-ink' : ''}" onclick={() => by(k)}>
			{label}<span class="text-[10px] {sort === k ? '' : 'opacity-0'}">{dir === 1 ? '▲' : '▼'}</span>
		</button>
	</th>
{/snippet}

<div class="flex flex-col gap-8">
	<BreakdownTabs lang={data.lang} total={data.rows.length} />
	<header class="flex flex-col gap-3">
		<h1 class="text-[40px] leading-tight font-semibold tracking-tight">{X.title}</h1>
		<p class="max-w-3xl text-[17px] leading-relaxed text-ink-2">{X.intro}</p>
		<p class="text-sm text-muted">{#if data.rows.filter((r) => !r.locked).length < data.stats.products}<b class="font-medium text-ink">{data.rows.filter((r) => !r.locked).length}</b> {({ en: 'of', fr: 'sur', es: 'de' } as const)[(data.lang as 'en' | 'fr' | 'es') ?? 'en']} {/if}<b class="font-medium text-ink">{data.stats.products}</b> {X.apps}{#if data.rows.some((r) => r.founder)} · <b class="font-medium text-ink">{data.rows.filter((r) => r.founder).length}</b> {X.founders}{/if}</p>
	</header>

	<div class="flex flex-wrap items-center gap-2 text-sm">
		<span class="text-muted">{X.try}:</span>
		{#each X.chips as [k, label]}
			<button class="rounded-full px-3.5 py-1.5 {chip === k ? 'bg-ink text-white' : 'bg-tile hover:bg-black/[0.08]'}" onclick={() => (chip = chip === k ? '' : k)}>{label}</button>
		{/each}
	</div>


	<!-- search + category -->
	<section class="flex flex-col gap-3">
		<div class="flex flex-wrap items-center gap-2">
			<label class="relative min-w-[240px] flex-1">
				<span class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted"><Icon name="search" size={16} /></span>
				<input class="input pl-10" placeholder={D.search} bind:value={q} />
			</label>
			<select class="input w-auto" bind:value={size} aria-label={D.size}>
				<option value="">{D.sizeAll}</option>
				<option value="indie">{D.indie}</option>
				<option value="big">{D.big}</option>
			</select>
			<select class="input w-auto min-w-[200px]" bind:value={cat} aria-label="Category">
				<option value="">{D.allCats} ({data.stats.products})</option>
				{#each data.categories as c (c.name)}<option value={c.name}>{c.name} ({c.n})</option>{/each}
			</select>
		</div>
		<p class="text-sm text-muted" aria-live="polite">
			{D.count(list.filter((r) => !r.locked).length, cat, q)}
			{#if filtered}· <button class="underline" onclick={clear}>{D.clear}</button>{/if}
		</p>
	</section>

	<!-- the table -->
	<div class="card overflow-x-auto">
		<table class="w-full min-w-[820px] text-sm">
			<thead class="border-b border-line text-left text-xs text-muted">
				<tr>
					{@render th('name', D.product)}
					<th class="px-4 py-3 font-normal">{X.grows}</th>
					{@render th('size', D.downloads, 'w-36')}
					{@render th('grossing', D.grossing, 'w-32')}
					<th class="w-24 px-4 py-3 font-normal">{X.charges}</th>
					<th class="w-28 px-4 py-3"></th>
				</tr>
			</thead>
			<tbody>
				{#each list.slice(0, shown) as r (r.slug)}
					{#if r.locked}
						<tr class="border-b border-line last:border-0">
							<td class="px-4 py-3" colspan="2"><span class="flex items-center gap-3 blur-[5px] select-none" aria-hidden="true"><span class="size-9 rounded-xl bg-tile"></span>{D.hidden}</span></td>
							<td class="px-4 py-3 text-muted" colspan="3">—</td>
							<td class="px-4 py-3"><a href="/app/settings/billing" class="inline-flex items-center gap-1.5 text-xs underline"><Icon name="lock" size={13} />{D.unlock}</a></td>
						</tr>
					{:else}
						<tr class="group cursor-pointer border-b border-line last:border-0 hover:bg-[#fafaf8]" onclick={() => goto(`/app/p/${r.slug}`)}>
							<td class="px-4 py-3">
								<a href="/app/p/{r.slug}" class="flex min-w-0 items-center gap-3" onclick={(e) => e.stopPropagation()}>
									{#if r.app.icon}<img src={r.app.icon} alt="" class="size-10 shrink-0 rounded-xl border border-line" loading="lazy" />{:else}<span class="size-10 shrink-0 rounded-xl bg-tile"></span>{/if}
									<span class="min-w-0">
										<span class="flex items-center gap-1.5 font-medium group-hover:underline">{r.app.name}{#if r.bd?.revenue}<span class="rounded-full bg-good-bg px-1.5 py-0.5 text-[10px] text-good" title={D.revenueV}>$ ✓</span>{/if}{#if r.founder}<span class="rounded-full bg-[#fff1c2] px-1.5 py-0.5 text-[10px] text-[#8a6100]">✓ {X.told}</span>{/if}</span>
										<span class="block truncate text-xs text-muted">{r.app.genre}{r.app.domain ? ` · ${r.app.domain}` : ''}</span>
									</span>
								</a>
							</td>
							<td class="px-4 py-3"><span class="flex flex-wrap gap-1">{#each (r.bd?.channels ?? []).slice(0, 4) as ch}<span class="rounded-full border border-line px-2 py-0.5 text-[11px]">{ch}</span>{:else}<span class="text-muted">—</span>{/each}</span></td>
							<td class="px-4 py-3"><span class="block font-medium">{r.bd?.installs ?? '—'}</span><span class="text-xs text-muted">{ratingsOf(r) ? `${fmt(ratingsOf(r))} ★` : ''}</span></td>
							<td class="px-4 py-3">{#if r.bd?.grossing}<span class="block font-medium">#{r.bd.grossing}</span><span class="block truncate text-xs text-muted">{r.bd.grossingGenre}</span>{:else}<span class="text-muted">—</span>{/if}</td>
							<td class="px-4 py-3 text-xs">{r.bd?.model === 'paid' ? X.paid : r.bd?.model === 'iap' ? X.iap : r.bd?.model === 'free' ? X.free : '—'}</td>
							<td class="px-4 py-3 text-right"><a href="/app/p/{r.slug}" class="text-xs font-medium text-[#1a56db]" onclick={(e) => e.stopPropagation()}>{D.open}</a></td>
						</tr>
					{/if}
				{:else}
					<tr><td colspan="6" class="px-4 py-14 text-center text-sm text-muted">{D.none} <button class="underline" onclick={clear}>{D.clear}</button> {D.or} <a href="/app/analyses?url={encodeURIComponent(q)}" class="underline">{D.analyse(q)}</a>.</td></tr>
				{/each}
			</tbody>
		</table>
		{#if list.length > shown}
			<button class="w-full border-t border-line px-5 py-3.5 text-sm text-ink-2 hover:bg-[#fafaf8]" onclick={() => (shown += 25)}>{D.more(list.length - shown)}</button>
		{/if}
	</div>

	{#if data.locked > 0}
		<div class="card flex flex-wrap items-center justify-between gap-4 p-6">
			<div>
				<p class="font-medium">{X.more(data.locked)}</p>
			</div>
			<a href="/app/settings/billing" class="btn btn-primary">{D.unlock} · {PRICE.full}</a>
		</div>
	{/if}
</div>
