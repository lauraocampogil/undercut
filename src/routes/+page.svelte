<script lang="ts">
	import { isSmall } from '#lib/size.ts';
	import { seatsView, seatsT } from '#lib/seats-i18n.ts';
	import SiteNav from '#lib/components/SiteNav.svelte';
	import HeroMock from '#lib/components/landing/HeroMock.svelte';
	import Marquee from '#lib/components/landing/Marquee.svelte';
	import HowStory from '#lib/components/landing/HowStory.svelte';
	import Faq from '#lib/components/landing/Faq.svelte';
	import { reveal } from '#lib/motion.ts';
	import { PRICE } from '#lib/pricing.ts';
	import { SITE } from '#lib/site-i18n.ts';
	import { PUB } from '#lib/public-i18n.ts';
	let { data } = $props();

	const t = $derived(SITE[data.lang]);
	const amount = PRICE.full.replace('/mo', '');
	const wl = $derived(data.waitlist); // waitlist mode: every button leads to the waitlist, signed in or not (the app is behind Log in)
	const go = (p: string) => (wl ? '/waitlist' : p); // waitlist mode: every button leads to the list (doors open in rounds)
	const WL = {
		en: { pill: 'Early access · 30 founding spots at €29', ph: 'you@email.com', cta: 'Join the waitlist' },
		fr: { pill: 'Accès anticipé · 30 places fondateur à 29 €', ph: 'vous@email.com', cta: 'Rejoindre la liste' },
		es: { pill: 'Acceso anticipado · 30 plazas de fundador a 29 €', ph: 'tu@email.com', cta: 'Unirme a la lista' }
	};
	const w = $derived(WL[data.lang as 'en' | 'fr' | 'es']);
	const DOORS = {
		en: { open: (l: number, d: string) => `Doors open · ${l} places left${d ? ` · closes ${d}` : ''}`, next: (d: string) => `Doors closed · next opening ${d}`, closed: 'Doors closed · join the list for the next opening' },
		fr: { open: (l: number, d: string) => `Portes ouvertes · ${l} places restantes${d ? ` · ferme le ${d}` : ''}`, next: (d: string) => `Portes fermées · prochaine ouverture le ${d}`, closed: 'Portes fermées · rejoignez la liste pour la prochaine ouverture' },
		es: { open: (l: number, d: string) => `Puertas abiertas · quedan ${l} plazas${d ? ` · cierra el ${d}` : ''}`, next: (d: string) => `Puertas cerradas · próxima apertura el ${d}`, closed: 'Puertas cerradas · únete a la lista para la próxima apertura' }
	};
	const day = (d: string) => new Date(d).toLocaleDateString(data.lang, { day: 'numeric', month: 'long' });
	const doorsText = $derived.by(() => {
		const D = DOORS[data.lang as 'en' | 'fr' | 'es'];
		const d = data.doors;
		if (d?.open) return D.open(d.left, d.closesAt ? day(d.closesAt) : '');
		if (d?.next) return D.next(day(d.next));
		return D.closed;
	});
	const seats = $derived(seatsView(data.lang, data.seats));
	const ST = $derived(seatsT(data.lang));
	const mins = (at: string) => Math.round((Date.now() - Date.parse(at)) / 60000);
	const unlock = $derived(go(data.signedIn ? '/app/settings/billing' : '/signup'));
	const L = $derived(PUB[data.lang]);
	const faq = $derived(L.faq.items as [string, string][]);
	// the market: the apps users complain about most (where the ideas are)
	// the case studies on the landing: small apps first (Undercut's focus), then the big ones
	const ratingsOf = (r: (typeof data.rows)[number]) => r.bd?.ratings ?? r.app.count ?? 0;
	const rows = $derived(
		[...data.rows.filter((r) => !r.locked && r.app.icon)]
			.sort((x, y) => Number(Boolean(y.founder)) - Number(Boolean(x.founder)) || Number(isSmall(y)) - Number(isSmall(x)))
			.slice(0, 10)
			.map((r) => ({ slug: r.slug, name: r.app.name, icon: r.app.icon, genre: r.app.genre, installs: r.bd?.installs ?? null, model: r.bd?.model ?? null, grossing: r.bd?.grossing ?? null, founder: Boolean(r.founder) }))
	);
	const LN = $derived(
		{
			en: { tag: 'Launches', title: 'Launched this week', sub: 'Small apps launched on Undercut by their founders. Launching yours is free.', cta: 'Launch your app', by: (n: string) => `by ${n}`, all: 'All the launches' },
			fr: { tag: 'Lancements', title: 'Lancées cette semaine', sub: 'Les petites apps lancées sur Undercut par leurs fondateurs. Lancer la vôtre est gratuit.', cta: 'Lancer votre app', by: (n: string) => `par ${n}`, all: 'Tous les lancements' },
			es: { tag: 'Lanzamientos', title: 'Lanzadas esta semana', sub: 'Apps pequeñas lanzadas en Undercut por sus founders. Lanzar la tuya es gratis.', cta: 'Lanza tu app', by: (n: string) => `por ${n}`, all: 'Todos los lanzamientos' }
		}[data.lang as 'en' | 'fr' | 'es']
	);
	const FOUNDER = { en: 'Told by the founder', fr: 'Raconté par le fondateur', es: 'Contado por el founder' };
	const MODEL = { en: { paid: 'Paid app', iap: 'In-app purchases', free: 'Free' }, fr: { paid: 'App payante', iap: 'Achats intégrés', free: 'Gratuite' }, es: { paid: 'App de pago', iap: 'Compras dentro de la app', free: 'Gratis' } };
	const icons = $derived((data.board?.complained ?? []).filter((r) => r.icon).slice(0, 40).map((r) => ({ slug: r.slug, name: r.name, icon: r.icon })));
	const tone = (h: number) => (h >= 75 ? 'bg-good' : h >= 50 ? 'bg-warn' : 'bg-bad');
	const fmt = (n: number) => new Intl.NumberFormat(data.lang).format(n);
</script>

<svelte:head>
	<title>{L.meta.title}</title>
	<meta name="description" content={L.meta.desc} />
	<meta property="og:title" content={L.meta.title} />
	<meta property="og:description" content={L.meta.desc} />
	<meta property="og:url" content="https://getundercut.app" />
	<meta name="twitter:title" content={L.meta.title} />
	<meta name="twitter:description" content={L.meta.desc} />
	<link rel="alternate" hreflang="en" href="/?lang=en" />
	<link rel="alternate" hreflang="fr" href="/?lang=fr" />
	<link rel="alternate" hreflang="es" href="/?lang=es" />
	<link rel="canonical" href="https://getundercut.app/" />
	<!-- structured data: what Undercut is, its price and its FAQ (Google rich results and AI answers) -->
	{@html `<script type="application/ld+json">${JSON.stringify({
		'@context': 'https://schema.org',
		'@graph': [
			{ '@type': 'Organization', name: 'Undercut', url: 'https://getundercut.app', logo: 'https://getundercut.app/og.png', founder: { '@type': 'Person', name: 'Laura Ocampo' } },
			{ '@type': 'SoftwareApplication', name: 'Undercut', applicationCategory: 'BusinessApplication', operatingSystem: 'Web', url: 'https://getundercut.app', description: L.meta.desc, offers: { '@type': 'Offer', price: '49', priceCurrency: 'EUR' } },
			{ '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }
		]
	}).replace(/</g, '\\u003c')}</script>`}
</svelte:head>



<div class="min-h-dvh bg-white" lang={data.lang}>
	<SiteNav launches={data.launches.length > 0} signedIn={data.signedIn} lang={data.lang} cta={go('/app')} ctaLabel={wl ? w.cta : ''} />

	{#if data.admin && (data.admin.dbProblem || !data.admin.key || data.admin.seed.running || data.admin.seed.errors.length)}
		<div class="mx-auto max-w-[1200px] px-5 sm:px-8">
			<div class="rounded-xl border border-line bg-[#fafaf8] px-4 py-3 text-sm">
				<span class="font-medium">Only you see this · </span>
				{#if data.admin.dbProblem}<span class="text-bad">Database error: {data.admin.dbProblem}</span>
				{:else if !data.admin.key}<span class="text-bad">ANTHROPIC_API_KEY is empty.</span>
				{:else if data.admin.seed.running}<span class="text-ink-2">Filling the top 100: {data.admin.seed.done}/{data.admin.seed.total}, now {data.admin.seed.current}.</span>{/if}
				{#if data.admin.seed.errors.length}<span class="block text-xs text-bad">Last errors: {data.admin.seed.errors.join(' · ')}</span>{/if}
			</div>
		</div>
	{/if}

	<!-- ============ HERO ============ -->
	<header class="mx-auto grid max-w-[1200px] items-center gap-10 px-5 pt-14 pb-10 sm:px-8 lg:grid-cols-[1fr_1.05fr] lg:pt-24 lg:pb-20">
		<div class="flex flex-col items-start">
			<a href={wl ? '/waitlist' : '/signup'} class="inline-flex items-center gap-2 rounded-full border border-line px-3 py-1.5 text-xs text-ink-2">
				<span class="relative flex size-1.5">{#if data.doors?.open}<span class="absolute inline-flex size-full animate-ping rounded-full bg-good opacity-70"></span>{/if}<span class="relative inline-flex size-1.5 rounded-full {data.doors?.open ? 'bg-good' : 'bg-[#c4c4bf]'}"></span></span>{doorsText}
			</a>
			<h1 class="display mt-7 text-[40px] leading-[1.08] sm:text-[52px]" use:reveal={{ delay: 100 }}>{L.hero.h1a}<br /><span class="text-muted">{L.hero.h1b}</span></h1>
			<p class="mt-6 max-w-lg text-lg leading-relaxed text-ink-2" use:reveal={{ delay: 200 }}>{L.hero.sub}</p>
			<!-- Undercut opens in rounds: join the list, the doors open every few weeks -->
			{#if data.signedIn}
				<div class="mt-8 flex flex-wrap gap-2" use:reveal={{ delay: 300 }}><a href="/app" class="btn btn-primary px-6 py-3">{t.nav.openApp}</a></div>
			{:else if wl}
				<form method="GET" action="/waitlist" class="mt-8 flex w-full max-w-md flex-col gap-2 rounded-2xl border border-line p-1.5 sm:flex-row" use:reveal={{ delay: 300 }}>
					<input name="email" type="email" required placeholder={w.ph} autocomplete="email" class="min-w-0 flex-1 rounded-xl px-4 py-3 outline-none" />
					<button class="btn btn-primary px-6">{w.cta}</button>
				</form>
				<a href="#top" class="mt-3 text-sm text-muted underline" use:reveal={{ delay: 350 }}>{L.hero.see}</a>
			{:else}
				<div class="mt-8 flex flex-wrap gap-2" use:reveal={{ delay: 300 }}><a href="/signup" class="btn btn-primary px-6 py-3">{t.footer.cta}</a><a href="#top" class="btn btn-ghost px-6 py-3">{L.hero.see}</a></div>
			{/if}
			{#if data.board}
				<div class="mt-10 grid w-full max-w-md grid-cols-2" use:reveal={{ delay: 400 }}>
					<div><p class="big text-3xl">{data.board.total}</p><p class="mt-1 text-xs text-muted">{t.hero.products}</p></div>
					<div><p class="big text-3xl">{data.reviews}</p><p class="mt-1 text-xs text-muted">{t.hero.reviews}</p></div>
				</div>
			{/if}
		</div>
		<div use:reveal={{ delay: 200 }}><HeroMock lang={data.lang} /></div>
	</header>

	{#if icons.length}
		<section class="py-16 sm:py-24">
			<p class="mb-8 text-center text-sm text-muted" use:reveal>{t.marquee.replace('{n}', String(data.board?.total ?? icons.length))}</p>
			<Marquee items={icons} />
		</section>
	{/if}

	<main class="mx-auto max-w-[1200px] px-5 sm:px-8">
		<!-- ============ LAUNCHES: shown as soon as there is one this week (small apps first, like Product Hunt) ============ -->
		{#if data.launches.length}
			<section id="launches" class="scroll-mt-6 pt-24 sm:pt-36">
				<div class="mb-8 flex flex-wrap items-end justify-between gap-4" use:reveal>
					<div class="flex flex-col gap-3">
						<h2 class="display text-4xl sm:text-[52px]">{LN.title}</h2>
						<p class="max-w-xl text-ink-2">{LN.sub}</p>
					</div>
					<a href="/launch" class="btn btn-primary">{LN.cta}</a>
				</div>
				<div class="grid gap-3 md:grid-cols-3" use:reveal={{ delay: 100 }}>
					{#each data.launches as r, i}
						<a href="/p/{r.slug}" class="flex flex-col gap-3 rounded-[22px] border border-line bg-white p-5 hover:border-black/25">
							<span class="flex items-center gap-3"><span class="text-xl">{['🥇', '🥈', '🥉'][i]}</span>{#if r.icon}<img src={r.icon} alt="" class="size-11 rounded-xl border border-line" />{/if}<span class="min-w-0"><span class="block truncate font-semibold">{r.name}</span><span class="block text-xs text-muted">{LN.by(r.founder)}</span></span><span class="ml-auto rounded-xl border border-line px-2.5 py-1 text-sm font-semibold">▲ {r.votes}</span></span>
							<span class="line-clamp-2 text-sm text-ink-2">{r.headline}</span>
						</a>
					{/each}
				</div>
				<div class="mt-6 flex justify-center"><a href="/launches" class="btn btn-ghost">{LN.all}</a></div>
			</section>
		{/if}

		<!-- ============ THE MARKET ============ -->
		{#if data.board}
			<section id="top" class="scroll-mt-6 py-24 sm:py-36 lg:py-44">
				<div class="mb-14 grid gap-8 md:grid-cols-[1.3fr_1fr] md:items-end" use:reveal>
					<div class="flex flex-col gap-5">
						<h2 class="display text-4xl sm:text-[52px]">{L.tabs.complained} <span class="text-muted">· {L.tabs.complainedHint}</span></h2>
					</div>
					<p class="leading-relaxed text-ink-2 md:pb-2">{L.market.sub}</p>
				</div>
				<div class="overflow-hidden rounded-[22px] border border-line bg-white" use:reveal={{ delay: 100 }}>
					<div class="grid grid-cols-[1fr_110px] gap-4 border-b border-line px-5 py-3 text-xs text-muted md:grid-cols-[1.3fr_1.2fr_120px]">
						<span>{L.cols.product}</span><span class="hidden md:block">{L.cols.ask}</span><span class="text-right">{L.cols.happy}</span>
					</div>
					{#each rows.slice(0, 10) as r, i (r.slug)}
						<a href="/p/{r.slug}" class="row-in grid grid-cols-[1fr_110px] items-center gap-4 border-b border-line px-5 py-3.5 transition last:border-0 hover:bg-[#fafaf8] md:grid-cols-[1.3fr_1.2fr_120px]" style="--d:{i * 60}ms">
							<span class="flex min-w-0 items-center gap-3">
								<img src={r.icon} alt="" class="size-10 shrink-0 rounded-xl border border-line" loading="lazy" />
								<span class="min-w-0">
									<span class="flex items-center gap-2 truncate font-medium">{r.name}{#if r.founder}<span class="rounded-full bg-good-bg px-2 py-0.5 text-[11px] font-medium text-good">{FOUNDER[data.lang as 'en' | 'fr' | 'es']}</span>{/if}</span>
									<span class="block truncate text-xs text-muted">{r.genre}</span>
								</span>
							</span>
							<span class="hidden truncate text-sm text-ink-2 md:block">{r.model ? MODEL[data.lang as 'en' | 'fr' | 'es'][r.model] : '—'}{r.grossing ? ` · #${r.grossing} Top Grossing` : ''}</span>
							<span class="text-right text-sm font-medium tabular-nums">{r.installs ?? '—'}</span>
						</a>
					{/each}
				</div>
				<div class="mt-6 flex flex-col items-center gap-3" use:reveal><a href={go('/app/database')} class="btn btn-ghost">{L.seeAll(data.board.total)}</a><a href="/launch" class="text-sm text-muted underline hover:text-ink">{({ en: 'Have an app? Launch it on Undercut for free', fr: 'Vous avez une app ? Lancez-la gratuitement sur Undercut', es: '¿Tienes una app? Lánzala gratis en Undercut' } as const)[data.lang as 'en' | 'fr' | 'es']}</a></div>
			</section>
		{/if}

		<!-- ============ HOW ============ -->
		<section id="how" class="scroll-mt-6 py-24 sm:py-36 lg:py-44">
			<div class="mb-14 grid gap-8 md:grid-cols-[1.3fr_1fr] md:items-end" use:reveal>
				<div class="flex flex-col gap-5">
					<h2 class="display text-4xl sm:text-[52px]">{t.how.title} <span class="text-muted">{t.how.muted}</span></h2>
				</div>
				<div class="flex flex-col items-start gap-5 md:pb-2">
					<p class="leading-relaxed text-ink-2">{t.how.intro}</p>
					<a href={go('/app/analyses')} class="btn btn-primary">{wl ? w.cta : t.how.cta}</a>
				</div>
			</div>
			{#key data.lang}<HowStory lang={data.lang} />{/key}
		</section>

		<!-- ============ PRICING ============ -->
		<section id="pricing" class="scroll-mt-6 py-24 sm:py-36 lg:py-44">
			<div class="mb-12 flex flex-col gap-4" use:reveal>
				<h2 class="display text-4xl sm:text-[52px]">{L.pricing.title}</h2>
				<p class="max-w-2xl leading-relaxed text-ink-2">{L.pricing.text}</p>
			</div>
			<div class="grid gap-5 md:grid-cols-2">
				<!-- free: to launch an app -->
				<div class="flex flex-col gap-5 rounded-[24px] border border-line p-8" use:reveal={{ delay: 100 }}>
					<div><p class="text-lg font-semibold">{L.pricing.free.name}</p><p class="text-sm text-muted">{L.pricing.free.for}</p></div>
					<p><span class="big text-6xl">€0</span></p>
					<ul class="flex flex-col gap-3 text-[15px]">
						{#each L.pricing.free.perks as perk}<li class="flex gap-3"><span class="text-good">✓</span>{perk}</li>{/each}
					</ul>
					<a href="/launch" class="btn btn-ghost mt-auto self-start px-6 py-3">{L.pricing.free.cta}</a>
				</div>
				<!-- member: everything -->
				<div class="flex flex-col gap-5 rounded-[24px] bg-ink p-8 text-white" use:reveal={{ delay: 200 }}>
					<div><p class="text-lg font-semibold">{L.pricing.paidName}</p><p class="text-sm text-white/60">{L.pricing.paidFor}</p></div>
					<p><span class="big text-6xl">{amount}</span> <span class="text-white/60">/ {({ en: 'month', fr: 'mois', es: 'mes' } as const)[data.lang as 'en' | 'fr' | 'es']}</span></p>
					<ul class="flex flex-col gap-3 text-[15px]">
						{#each L.pricing.perks as perk}<li class="flex gap-3"><span class="text-[#ffd76a]">✓</span>{perk}</li>{/each}
					</ul>
					{#if data.lifetimeLeft > 0 && !data.full}
						{@const F = ({ en: { tag: 'Founding offer', price: '€99 once', life: 'lifetime access, no subscription', left: (n: number) => `${n} of 50 seats left`, cta: 'Get lifetime access', or: 'or' }, fr: { tag: 'Offre fondateur', price: '99 € une fois', life: 'accès à vie, sans abonnement', left: (n: number) => `${n} places sur 50`, cta: 'Accès à vie', or: 'ou' }, es: { tag: 'Oferta de fundador', price: '99 € una vez', life: 'acceso de por vida, sin suscripción', left: (n: number) => `quedan ${n} de 50 plazas`, cta: 'Acceso de por vida', or: 'o' } } as const)[data.lang as 'en' | 'fr' | 'es']}
						<div class="mt-auto flex flex-col gap-3 rounded-2xl bg-white/[0.06] p-5">
							<p class="text-xs font-semibold tracking-wide text-[#ffd76a] uppercase">{F.tag} · {F.left(data.lifetimeLeft)}</p>
							<p><span class="text-3xl font-semibold">{F.price}</span> <span class="text-white/60">· {F.life}</span></p>
							<a href="/lifetime" rel="nofollow" data-sveltekit-reload class="self-start rounded-full bg-[#ffd76a] px-6 py-3 text-sm font-medium text-black hover:bg-[#ffcd47]">{F.cta}</a>
						</div>
						<a href={unlock} class="self-start text-sm text-white/60 underline hover:text-white">{F.or} {wl ? w.cta : L.pricing.cta} · {amount}/{({ en: 'month', fr: 'mois', es: 'mes' } as const)[data.lang as 'en' | 'fr' | 'es']}</a>
					{:else}
						<a href={unlock} class="mt-auto self-start rounded-full bg-[#ffd76a] px-6 py-3 text-sm font-medium text-black hover:bg-[#ffcd47]">{wl ? w.cta : L.pricing.cta}</a>
					{/if}
				</div>
			</div>
		</section>

		<!-- ============ FAQ ============ -->
		<section id="faq" class="grid scroll-mt-6 gap-12 py-24 sm:py-36 lg:py-44 md:grid-cols-[1fr_1.6fr]">
			<h2 class="display text-4xl sm:text-[52px]" use:reveal>{L.faq.title}</h2>
			<div use:reveal={{ delay: 100 }}>{#key data.lang}<Faq items={faq} />{/key}</div>
		</section>
	</main>

	<!-- ============ FOOTER ============ -->
	<footer class="mt-16 sm:mt-28">
		<div class="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-8 px-5 py-16 sm:px-8 md:flex-row md:items-end">
			<h2 class="display max-w-xl text-4xl sm:text-[56px]" use:reveal>{t.footer.title} <span class="text-muted">{t.footer.muted}</span></h2>
			<a href={go('/app/analyses')} class="btn btn-primary px-6 py-3 text-base" use:reveal={{ delay: 120 }}>{wl ? w.cta : t.footer.cta}</a>
		</div>
		<div class="mx-auto grid max-w-[1200px] gap-10 px-5 py-10 text-sm sm:grid-cols-2 sm:px-8 md:grid-cols-4">
			<div class="flex flex-col gap-3"><p class="font-medium">Undercut</p><p class="text-muted">{t.footer.tagline}</p></div>
			<div class="flex flex-col gap-2.5"><p class="font-medium">{t.footer.product}</p><a href="#top" class="text-muted hover:text-ink">{t.nav.top}</a><a href="#how" class="text-muted hover:text-ink">{t.nav.how}</a><a href="/launches" class="text-muted hover:text-ink">{t.nav.launches}</a><a href="/blog" class="text-muted hover:text-ink">Blog</a><a href="#pricing" class="text-muted hover:text-ink">{t.nav.pricing}</a></div>
			<div class="flex flex-col gap-2.5"><p class="font-medium">{t.footer.account}</p><a href={wl ? '/waitlist' : '/signup'} class="text-muted hover:text-ink">{wl ? w.cta : t.footer.signup}</a><a href="/login" class="text-muted hover:text-ink">{t.footer.login}</a></div>
			<div class="flex flex-col gap-2.5"><p class="font-medium">{t.footer.contact}</p><a href="mailto:hello@getundercut.app" class="text-muted hover:text-ink">hello@getundercut.app</a><a href="/privacy" class="text-muted hover:text-ink">{t.footer.privacy}</a><a href="/terms" class="text-muted hover:text-ink">{t.footer.terms}</a></div>
		</div>
		<div class="overflow-hidden pt-6">
			<p class="display -mb-[0.22em] text-center text-[21vw] leading-none text-black/[0.05] select-none" aria-hidden="true">undercut</p>
		</div>
		<p class="mx-auto max-w-[1200px] px-5 pt-4 pb-6 text-xs text-muted sm:px-8">© {new Date().getFullYear()} Undercut</p>
	</footer>
</div>

<style>
	.row-in {
		animation: rowin 0.6s cubic-bezier(0.2, 0.8, 0.2, 1) both;
		animation-delay: var(--d);
		animation-timeline: view();
		animation-range: entry 0% entry 60%;
	}
	@keyframes rowin {
		from {
			opacity: 0;
			transform: translateY(14px);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.row-in {
			animation: none;
		}
	}
</style>
