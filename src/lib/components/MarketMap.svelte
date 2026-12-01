<script lang="ts">
	// The market map: one block per category, its size = what the category makes a month, its color = how that changed
	// over 7 / 14 / 30 days (green up, red down, deeper = bigger move), and its leading apps inside. Click a block to see its niches.
	import { treemap } from '#lib/treemap.ts';
	import ZoneSelect from '#lib/components/ZoneSelect.svelte';
	import { short } from '#lib/markets-i18n.ts';
	type App = { id: string; name: string; icon: string; slug: string | null };
	type C = { genre: string; name: string; mid: number; change: number | null; changes?: Record<string, number | null>; top: App[] };
	let { cats, lang = 'en', selected = $bindable(''), per = '/mo', on = {}, store = 'App Store', spans = {}, zones = [], zone = 'na' }: { cats: C[]; lang?: string; selected?: string; per?: string; on?: Record<string, string>; store?: string; spans?: Record<string, number | null>; zones?: { key: string; name: string }[]; zone?: string } = $props();
	// the zone (a GET form): the page reloads its numbers for those countries, without jumping back to the top

	const L = $derived(
		{
			en: { store: 'App Store · US', month: 'This month', day: '24h', since: (k: string) => (k === '1' ? 'since yesterday' : `in the last ${k} days`), notYet: (k: string, n: number | null) => (n ? `We don’t have ${k} days of charts yet in this zone: here is the change ${n === 1 ? 'since yesterday' : `over the ${n} days we have`}. The full ${k}-day view fills in by itself.` : 'First day of charts in this zone: the changes show from tomorrow. Here is what each category makes this month.'), ready: (d: string) => `Ready on ${d}`, legend: (k: string) => `The 8 categories that grew the most ${k}. Green grew and red shrank; a deeper shade is a bigger move.`, wait: 'The 8 categories that make the most this month.' },
			fr: { store: 'App Store · US', month: 'Ce mois-ci', day: '24 h', since: (k: string) => (k === '1' ? 'depuis hier' : `sur les ${k} derniers jours`), notYet: (k: string, n: number | null) => (n ? `On n’a pas encore ${k} jours de classements dans cette zone : voici l’évolution ${n === 1 ? 'depuis hier' : `sur les ${n} jours qu’on a`}. La vue sur ${k} jours se remplit toute seule.` : 'Premier jour de classements dans cette zone : les évolutions s’affichent dès demain. Voici ce que gagne chaque catégorie ce mois-ci.'), ready: (d: string) => `Prêt le ${d}`, legend: (k: string) => `Les 8 catégories qui ont le plus progressé ${k}. Vert en hausse, rouge en baisse ; plus foncé = plus gros mouvement.`, wait: 'Les 8 catégories qui gagnent le plus ce mois-ci.' },
			es: { store: 'App Store · EE. UU.', month: 'Este mes', day: '24 h', since: (k: string) => (k === '1' ? 'desde ayer' : `en los últimos ${k} días`), notYet: (k: string, n: number | null) => (n ? `Todavía no hay ${k} días de rankings en esta zona: este es el cambio ${n === 1 ? 'desde ayer' : `en los ${n} días que tenemos`}. La vista de ${k} días se llena sola.` : 'Primer día de rankings en esta zona: los cambios salen desde mañana. Esto es lo que gana cada categoría este mes.'), ready: (d: string) => `Listo el ${d}`, legend: (k: string) => `Las 8 categorías que más crecieron ${k}. Verde sube y rojo baja; más oscuro = más movimiento.`, wait: 'Las 8 categorías que más ganan este mes.' }
		}[(['en', 'fr', 'es'].includes(lang) ? lang : 'en') as 'en' | 'fr' | 'es']
	);
	const has = (k: string) => cats.some((c) => c.changes?.[k] !== null && c.changes?.[k] !== undefined);
	// '' = this month (the biggest), or a growth view: '1' (since yesterday), '7', '14', '30' days
	// always something to show: a period we don't have yet uses the longest change we have ('max'), and says so
	let period = $state('');
	const p = $derived(!period ? '' : has(period) ? period : has('max') ? 'max' : '');
	const missing = $derived(period && !has(period) ? period : '');
	const days = (k: string) => (k === 'max' ? (spans.max ?? 1) : Number(k));
	const pick = (k: string) => (period = k);
	const chg = (c: C) => (p ? (c.changes?.[p] ?? null) : null);

	let w = $state(0);
	const h = $derived(w < 640 ? 760 : 600);
	// only the 8 doing best: the fastest growing over the chosen period when we have it, otherwise the biggest this month
	const best = $derived(p ? [...cats].filter((c) => chg(c) !== null).sort((x, y) => (chg(y) ?? 0) - (chg(x) ?? 0)).slice(0, 8) : cats.slice(0, 8));
	const rects = $derived(w ? treemap(best, (c) => c.mid, w, h) : []);
	// before there is a change to show, every category has its own soft color, so the map reads at a glance
	const HUES = [152, 210, 265, 330, 25, 45, 190, 290, 110, 0, 230, 170];
	const color = (c: C, i: number) => {
		const v = chg(c);
		if (v === null) return p ? 'background:#ecebe6' : `background:hsl(${HUES[i % HUES.length]} 70% 92%)`;
		const a = Math.min(1, 0.3 + Math.abs(v) / 4);
		return v >= 0 ? `background:hsl(150 ${45 + a * 20}% ${90 - a * 28}%)` : `background:hsl(358 ${55 + a * 20}% ${92 - a * 26}%)`;
	};
	const href = (a: App) => (a.slug ? `/app/p/${a.slug}` : `/app/markets/a/${a.id}`);
</script>

<div class="flex flex-col gap-3">
	<div class="flex flex-wrap items-center gap-2 text-sm">
		<ZoneSelect {zones} {zone} label={store} />
		<span class="flex rounded-full bg-black/[0.05] p-1">
			{#each ['', '1', '7', '14', '30'] as k (k)}
				<button class="rounded-full px-4 py-1.5 whitespace-nowrap {period === k ? 'bg-white font-medium shadow-sm' : 'text-ink-2 hover:text-ink'}" onclick={() => pick(k)}>{k === '' ? L.month : k === '1' ? L.day : `${k}d`}</button>
			{/each}
		</span>
	</div>
	{#if missing}<p class="rounded-xl bg-[#fff1c2] px-3 py-2 text-xs text-[#8a6100]">{L.notYet(missing, p === 'max' ? (spans.max ?? null) : null)}</p>{/if}
	<p class="text-xs text-muted">{store} · {p ? L.legend(L.since(String(days(p)))) : L.wait}</p>

	<div class="relative w-full overflow-hidden rounded-[22px] border border-line bg-white" style="height:{h}px" bind:clientWidth={w}>
		{#each rects as r, i (r.item.genre)}
			{@const c = r.item}
			{@const v = chg(c)}
			{@const rows = Math.max(0, Math.floor((r.h - 58) / 30))}
			<div class="absolute flex flex-col overflow-hidden border-2 border-white p-3 {selected === c.genre ? 'z-10 shadow-[inset_0_0_0_2px_#111]' : ''}" style="left:{r.x}px;top:{r.y}px;width:{r.w}px;height:{r.h}px;{color(c, i)}">
				<button class="flex items-start justify-between gap-2 text-left" onclick={() => (selected = selected === c.genre ? '' : c.genre)} aria-pressed={selected === c.genre}>
					<span class="min-w-0">
						<span class="block truncate font-medium {r.w < 110 || r.h < 50 ? 'text-xs' : 'text-[15px]'}">{c.name}</span>
						{#if r.h > 48}<span class="block text-xs text-ink-2">{short(c.mid)}{per}</span>{/if}
					</span>
					{#if v !== null && r.w > 120}<span class="shrink-0 rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold text-white {v >= 0 ? 'bg-[#30a46c]' : 'bg-[#e5484d]'}">{v >= 0 ? '▲' : '▼'} {Math.abs(v).toLocaleString(lang)}%</span>{/if}
				</button>
				{#if rows > 0 && r.w > 150}
					<div class="mt-auto flex flex-col gap-1.5">
						{#each c.top.slice(0, rows) as a (a.id)}
							<a href={href(a)} class="flex min-w-0 items-center gap-2 text-[13px] hover:underline"><img src={a.icon} alt="" class="size-6 shrink-0 rounded-md border border-black/5 bg-white" loading="lazy" /><span class="truncate">{a.name}</span></a>
						{/each}
					</div>
				{/if}
			</div>
		{/each}
	</div>
</div>
