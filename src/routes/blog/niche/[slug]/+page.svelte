<script lang="ts">
	import SiteNav from '#lib/components/SiteNav.svelte';
	let { data } = $props();
	const n = $derived(data.n);
	const usd = (v: number) => (v >= 1e6 ? `$${(v / 1e6).toFixed(v >= 1e7 ? 0 : 1)}M` : v >= 1e3 ? `$${Math.round(v / 1e3)}K` : `$${Math.round(v)}`);
	const year = new Date().getFullYear();
	const title = $derived(`How much do ${n.name.toLowerCase()} make? (${year})`);
	const desc = $derived(`${n.count} ${n.name.toLowerCase()} in the US App Store’s Top Grossing chart share about ${usd(n.low)}–${usd(n.high)} a month (Undercut estimate). Who leads, what each app makes${n.label === 'beatable' ? ', and why the leader can be beaten' : ''}.`);
	const url = $derived(`https://getundercut.app/blog/niche/${n.slug}`);
	const share = $derived(Math.round(n.topShare * 100));
	const VERDICT: Record<string, string> = {
		beatable: 'A niche with a leader you could beat: the leader does not hold most of the money, or its users rate it poorly.',
		dominated: 'Dominated: one app takes most of the money. Hard to enter head-on; a narrower sub-niche works better.',
		crowded: 'Crowded: many apps share the money. You need a clear angle that the others miss.',
		open: 'Open: few apps, and no clear leader yet.'
	};
	const ld = $derived(JSON.stringify([
		{ '@context': 'https://schema.org', '@type': 'Article', headline: title, description: desc, dateModified: n.at ?? undefined, mainEntityOfPage: url, author: { '@type': 'Organization', name: 'Undercut' }, publisher: { '@type': 'Organization', name: 'Undercut' } },
		{ '@context': 'https://schema.org', '@type': 'ItemList', name: `Top ${n.name.toLowerCase()}`, itemListElement: n.apps.map((a, i) => ({ '@type': 'ListItem', position: i + 1, name: a.name, url: a.url })) }
	]).replace(/</g, '\\u003c'));
</script>

<svelte:head>
	<title>{title} · Undercut</title>
	<meta name="description" content={desc} />
	<link rel="canonical" href={url} />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={desc} />
	{@html `<script type="application/ld+json">${ld}</script>`}
</svelte:head>

<div class="min-h-dvh bg-[#f6f6f4]">
	<SiteNav signedIn={data.signedIn} />
	<main class="mx-auto flex max-w-[760px] flex-col gap-10 px-5 pt-32 pb-24 text-[17px] leading-relaxed text-ink-2 sm:px-8">
		<nav class="text-sm text-muted"><a href="/blog" class="hover:text-ink">Blog</a> / {n.genre}</nav>
		<header class="flex flex-col gap-4">
			<h1 class="display text-4xl text-ink sm:text-[52px]">{title}</h1>
			<p>{desc}</p>
		</header>

		<section class="grid grid-cols-2 gap-3 sm:grid-cols-3">
			<div class="card p-4"><p class="text-xl font-semibold text-ink">{usd(n.low)}–{usd(n.high)}</p><p class="text-xs text-muted">a month, all apps · estimate</p></div>
			<div class="card p-4"><p class="text-xl font-semibold text-ink">{n.count}</p><p class="text-xs text-muted">apps in the Top Grossing</p></div>
			<div class="card p-4"><p class="text-xl font-semibold text-ink">{share}%</p><p class="text-xs text-muted">of the money goes to the leader</p></div>
		</section>

		{#if n.label && VERDICT[n.label]}
			<section class="flex flex-col gap-3">
				<h2 class="text-2xl font-semibold text-ink">Can a new app enter?</h2>
				<p>{VERDICT[n.label]}{#if n.leader} The leader is {n.leader.name}{n.leader.rating ? `, rated ${n.leader.rating}★` : ''}{n.leader.released ? `, launched in ${n.leader.released.slice(0, 4)}` : ''}.{/if}</p>
			</section>
		{/if}

		<section class="flex flex-col gap-4">
			<h2 class="text-2xl font-semibold text-ink">The top {n.name.toLowerCase()} and what they make</h2>
			<ol class="card divide-y divide-line">
				{#each n.apps as a, i}
					<li class="flex items-center gap-4 px-4 py-3">
						<span class="w-6 text-sm text-muted">{i + 1}</span>
						{#if a.icon}<img src={a.icon} alt="" class="size-10 rounded-xl border border-line" loading="lazy" />{/if}
						<span class="min-w-0 flex-1"><a href={a.url} target="_blank" rel="noopener nofollow" class="block truncate font-medium text-ink hover:underline">{a.name}</a><span class="text-xs text-muted">{a.seller}{a.released ? ` · since ${a.released.slice(0, 4)}` : ''}{a.rating ? ` · ${a.rating}★${a.ratings ? ` (${a.ratings.toLocaleString('en')})` : ''}` : ''}</span></span>
						<span class="text-right text-sm font-semibold text-ink">{usd(a.low)}–{usd(a.high)}<span class="block text-xs font-normal text-muted">/month</span></span>
					</li>
				{/each}
			</ol>
			<p class="text-xs text-muted">Estimates from each app’s position in the US Top Grossing chart{n.at ? `, updated ${new Date(n.at).toLocaleDateString('en', { day: 'numeric', month: 'long', year: 'numeric' })}` : ''}. Not official figures.</p>
		</section>

		<section class="flex flex-col gap-4 rounded-[24px] bg-ink p-7 text-white">
			<h2 class="text-2xl font-semibold">Find the gap in this niche</h2>
			<p class="text-white/70">Undercut reads these apps’ bad reviews and shows what users ask for that nobody does well yet.</p>
			<a href="/signup" class="btn self-start bg-white px-5 py-2.5 text-ink">Try Undercut free</a>
		</section>

		{#if n.related.length}
			<section class="flex flex-col gap-3">
				<h2 class="text-xl font-semibold text-ink">Other {n.genre} niches</h2>
				<div class="grid gap-2 sm:grid-cols-2">{#each n.related as x}<a href="/blog/niche/{x.slug}" class="rounded-2xl border border-line bg-white px-4 py-3 hover:border-black/25"><span class="font-medium text-ink">{x.name}</span><span class="block text-xs text-muted">{usd(x.low)}–{usd(x.high)}/mo</span></a>{/each}</div>
			</section>
		{/if}
	</main>
</div>
