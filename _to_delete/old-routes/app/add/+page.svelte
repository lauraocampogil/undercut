<script lang="ts">
	import { enhance } from '$app/forms';
	import { PUB } from '#lib/public-i18n.ts';
	let { data, form } = $props();
	const D = $derived(PUB[(data.lang as 'en' | 'fr' | 'es') ?? 'en']);
	const T = $derived(D.add);
	const err = (k?: string | null) => {
		if (!k) return '';
		const v = T.err[k];
		return typeof v === 'function' ? v(data.pending?.domain ?? '') : (v ?? k);
	};
	let busy = $state('');
	const go = (name: string) => () => {
		busy = name;
		return async ({ update }: { update: (o?: { reset?: boolean }) => Promise<void> }) => {
			await update({ reset: false });
			busy = '';
		};
	};
	const p = $derived(data.pending);
	const sentTo = $derived(form?.sent ?? p?.email ?? '');
	let copied = $state('');
	const copy = (id: string, text: string) => navigator.clipboard?.writeText(text).then(() => ((copied = id), setTimeout(() => (copied = ''), 1500)));
	const badge = (slug: string, name: string, happy: number | null) => `<a href="${data.site}/p/${slug}"><img src="${data.site}/p/${slug}/badge.svg" alt="${happy != null ? `${happy}% happy users` : name} · Verified by Undercut" height="34"></a>`;
</script>

<svelte:head><title>{T.title} · Undercut</title></svelte:head>

<section class="flex max-w-3xl flex-col gap-6">
	<div>
		<h1 class="text-[34px] font-medium tracking-tight">{T.title}</h1>
		<p class="mt-1 text-ink-2">{T.sub}</p>
	</div>

	{#if form?.done}
		<p class="rounded-2xl bg-good-bg px-5 py-4 text-[15px] text-good">✓ {T.done}</p>
	{/if}

	{#if !p}
		<!-- step 1 -->
		<form method="POST" action="?/find" use:enhance={go('find')} class="card flex flex-col gap-3 p-6">
			<label for="add-url" class="text-sm font-medium">1 · {T.step1}</label>
			<div class="flex flex-col gap-2 sm:flex-row">
				<input id="add-url" name="url" class="input" value={form?.input ?? data.prefill} placeholder="https://apps.apple.com/app/… · yourapp.com" required />
				<button class="btn btn-primary shrink-0" disabled={busy === 'find'}>{busy === 'find' ? '…' : T.find}</button>
			</div>
			{#if form?.error}<p class="rounded-2xl bg-bad-bg px-4 py-3 text-sm text-bad">{err(form.error)}</p>{/if}
		</form>
	{:else}
		<!-- the product found, with the domain from its store page -->
		<div class="card flex flex-wrap items-center gap-4 p-6">
			{#if p.icon}<img src={p.icon} alt="" class="size-14 rounded-2xl border border-line" />{/if}
			<div class="min-w-0 flex-1">
				<p class="text-xs text-muted">{T.found}</p>
				<p class="truncate text-lg font-medium">{p.name}</p>
				{#if p.domain}<p class="mt-0.5 text-sm text-ink-2">{T.domain}: <b class="font-medium text-ink">{p.domain}</b></p>{/if}
			</div>
			<form method="POST" action="?/reset" use:enhance={go('reset')}><button class="text-xs text-muted underline">✕</button></form>
		</div>

		{#if !p.domain}
			<p class="rounded-2xl bg-warn-bg px-5 py-4 text-sm text-warn">{T.noDomain}</p>
		{:else}
			<!-- step 2 -->
			<div class="card flex flex-col gap-5 p-6">
				<p class="text-sm font-medium">2 · {T.step2}</p>
				<div class="flex flex-col gap-3">
					<p class="text-sm text-ink-2">{T.byEmail}</p>
					{#if sentTo}
						<p class="text-sm">{T.codeSent(sentTo)}</p>
						<form method="POST" action="?/code" use:enhance={go('code')} class="flex flex-col gap-2 sm:flex-row">
							<input name="code" class="input text-center text-lg tracking-[0.4em] sm:w-44" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="000000" aria-label={T.code} required />
							<button class="btn btn-primary" disabled={busy === 'code'}>{T.confirm}</button>
						</form>
					{:else}
						<form method="POST" action="?/send" use:enhance={go('send')} class="flex flex-col gap-2 sm:flex-row">
							<input name="email" type="email" class="input" value={form?.email ?? ''} placeholder={T.emailPh(p.domain)} required />
							<button class="btn btn-primary shrink-0" disabled={busy === 'send'}>{T.send}</button>
						</form>
					{/if}
				</div>
				<div class="flex flex-col gap-3 border-t border-line pt-5">
					<p class="text-sm text-ink-2">{T.byTag}</p>
					<p class="text-xs text-muted">{T.tagText}</p>
					<div class="flex items-center gap-2 rounded-xl bg-tile p-3">
						<code class="min-w-0 flex-1 truncate text-xs">{p.tag}</code>
						<button type="button" class="text-xs font-medium underline" onclick={() => copy('tag', p.tag)}>{copied === 'tag' ? T.copied : T.copy}</button>
					</div>
					<form method="POST" action="?/tag" use:enhance={go('tag')}><button class="btn btn-ghost" disabled={busy === 'tag'}>{busy === 'tag' ? '…' : T.check}</button></form>
				</div>
				{#if form?.error}<p class="rounded-2xl bg-bad-bg px-4 py-3 text-sm text-bad">{err(form.error)}</p>{/if}
			</div>
		{/if}
	{/if}

	{#if data.mine.length}
		<section class="flex flex-col gap-3">
			<h2 class="text-xl font-medium tracking-tight">{T.mine}</h2>
			{#each data.mine as m (m.slug)}
				{@const code = badge(m.slug, m.name, m.happy)}
				<div class="card flex flex-col gap-4 p-5">
					<div class="flex items-center gap-3">
						{#if m.icon}<img src={m.icon} alt="" class="size-10 rounded-xl border border-line" />{/if}
						<p class="flex-1 font-medium">{m.name} <span class="ml-1 rounded-full bg-good-bg px-2 py-0.5 text-xs text-good">✓ {D.verified}</span></p>
						<a href="/p/{m.slug}" class="text-sm underline">{T.open}</a>
					</div>
					<div class="flex flex-wrap items-center gap-4">
						<img src="/p/{m.slug}/badge.svg" alt="" height="34" />
						<p class="text-xs text-muted">{T.badgeText}</p>
					</div>
					<div class="flex items-center gap-2 rounded-xl bg-tile p-3">
						<code class="min-w-0 flex-1 truncate text-xs">{code}</code>
						<button type="button" class="text-xs font-medium underline" onclick={() => copy(m.slug, code)}>{copied === m.slug ? T.copied : T.copy}</button>
					</div>
				</div>
			{/each}
		</section>
	{/if}
</section>
