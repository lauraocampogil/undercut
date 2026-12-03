<script lang="ts">
	import SiteNav from '#lib/components/SiteNav.svelte';
	import { T, blogBase, fmtDate, alternates, SITE } from '#lib/blog-i18n.ts';
	let { data } = $props();
	const t = $derived(T[data.lang]);
	const base = $derived(blogBase(data.lang));
	const a = $derived(data.a);
	const r = $derived(a.research);
	const host = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return u; } };
	const title = $derived(`${t.makesMoney(a.name)}${a.revenue ? ` (${a.revenue}${a.revenueEst ? ` ${t.est}` : ''})` : ''}`);
	const desc = $derived((r.thesis || r.summary).slice(0, 158));
	const url = $derived(`${SITE}${base}/${a.slug}`);
	const ld = $derived(JSON.stringify([
		{ '@context': 'https://schema.org', '@type': 'Article', inLanguage: data.lang, headline: title, description: desc, image: a.icon || undefined, datePublished: a.at, dateModified: a.updatedAt, mainEntityOfPage: url, author: { '@type': 'Organization', name: 'Undercut', url: SITE }, publisher: { '@type': 'Organization', name: 'Undercut' }, about: { '@type': 'SoftwareApplication', name: a.name, applicationCategory: a.genre } },
		{ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Blog', item: `${SITE}${base}` }, { '@type': 'ListItem', position: 2, name: a.name, item: url }] }
	]).replace(/</g, '\\u003c'));
</script>

<svelte:head>
	<title>{title} · Undercut</title>
	<meta name="description" content={desc} />
	<link rel="canonical" href={url} />
	{#each alternates(`/${a.slug}`) as x}<link rel="alternate" hreflang={x.hreflang} href={x.href} />{/each}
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

<div class="min-h-dvh bg-[#f6f6f4]" lang={data.lang}>
	<SiteNav signedIn={data.signedIn} lang={data.lang} />
	<main class="mx-auto flex max-w-[760px] flex-col gap-10 px-5 pt-32 pb-24 text-[17px] leading-relaxed text-ink-2 sm:px-8">
		<nav class="text-sm text-muted"><a href={base} class="hover:text-ink">{t.blog}</a> / Breakdown #{a.n}</nav>
		<header class="flex flex-col gap-5">
			<div class="flex items-center gap-4">
				{#if a.icon}<img src={a.icon} alt="{a.name} icon" class="size-16 rounded-2xl border border-line" />{/if}
				<p class="text-sm text-muted">{a.genre} · {fmtDate(a.at, data.lang)}</p>
			</div>
			<h1 class="display text-4xl text-ink sm:text-[52px]">{title}</h1>
			{#if r.thesis}<p class="text-xl text-ink">{r.thesis}</p>{/if}
		</header>

		<section class="grid grid-cols-2 gap-3 sm:grid-cols-4">
			{#if a.revenue}<div class="card p-4"><p class="text-xl font-semibold text-ink">{a.revenue}</p><p class="text-xs text-muted">{a.revenueEst ? t.revenueEstL : t.revenuePub}</p></div>{/if}
			{#if a.traction?.installs}<div class="card p-4"><p class="text-xl font-semibold text-ink">{a.traction.installs}</p><p class="text-xs text-muted">{t.installs}</p></div>{/if}
			{#if a.traction?.ratings}<div class="card p-4"><p class="text-xl font-semibold text-ink">{a.traction.ratings.toLocaleString(data.lang)}</p><p class="text-xs text-muted">{t.ratings}</p></div>{/if}
			{#if a.founded}<div class="card p-4"><p class="text-xl font-semibold text-ink">{a.founded}</p><p class="text-xs text-muted">{t.founded}</p></div>{/if}
		</section>

		{#if r.summary}<p>{r.summary}</p>{/if}

		{#if r.why.length}<section class="flex flex-col gap-4"><h2 class="text-2xl font-semibold text-ink">{t.why}</h2>{@render facts(r.why)}</section>{/if}
		{#if r.money.length || r.revenue}<section class="flex flex-col gap-4"><h2 class="text-2xl font-semibold text-ink">{t.money(a.name)}</h2>{@render facts(r.money.length ? r.money : [r.revenue!])}</section>{/if}
		{#if r.growth.length}<section class="flex flex-col gap-4"><h2 class="text-2xl font-semibold text-ink">{t.growth}</h2>{@render facts(r.growth)}</section>{/if}
		{#if r.channels.length}
			<section class="flex flex-col gap-4">
				<h2 class="text-2xl font-semibold text-ink">{t.channels}</h2>
				{#each r.channels as c}<div class="card p-5"><h3 class="font-semibold text-ink">{c.channel}</h3><p class="mt-1 text-base">{c.what}</p></div>{/each}
			</section>
		{/if}
		{#if a.complaints.length}
			<section class="flex flex-col gap-4">
				<h2 class="text-2xl font-semibold text-ink">{t.complaints}</h2>
				<p class="text-base">{t.complaintsSub(a.name)}</p>
				<ol class="card divide-y divide-line">{#each a.complaints as c, i}<li class="flex justify-between gap-4 px-5 py-3"><span>{i + 1}. {c.label}</span><span class="text-sm text-muted tabular-nums">{c.n} {t.reviews}</span></li>{/each}</ol>
				{#each a.quotes as q}<blockquote class="border-l-2 border-line pl-4 text-base italic" lang="en">“{q.text}” <span class="not-italic text-xs text-muted">{q.stars}★ {t.review}</span></blockquote>{/each}
			</section>
		{/if}
		{#if r.playbook.length}
			<section class="flex flex-col gap-4">
				<h2 class="text-2xl font-semibold text-ink">{t.playbook}</h2>
				<ol class="flex list-decimal flex-col gap-2 pl-5">{#each r.playbook as p}<li>{p}</li>{/each}</ol>
			</section>
		{/if}

		<section class="flex flex-col gap-4 rounded-[24px] bg-ink p-7 text-white">
			<h2 class="text-2xl font-semibold">{t.seeAll(a.name)}</h2>
			<p class="text-white/70">{t.seeAllSub(a.competitors.map((c) => c.name).join(', '))}</p>
			<a href="/p/{a.slug}{data.lang === 'en' ? '' : `?lang=${data.lang}`}" class="btn self-start bg-white px-5 py-2.5 text-ink">{t.openCase}</a>
		</section>

		{#if a.sources.length}
			<section class="flex flex-col gap-2 text-sm">
				<h2 class="font-semibold text-ink">{t.sources}</h2>
				<ul class="flex flex-col gap-1">{#each a.sources.slice(0, 12) as s}<li><a href={s.url} target="_blank" rel="noopener nofollow" class="text-muted underline">{s.title || host(s.url)}</a></li>{/each}</ul>
			</section>
		{/if}

		{#if a.others.length}
			<section class="flex flex-col gap-3">
				<h2 class="text-xl font-semibold text-ink">{t.more}</h2>
				{#each a.others as o}<a href="{base}/{o.slug}" class="flex items-center gap-3 rounded-2xl border border-line bg-white p-3 hover:border-black/25">{#if o.icon}<img src={o.icon} alt="" class="size-10 rounded-xl" loading="lazy" />{/if}<span class="font-medium text-ink">{t.makesMoney(o.name)}</span></a>{/each}
			</section>
		{/if}
	</main>
</div>
