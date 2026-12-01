<script lang="ts">
	import { appT } from '#lib/app-i18n.ts';
	let { data, form } = $props();
	const t = $derived(appT(data.lang));
	const B = $derived(t.billing);
	const day = (d: string) => new Date(d).toLocaleDateString(t.locale, { day: 'numeric', month: 'long', year: 'numeric' });
	const money = (n: number) => new Intl.NumberFormat(t.locale, { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n);
	const sub = $derived(data.sub);
	const price = $derived((data.founder ? data.price.founder : data.price.full).replace('/mo', ''));
	// one clear status for the top card
	const A = $derived({ en: { label: 'Full access', plan: 'Full access', text: 'You are the admin: every part of Undercut is open, nothing to pay.' }, fr: { label: 'Accès complet', plan: 'Accès complet', text: 'Vous êtes l’admin : tout Undercut est ouvert, rien à payer.' }, es: { label: 'Acceso completo', plan: 'Acceso completo', text: 'Eres la admin: todo Undercut está abierto, sin pagar nada.' } }[(['en', 'fr', 'es'].includes(data.lang) ? data.lang : 'en') as 'en' | 'fr' | 'es']);
	const status = $derived(
		data.admin
			? { label: A.label, tone: 'good' }
			: data.lifetime
			? { label: B.stLifetime, tone: 'good' }
			: sub?.status === 'past_due'
				? { label: B.stPastDue, tone: 'bad' }
				: data.full && sub?.status === 'trialing'
					? { label: B.stTrial, tone: 'good' }
					: data.full
						? { label: B.stActive, tone: 'good' }
						: data.freeUntil
							? { label: B.stFreeMonth(day(data.freeUntil)), tone: 'good' }
							: { label: B.stFree, tone: 'muted' }
	);
	const paidLike = $derived(data.full || data.lifetime || Boolean(data.freeUntil));
</script>

<svelte:head><title>{B.title} · Undercut</title></svelte:head>

<section class="flex max-w-4xl flex-col gap-4">
	{#if data.status === 'success'}<p class="rounded-2xl bg-good-bg px-4 py-3 text-sm text-good">{B.success}</p>{/if}
	{#if data.status === 'failed'}<p class="rounded-2xl bg-bad-bg px-4 py-3 text-sm text-bad">{B.failed}</p>{/if}
	{#if data.status === 'cancelled'}<p class="rounded-2xl bg-tile px-4 py-3 text-sm">{B.cancelled}</p>{/if}
	{#if form?.error}<p class="rounded-2xl bg-bad-bg px-4 py-3 text-sm text-bad">{form.error}</p>{/if}

	<div class="grid gap-4 md:grid-cols-[1.4fr_1fr]">
		<!-- the plan -->
		<div class="flex flex-col gap-5 rounded-[22px] bg-ink p-6 text-white sm:p-7">
			<div class="flex items-center justify-between gap-3">
				<p class="text-sm text-white/60">{B.current}</p>
				<span class="rounded-full px-3 py-1 text-xs font-medium {status.tone === 'good' ? 'bg-[#7cf29a]/15 text-[#7cf29a]' : status.tone === 'bad' ? 'bg-[#ff6b5e]/15 text-[#ff9b92]' : 'bg-white/10 text-white/70'}">{status.label}</span>
			</div>
			<div>
				<p class="text-2xl font-medium tracking-tight">{data.admin ? A.plan : paidLike ? B.plan : B.free}</p>
				{#if data.admin}
					<p class="mt-1 text-sm text-white/70">{A.text}</p>
				{:else if data.lifetime}
					<p class="mt-1 text-sm text-white/70">{B.lifetime}</p>
				{:else if data.full || data.freeUntil || data.founder}
					<p class="mt-2 flex items-baseline gap-2">{#if data.founder}<span class="text-white/40 line-through">{data.price.full.replace('/mo', '')}</span>{/if}<span class="big text-4xl">{price}</span><span class="text-sm text-white/60">{B.month}</span></p>
				{/if}
			</div>
			{#if sub && !data.lifetime}
				<div class="flex flex-col gap-1 text-sm text-white/75">
					{#if sub.cancelsAt}<p>{B.cancels(day(sub.cancelsAt))}</p>{:else if sub.renews}<p>{B.renews(day(sub.renews), sub.amount != null ? money(sub.amount) : price)}</p>{/if}
					{#if sub.card}<p class="text-white/55">{B.card(sub.card.brand.toUpperCase(), sub.card.last4)}</p>{/if}
				</div>
			{:else if data.freeUntil && !data.full}
				<p class="text-sm text-white/75">{B.freeUntil(day(data.freeUntil))}</p>
			{/if}
			<div class="mt-auto flex flex-wrap gap-2">
				{#if data.admin}
					<!-- nothing to pay -->
				{:else if data.full && data.hasCustomer}
					<form method="POST" action="?/portal"><button class="rounded-full bg-white px-5 py-2.5 text-sm font-medium text-black">{B.invoices}</button></form>
				{:else if data.lifetime}
					<!-- nothing to pay -->
				{:else if data.stripe}
					<form method="POST" action="?/subscribe"><button class="rounded-full bg-white px-5 py-2.5 text-sm font-medium text-black">{B.unlock} · {price}{B.month}</button></form>
				{:else}
					<a href="/waitlist" class="rounded-full bg-white px-5 py-2.5 text-sm font-medium text-black">{B.join}</a>
				{/if}
			</div>
		</div>

		<!-- what membership gives -->
		<div class="card flex flex-col gap-4 p-6 sm:p-7">
			<p class="text-sm text-muted">{B.incT}</p>
			<ul class="flex flex-col gap-3 text-[15px]">{#each B.inc as x}<li class="flex gap-3"><span class="text-good">✓</span>{x}</li>{/each}</ul>
		</div>
	</div>

	<p class="text-xs text-muted">{B.f3} · {B.vat}</p>
</section>
