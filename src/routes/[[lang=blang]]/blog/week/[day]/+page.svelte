<script lang="ts">
	import SiteNav from '#lib/components/SiteNav.svelte';
	import { T, blogBase, fmtDate, usd, alternates, SITE } from '#lib/blog-i18n.ts';
	let { data } = $props();
	const t = $derived(T[data.lang]);
	const L = $derived(data.lang);
	const base = $derived(blogBase(data.lang));
	const w = $derived(data.w);
	const title = $derived(t.weekTitle(fmtDate(w.day, L)));
	const desc = $derived(t.weekDesc(w.rising.slice(0, 3).map((r) => r.name).join(', ')));
	const url = $derived(`${SITE}${base}/week/${w.day}`);
	const pct = (v: number) => `${v >= 0 ? '+' : '−'}${Math.abs(v).toLocaleString('en')}%`;
	const ld = $derived(JSON.stringify({ '@context': 'https://schema.org', '@type': 'Article', inLanguage: L, headline: title, description: desc, datePublished: w.day, mainEntityOfPage: url, author: { '@type': 'Organization', name: 'Undercut' }, publisher: { '@type': 'Organization', name: 'Undercut' } }).replace(/</g, '\\u003c'));
</script>

<svelte:head>
	<title>{title} · Undercut</title>
	<meta name="description" content={desc} />
	<link rel="canonical" href={url} />
	{#each alternates(`/week/${w.day}`) as x}<link rel="alternate" hreflang={x.hreflang} href={x.href} />{/each}
	<meta property="og:type" content="article" />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={desc} />
	{@html `<script type="application/ld+json">${ld}</script>`}
</svelte:head>

<div class="min-h-dvh bg-[#f6f6f4]" lang={L}>
	<SiteNav signedIn={data.signedIn} lang={L} />
	<main class="mx-auto flex max-w-[760px] flex-col gap-10 px-5 pt-32 pb-24 text-[17px] leading-relaxed text-ink-2 sm:px-8">
		<nav class="text-sm text-muted"><a href={base} class="hover:text-ink">{t.blog}</a> / {t.weekly}</nav>
		<header class="flex flex-col gap-4">
			<h1 class="display text-4xl text-ink sm:text-[52px]">{title}</h1>
			<p>{t.weekIntro(t.span(w.span))}</p>
		</header>

		{#if w.rising.length}
			<section class="flex flex-col gap-4">
				<h2 class="text-2xl font-semibold text-ink">{t.rising}</h2>
				<ol class="card divide-y divide-line">
					{#each w.rising as a, i}
						<li class="flex items-center gap-4 px-4 py-3">
							<span class="w-6 text-sm text-muted">{i + 1}</span>
							{#if a.icon}<img src={a.icon} alt="" class="size-10 rounded-xl border border-line" loading="lazy" />{/if}
							<span class="min-w-0 flex-1"><a href={a.url} target="_blank" rel="noopener nofollow" class="block truncate font-medium text-ink hover:underline">{a.name}</a><span class="text-xs text-muted">{a.genre[L]} · {usd(a.low)}–{usd(a.high)}{t.perMonth}{a.rating ? ` · ${a.rating}★` : ''}</span></span>
							<span class="text-sm font-semibold text-good">{a.move}</span>
						</li>
					{/each}
				</ol>
			</section>
		{/if}

		{#if w.cats.length}
			<section class="flex flex-col gap-4">
				<h2 class="text-2xl font-semibold text-ink">{t.cats}</h2>
				<ul class="card divide-y divide-line">
					{#each w.cats as c}<li class="flex justify-between px-4 py-3"><span class="font-medium text-ink">{c.genre[L]}</span><span class="text-sm font-semibold {c.change === null ? 'text-muted' : c.change >= 0 ? 'text-good' : 'text-bad'}">{c.change === null ? `${usd(c.low)}–${usd(c.high)}${t.perMonth}` : pct(c.change)}</span></li>{/each}
				</ul>
			</section>
		{/if}

		{#if w.niches.length}
			<section class="flex flex-col gap-4">
				<h2 class="text-2xl font-semibold text-ink">{t.beatable}</h2>
				{#each w.niches as n}
					<a href="{base}/niche/{n.slug}" class="card flex flex-col gap-1 p-4 hover:border-black/25"><span class="font-medium text-ink">{n.name[L]}</span><span class="text-sm text-muted">{n.genre[L]} · {t.share(n.count, `${usd(n.low)}–${usd(n.high)}`, n.rating)}</span></a>
				{/each}
			</section>
		{/if}

		<section class="flex flex-col gap-4 rounded-[24px] bg-ink p-7 text-white">
			<h2 class="text-2xl font-semibold">{t.everyMarket}</h2>
			<p class="text-white/70">{t.everyMarketSub}</p>
			<a href="/signup" class="btn self-start bg-white px-5 py-2.5 text-ink">{t.try}</a>
		</section>
	</main>
</div>
