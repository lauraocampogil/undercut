<script lang="ts">
	import SiteNav from '#lib/components/SiteNav.svelte';
	let { data } = $props();
	const a = $derived(data.a);
	const r = $derived(a.research);
	const date = (d: string) => new Date(d).toLocaleDateString('en', { day: 'numeric', month: 'long', year: 'numeric' });
	const host = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return u; } };
	const title = $derived(`How ${a.name} makes money${a.revenue ? ` (${a.revenue}${a.revenueEst ? ' est.' : ''})` : ''}`);
	const desc = $derived((r.thesis || r.summary).slice(0, 158));
	const url = $derived(`https://getundercut.app/blog/${a.slug}`);
	const ld = $derived(JSON.stringify([
		{ '@context': 'https://schema.org', '@type': 'Article', headline: title, description: desc, image: a.icon || undefined, datePublished: a.at, dateModified: a.updatedAt, mainEntityOfPage: url, author: { '@type': 'Organization', name: 'Undercut', url: 'https://getundercut.app' }, publisher: { '@type': 'Organization', name: 'Undercut' }, about: { '@type': 'SoftwareApplication', name: a.name, applicationCategory: a.genre } },
		{ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Blog', item: 'https://getundercut.app/blog' }, { '@type': 'ListItem', position: 2, name: a.name, item: url }] }
	]).replace(/</g, '\\u003c'));
</script>

<svelte:head>
	<title>{title} · Undercut</title>
	<meta name="description" content={desc} />
	<link rel="canonical" href={url} />
	<meta property="og:type" content="article" />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={desc} />
	{#if a.icon}<meta property="og:image" content={a.icon} />{/if}
	<meta name="twitter:card" content="summary" />
	{@html `<script type="application/ld+json">${ld}</script>`}
</svelte:head>

{#snippet facts(list: { text: string; src: string[] }[])}
	<ul class="flex flex-col gap-3">
		{#each list as f}<li class="flex gap-3"><span class="mt-2.5 size-1.5 shrink-0 rounded-full bg-ink"></span><span>{f.text}{#each f.src.slice(0, 2) as u}<a href={u} target="_blank" rel="noopener nofollow" class="ml-1.5 text-xs text-muted underline">{host(u)}</a>{/each}</span></li>{/each}
	</ul>
{/snippet}

<div class="min-h-dvh bg-[#f6f6f4]">
	<SiteNav signedIn={data.signedIn} />
	<main class="mx-auto flex max-w-[760px] flex-col gap-10 px-5 pt-32 pb-24 text-[17px] leading-relaxed text-ink-2 sm:px-8">
		<nav class="text-sm text-muted"><a href="/blog" class="hover:text-ink">Blog</a> / Breakdown #{a.n}</nav>
		<header class="flex flex-col gap-5">
			<div class="flex items-center gap-4">
				{#if a.icon}<img src={a.icon} alt="{a.name} icon" class="size-16 rounded-2xl border border-line" />{/if}
				<p class="text-sm text-muted">{a.genre} · {date(a.at)}</p>
			</div>
			<h1 class="display text-4xl text-ink sm:text-[52px]">{title}</h1>
			{#if r.thesis}<p class="text-xl text-ink">{r.thesis}</p>{/if}
		</header>

		<section class="grid grid-cols-2 gap-3 sm:grid-cols-4">
			{#if a.revenue}<div class="card p-4"><p class="text-xl font-semibold text-ink">{a.revenue}</p><p class="text-xs text-muted">{a.revenueEst ? 'revenue · Undercut estimate' : 'revenue (published)'}</p></div>{/if}
			{#if a.traction?.installs}<div class="card p-4"><p class="text-xl font-semibold text-ink">{a.traction.installs}</p><p class="text-xs text-muted">installs</p></div>{/if}
			{#if a.traction?.ratings}<div class="card p-4"><p class="text-xl font-semibold text-ink">{a.traction.ratings.toLocaleString('en')}</p><p class="text-xs text-muted">ratings</p></div>{/if}
			{#if a.founded}<div class="card p-4"><p class="text-xl font-semibold text-ink">{a.founded}</p><p class="text-xs text-muted">founded</p></div>{/if}
		</section>

		{#if r.summary}<p>{r.summary}</p>{/if}

		{#if r.why.length}<section class="flex flex-col gap-4"><h2 class="text-2xl font-semibold text-ink">Why it works</h2>{@render facts(r.why)}</section>{/if}
		{#if r.money.length || r.revenue}<section class="flex flex-col gap-4"><h2 class="text-2xl font-semibold text-ink">How {a.name} makes money</h2>{@render facts(r.money.length ? r.money : [r.revenue!])}</section>{/if}
		{#if r.growth.length}<section class="flex flex-col gap-4"><h2 class="text-2xl font-semibold text-ink">How it grew</h2>{@render facts(r.growth)}</section>{/if}
		{#if r.channels.length}
			<section class="flex flex-col gap-4">
				<h2 class="text-2xl font-semibold text-ink">Its marketing, channel by channel</h2>
				{#each r.channels as c}<div class="card p-5"><h3 class="font-semibold text-ink">{c.channel}</h3><p class="mt-1 text-base">{c.what}</p></div>{/each}
			</section>
		{/if}
		{#if a.complaints.length}
			<section class="flex flex-col gap-4">
				<h2 class="text-2xl font-semibold text-ink">What its users complain about</h2>
				<p class="text-base">From {a.name}’s 1–2★ reviews on the App Store and Google Play: the problems users mention most.</p>
				<ol class="card divide-y divide-line">{#each a.complaints as c, i}<li class="flex justify-between gap-4 px-5 py-3"><span>{i + 1}. {c.label}</span><span class="text-sm text-muted tabular-nums">{c.n} reviews</span></li>{/each}</ol>
				{#each a.quotes as q}<blockquote class="border-l-2 border-line pl-4 text-base italic">“{q.text}” <span class="not-italic text-xs text-muted">{q.stars}★ review</span></blockquote>{/each}
			</section>
		{/if}
		{#if r.playbook.length}
			<section class="flex flex-col gap-4">
				<h2 class="text-2xl font-semibold text-ink">How to apply it to your app</h2>
				<ol class="flex list-decimal flex-col gap-2 pl-5">{#each r.playbook as p}<li>{p}</li>{/each}</ol>
			</section>
		{/if}

		<section class="flex flex-col gap-4 rounded-[24px] bg-ink p-7 text-white">
			<h2 class="text-2xl font-semibold">See all of {a.name}’s data</h2>
			<p class="text-white/70">Every complaint with its reviews{a.competitors.length ? `, side by side with ${a.competitors.map((c) => c.name).join(', ')}` : ''}, and the gap no app fills yet. Free.</p>
			<a href="/p/{a.slug}" class="btn self-start bg-white px-5 py-2.5 text-ink">Open the full case study</a>
		</section>

		{#if a.sources.length}
			<section class="flex flex-col gap-2 text-sm">
				<h2 class="font-semibold text-ink">Sources</h2>
				<ul class="flex flex-col gap-1">{#each a.sources.slice(0, 12) as s}<li><a href={s.url} target="_blank" rel="noopener nofollow" class="text-muted underline">{s.title || host(s.url)}</a></li>{/each}</ul>
			</section>
		{/if}

		{#if a.others.length}
			<section class="flex flex-col gap-3">
				<h2 class="text-xl font-semibold text-ink">More breakdowns</h2>
				{#each a.others as o}<a href="/blog/{o.slug}" class="flex items-center gap-3 rounded-2xl border border-line bg-white p-3 hover:border-black/25">{#if o.icon}<img src={o.icon} alt="" class="size-10 rounded-xl" loading="lazy" />{/if}<span class="font-medium text-ink">How {o.name} makes money</span></a>{/each}
			</section>
		{/if}
	</main>
</div>
