<script lang="ts">
	import SiteNav from '#lib/components/SiteNav.svelte';
	let { data } = $props();
	const w = $derived(data.w);
	const usd = (n: number) => (n >= 1e6 ? `$${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)}M` : n >= 1e3 ? `$${Math.round(n / 1e3)}K` : `$${Math.round(n)}`);
	const when = $derived(new Date(`${w.day}T12:00:00`).toLocaleDateString('en', { day: 'numeric', month: 'long', year: 'numeric' }));
	const span = $derived(w.span === null ? 'this month' : w.span === 1 ? 'in one day' : `in ${w.span} days`);
	const title = $derived(`Fastest-growing apps on the App Store: week of ${when}`);
	const desc = $derived(`${w.rising.slice(0, 3).map((r) => r.name).join(', ')} climbed the US Top Grossing chart. The categories that moved, the apps climbing and the niches with a beatable leader, with revenue estimates.`);
	const url = $derived(`https://getundercut.app/blog/week/${w.day}`);
	const pct = (v: number) => `${v >= 0 ? '+' : '−'}${Math.abs(v).toLocaleString('en')}%`;
	const ld = $derived(JSON.stringify({ '@context': 'https://schema.org', '@type': 'Article', headline: title, description: desc, datePublished: w.day, mainEntityOfPage: url, author: { '@type': 'Organization', name: 'Undercut' }, publisher: { '@type': 'Organization', name: 'Undercut' } }).replace(/</g, '\\u003c'));
</script>

<svelte:head>
	<title>{title} · Undercut</title>
	<meta name="description" content={desc} />
	<link rel="canonical" href={url} />
	<meta property="og:type" content="article" />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={desc} />
	{@html `<script type="application/ld+json">${ld}</script>`}
</svelte:head>

<div class="min-h-dvh bg-[#f6f6f4]">
	<SiteNav signedIn={data.signedIn} />
	<main class="mx-auto flex max-w-[760px] flex-col gap-10 px-5 pt-32 pb-24 text-[17px] leading-relaxed text-ink-2 sm:px-8">
		<nav class="text-sm text-muted"><a href="/blog" class="hover:text-ink">Blog</a> / The App Store this week</nav>
		<header class="flex flex-col gap-4">
			<h1 class="display text-4xl text-ink sm:text-[52px]">{title}</h1>
			<p>What moved on the US App Store’s Top Grossing chart {span}. Revenue figures are Undercut estimates, made from each app’s chart position.</p>
		</header>

		{#if w.rising.length}
			<section class="flex flex-col gap-4">
				<h2 class="text-2xl font-semibold text-ink">Apps climbing the charts</h2>
				<ol class="card divide-y divide-line">
					{#each w.rising as a, i}
						<li class="flex items-center gap-4 px-4 py-3">
							<span class="w-6 text-sm text-muted">{i + 1}</span>
							{#if a.icon}<img src={a.icon} alt="" class="size-10 rounded-xl border border-line" loading="lazy" />{/if}
							<span class="min-w-0 flex-1"><a href={a.url} target="_blank" rel="noopener nofollow" class="block truncate font-medium text-ink hover:underline">{a.name}</a><span class="text-xs text-muted">{a.genre} · {usd(a.low)}–{usd(a.high)}/mo{a.rating ? ` · ${a.rating}★` : ''}</span></span>
							<span class="text-sm font-semibold text-good">{a.move}</span>
						</li>
					{/each}
				</ol>
			</section>
		{/if}

		{#if w.cats.length}
			<section class="flex flex-col gap-4">
				<h2 class="text-2xl font-semibold text-ink">Categories that moved most</h2>
				<ul class="card divide-y divide-line">
					{#each w.cats as c}<li class="flex justify-between px-4 py-3"><span class="font-medium text-ink">{c.genre}</span><span class="text-sm font-semibold {c.change === null ? 'text-muted' : c.change >= 0 ? 'text-good' : 'text-bad'}">{c.change === null ? `${usd(c.low)}–${usd(c.high)}/mo` : pct(c.change)}</span></li>{/each}
				</ul>
			</section>
		{/if}

		{#if w.niches.length}
			<section class="flex flex-col gap-4">
				<h2 class="text-2xl font-semibold text-ink">Niches with a leader you could beat</h2>
				{#each w.niches as n}
					<a href="/blog/niche/{n.slug}" class="card flex flex-col gap-1 p-4 hover:border-black/25"><span class="font-medium text-ink">{n.name}</span><span class="text-sm text-muted">{n.genre} · {n.count} apps share {usd(n.low)}–{usd(n.high)} a month{n.rating ? ` · the leader is rated ${n.rating}★` : ''}</span></a>
				{/each}
			</section>
		{/if}

		<section class="flex flex-col gap-4 rounded-[24px] bg-ink p-7 text-white">
			<h2 class="text-2xl font-semibold">Every market, every day</h2>
			<p class="text-white/70">Undercut tracks the Top Grossing charts on every continent and shows what users hate about each app, so you know what to build.</p>
			<a href="/signup" class="btn self-start bg-white px-5 py-2.5 text-ink">Try Undercut free</a>
		</section>
	</main>
</div>
