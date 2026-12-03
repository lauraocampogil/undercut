<script lang="ts">
	import SiteNav from '#lib/components/SiteNav.svelte';
	import { reveal } from '#lib/motion.ts';
	let { data } = $props();
	const date = (d: string) => new Date(d.length === 10 ? `${d}T12:00:00` : d).toLocaleDateString('en', { day: 'numeric', month: 'long', year: 'numeric' });
	const usd = (n: number) => (n >= 1e6 ? `$${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)}M` : n >= 1e3 ? `$${Math.round(n / 1e3)}K` : `$${Math.round(n)}`);
	const desc = 'How real apps make money, grow and lose users: a new app breakdown every 3 days, the App Store each week, and what every niche earns.';
</script>

<svelte:head>
	<title>Blog: app breakdowns, App Store trends and niches · Undercut</title>
	<meta name="description" content={desc} />
	<link rel="canonical" href="https://getundercut.app/blog" />
	<meta property="og:title" content="The Undercut blog" />
	<meta property="og:description" content={desc} />
	<link rel="alternate" type="application/rss+xml" title="Undercut blog" href="https://getundercut.app/blog/rss.xml" />
</svelte:head>

<div class="min-h-dvh bg-[#f6f6f4]">
	<SiteNav signedIn={data.signedIn} />
	<main class="mx-auto flex max-w-[960px] flex-col gap-16 px-5 pt-32 pb-24 sm:px-8">
		<header class="flex flex-col gap-4" use:reveal>
			<h1 class="display text-5xl sm:text-[64px]">The blog</h1>
			<p class="max-w-2xl text-lg text-ink-2">{desc}</p>
		</header>

		{#if data.posts.length}
			<section class="flex flex-col gap-5">
				<h2 class="text-2xl font-semibold tracking-tight">App breakdowns</h2>
				<div class="grid gap-3 md:grid-cols-2">
					{#each data.posts as p, i (p.slug)}
						<a href="/blog/{p.slug}" class="group flex flex-col gap-3 rounded-[20px] border border-line bg-white p-5 transition-colors hover:border-black/25 {i === 0 ? 'md:col-span-2' : ''}" use:reveal>
							<span class="flex items-center gap-3">
								{#if p.icon}<img src={p.icon} alt="" class="size-12 rounded-2xl border border-line" loading="lazy" />{/if}
								<span class="text-xs text-muted">Breakdown #{p.n} · {p.genre} · {date(p.at)}</span>
							</span>
							<span class="text-xl leading-snug font-semibold group-hover:underline">How {p.name} makes money{p.revenue ? `: ${p.revenue}` : ''}</span>
							<span class="line-clamp-3 text-sm text-ink-2">{p.thesis || p.summary}</span>
							{#if p.revenueEst}<span class="text-xs text-muted">Revenue: Undercut estimate</span>{/if}
						</a>
					{/each}
				</div>
			</section>
		{/if}

		{#if data.weeks.length}
			<section class="flex flex-col gap-5">
				<h2 class="text-2xl font-semibold tracking-tight">The App Store this week</h2>
				<div class="card divide-y divide-line">
					{#each data.weeks as w (w.day)}
						<a href="/blog/week/{w.day}" class="flex flex-col gap-1 p-4 hover:bg-tile sm:flex-row sm:items-center sm:justify-between">
							<span class="font-medium">Week of {date(w.day)}</span>
							<span class="text-sm text-muted">{w.cat ? `${w.cat} moved most` : ''}{w.top ? ` · ${w.top} climbing` : ''}</span>
						</a>
					{/each}
				</div>
			</section>
		{/if}

		{#if data.niches.length}
			<section class="flex flex-col gap-5">
				<h2 class="text-2xl font-semibold tracking-tight">How much apps make, niche by niche</h2>
				<p class="text-sm text-muted">US App Store, Top Grossing. Revenue: Undercut estimates, updated daily.</p>
				<div class="grid gap-2 sm:grid-cols-2 md:grid-cols-3">
					{#each data.niches as n (n.slug)}
						<a href="/blog/niche/{n.slug}" class="flex flex-col gap-1 rounded-2xl border border-line bg-white px-4 py-3 hover:border-black/25">
							<span class="font-medium">{n.name}</span>
							<span class="text-xs text-muted">{n.genre} · {n.count} apps · {usd(n.low)}–{usd(n.high)}/mo{n.beatable ? ' · beatable leader' : ''}</span>
						</a>
					{/each}
				</div>
			</section>
		{/if}
	</main>
</div>
