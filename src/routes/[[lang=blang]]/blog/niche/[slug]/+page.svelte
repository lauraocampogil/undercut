<script lang="ts">
	import SiteNav from '#lib/components/SiteNav.svelte';
	import { T, blogBase, fmtDate, usd, alternates, SITE } from '#lib/blog-i18n.ts';
	let { data } = $props();
	const t = $derived(T[data.lang]);
	const L = $derived(data.lang);
	const base = $derived(blogBase(data.lang));
	const n = $derived(data.n);
	const year = new Date().getFullYear();
	const range = $derived(`${usd(n.low)}–${usd(n.high)}`);
	const title = $derived(t.nicheTitle(n.name, year));
	const desc = $derived(t.nicheDesc(n.count, n.name, range, n.label === 'beatable'));
	const url = $derived(`${SITE}${base}/niche/${n.slug}`);
	const ld = $derived(JSON.stringify([
		{ '@context': 'https://schema.org', '@type': 'Article', inLanguage: L, headline: title, description: desc, dateModified: n.at ?? undefined, mainEntityOfPage: url, author: { '@type': 'Organization', name: 'Undercut' }, publisher: { '@type': 'Organization', name: 'Undercut' } },
		{ '@context': 'https://schema.org', '@type': 'ItemList', name: n.name, itemListElement: n.apps.map((a, i) => ({ '@type': 'ListItem', position: i + 1, name: a.name, url: a.url })) }
	]).replace(/</g, '\\u003c'));
</script>

<svelte:head>
	<title>{title} · Undercut</title>
	<meta name="description" content={desc} />
	<link rel="canonical" href={url} />
	{#each alternates(`/niche/${n.slug}`) as x}<link rel="alternate" hreflang={x.hreflang} href={x.href} />{/each}
	<meta property="og:title" content={title} />
	<meta property="og:description" content={desc} />
	{@html `<script type="application/ld+json">${ld}</script>`}
</svelte:head>

<div class="min-h-dvh bg-[#f6f6f4]" lang={L}>
	<SiteNav signedIn={data.signedIn} lang={L} />
	<main class="mx-auto flex max-w-[760px] flex-col gap-10 px-5 pt-32 pb-24 text-[17px] leading-relaxed text-ink-2 sm:px-8">
		<nav class="text-sm text-muted"><a href={base} class="hover:text-ink">{t.blog}</a> / {n.genre}</nav>
		<header class="flex flex-col gap-4">
			<h1 class="display text-4xl text-ink sm:text-[52px]">{title}</h1>
			<p>{desc}</p>
		</header>

		<section class="grid grid-cols-2 gap-3 sm:grid-cols-3">
			<div class="card p-4"><p class="text-xl font-semibold text-ink">{range}</p><p class="text-xs text-muted">{t.allApps}</p></div>
			<div class="card p-4"><p class="text-xl font-semibold text-ink">{n.count}</p><p class="text-xs text-muted">{t.inTop}</p></div>
			<div class="card p-4"><p class="text-xl font-semibold text-ink">{Math.round(n.topShare * 100)}%</p><p class="text-xs text-muted">{t.leaderShare}</p></div>
		</section>

		{#if n.label && t.verdict[n.label]}
			<section class="flex flex-col gap-3">
				<h2 class="text-2xl font-semibold text-ink">{t.canEnter}</h2>
				<p>{t.verdict[n.label]}{n.leader ? t.leader(n.leader.name, n.leader.rating, n.leader.released?.slice(0, 4) ?? null) : ''}</p>
			</section>
		{/if}

		<section class="flex flex-col gap-4">
			<h2 class="text-2xl font-semibold text-ink">{t.topList(n.name)}</h2>
			<ol class="card divide-y divide-line">
				{#each n.apps as a, i}
					<li class="flex items-center gap-4 px-4 py-3">
						<span class="w-6 text-sm text-muted">{i + 1}</span>
						{#if a.icon}<img src={a.icon} alt="" class="size-10 rounded-xl border border-line" loading="lazy" />{/if}
						<span class="min-w-0 flex-1"><a href={a.url} target="_blank" rel="noopener nofollow" class="block truncate font-medium text-ink hover:underline">{a.name}</a><span class="text-xs text-muted">{a.seller}{a.released ? ` · ${t.since} ${a.released.slice(0, 4)}` : ''}{a.rating ? ` · ${a.rating}★${a.ratings ? ` (${a.ratings.toLocaleString(L)})` : ''}` : ''}</span></span>
						<span class="text-right text-sm font-semibold text-ink">{usd(a.low)}–{usd(a.high)}<span class="block text-xs font-normal text-muted">{t.month}</span></span>
					</li>
				{/each}
			</ol>
			<p class="text-xs text-muted">{t.estNote(n.at ? fmtDate(n.at, L) : '')}</p>
		</section>

		<section class="flex flex-col gap-4 rounded-[24px] bg-ink p-7 text-white">
			<h2 class="text-2xl font-semibold">{t.gap}</h2>
			<p class="text-white/70">{t.gapSub}</p>
			<a href="/signup" class="btn self-start bg-white px-5 py-2.5 text-ink">{t.try}</a>
		</section>

		{#if n.related.length}
			<section class="flex flex-col gap-3">
				<h2 class="text-xl font-semibold text-ink">{t.otherNiches(n.genre)}</h2>
				<div class="grid gap-2 sm:grid-cols-2">{#each n.related as x}<a href="{base}/niche/{x.slug}" class="rounded-2xl border border-line bg-white px-4 py-3 hover:border-black/25"><span class="font-medium text-ink">{x.name}</span><span class="block text-xs text-muted">{usd(x.low)}–{usd(x.high)}{t.perMonth}</span></a>{/each}</div>
			</section>
		{/if}
	</main>
</div>
