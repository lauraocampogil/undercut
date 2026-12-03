<script lang="ts">
	import SiteNav from '#lib/components/SiteNav.svelte';
	import { reveal } from '#lib/motion.ts';
	import { T, blogBase, fmtDate, usd, alternates, SITE } from '#lib/blog-i18n.ts';
	let { data } = $props();
	const t = $derived(T[data.lang]);
	const base = $derived(blogBase(data.lang));
</script>

<svelte:head>
	<title>{t.indexTitle} · Undercut</title>
	<meta name="description" content={t.desc} />
	<link rel="canonical" href="{SITE}{base}" />
	{#each alternates('') as a}<link rel="alternate" hreflang={a.hreflang} href={a.href} />{/each}
	<meta property="og:title" content="{t.heading} · Undercut" />
	<meta property="og:description" content={t.desc} />
	<link rel="alternate" type="application/rss+xml" title="Undercut blog" href="{SITE}{base}/rss.xml" />
</svelte:head>

<div class="min-h-dvh bg-[#f6f6f4]" lang={data.lang}>
	<SiteNav signedIn={data.signedIn} lang={data.lang} />
	<main class="mx-auto flex max-w-[960px] flex-col gap-16 px-5 pt-32 pb-24 sm:px-8">
		<header class="flex flex-col gap-4" use:reveal>
			<h1 class="display text-5xl sm:text-[64px]">{t.heading}</h1>
			<p class="max-w-2xl text-lg text-ink-2">{t.desc}</p>
			<p class="flex gap-2 text-sm">{#each [['en', 'English'], ['fr', 'Français'], ['es', 'Español']] as [l, name]}<a href={blogBase(l as 'en')} class="rounded-full px-3 py-1 {l === data.lang ? 'bg-ink text-white' : 'border border-line text-muted hover:text-ink'}">{name}</a>{/each}</p>
		</header>

		{#if data.posts.length}
			<section class="flex flex-col gap-5">
				<h2 class="text-2xl font-semibold tracking-tight">{t.breakdowns}</h2>
				<div class="grid gap-3 md:grid-cols-2">
					{#each data.posts as p, i (p.slug)}
						<a href="{base}/{p.slug}" class="group flex flex-col gap-3 rounded-[20px] border border-line bg-white p-5 transition-colors hover:border-black/25 {i === 0 ? 'md:col-span-2' : ''}" use:reveal>
							<span class="flex items-center gap-3">
								{#if p.icon}<img src={p.icon} alt="" class="size-12 rounded-2xl border border-line" loading="lazy" />{/if}
								<span class="text-xs text-muted">Breakdown #{p.n} · {p.genre} · {fmtDate(p.at, data.lang)}</span>
							</span>
							<span class="text-xl leading-snug font-semibold group-hover:underline">{t.makesMoney(p.name)}{p.revenue ? `: ${p.revenue}` : ''}</span>
							<span class="line-clamp-3 text-sm text-ink-2">{p.thesis || p.summary}</span>
							{#if p.revenueEst}<span class="text-xs text-muted">{t.revEst}</span>{/if}
						</a>
					{/each}
				</div>
			</section>
		{/if}

		{#if data.weeks.length}
			<section class="flex flex-col gap-5">
				<h2 class="text-2xl font-semibold tracking-tight">{t.weekly}</h2>
				<div class="card divide-y divide-line">
					{#each data.weeks as w (w.day)}
						<a href="{base}/week/{w.day}" class="flex flex-col gap-1 p-4 hover:bg-tile sm:flex-row sm:items-center sm:justify-between">
							<span class="font-medium">{t.weekOf(fmtDate(w.day, data.lang))}</span>
							<span class="text-sm text-muted">{w.cat ? t.movedMost(w.cat) : ''}{w.top ? ` · ${t.climbing(w.top)}` : ''}</span>
						</a>
					{/each}
				</div>
			</section>
		{/if}

		{#if data.niches.length}
			<section class="flex flex-col gap-5">
				<h2 class="text-2xl font-semibold tracking-tight">{t.nichesH}</h2>
				<p class="text-sm text-muted">{t.nichesNote}</p>
				<div class="grid gap-2 sm:grid-cols-2 md:grid-cols-3">
					{#each data.niches as n (n.slug)}
						<a href="{base}/niche/{n.slug}" class="flex flex-col gap-1 rounded-2xl border border-line bg-white px-4 py-3 hover:border-black/25">
							<span class="font-medium">{n.name}</span>
							<span class="text-xs text-muted">{n.genre} · {n.count} {t.apps} · {usd(n.low)}–{usd(n.high)}{t.perMonth}{n.beatable ? ` · ${t.beatableTag}` : ''}</span>
						</a>
					{/each}
				</div>
			</section>
		{/if}
	</main>
</div>
