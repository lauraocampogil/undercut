<script lang="ts">
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import { appT, APP_LANGS, type AppLang } from '#lib/app-i18n.ts';
	let { data, form } = $props();
	const S = $derived(appT(data.lang).settings);
	const A = $derived(appT(data.lang).account);
	const NAMES: Record<AppLang, string> = { en: 'English', fr: 'Français', es: 'Español' };
	function setLang(l: AppLang) {
		document.cookie = `lang=${l}; path=/; max-age=${365 * 86400}; samesite=lax`;
		document.documentElement.lang = l;
		invalidateAll();
	}
	let confirm = $state('');
	let deleting = $state(false);
	// email: shown → editing (new email + password) → code sent (pending) → changed
	let editingEmail = $state(false);
	let busy = $state('');
	const pending = $derived(data.pendingEmail);
	const keep = (name: string) => () => {
		busy = name;
		return async ({ update }: { update: (o?: { reset?: boolean }) => Promise<void> }) => {
			await update({ reset: false });
			busy = '';
		};
	};
	$effect(() => {
		if (form?.emailChanged || form?.cancelled) editingEmail = false;
	});
	const initials = $derived((data.me.name || data.me.email || '?').split(/\s+/).map((x: string) => x[0]).slice(0, 2).join('').toUpperCase());
</script>

<svelte:head><title>{A.title} · Undercut</title></svelte:head>

{#snippet head(title: string, text?: string)}
	<div class="md:w-64 md:shrink-0">
		<h2 class="text-[15px] font-medium">{title}</h2>
		{#if text}<p class="mt-1 text-[13px] leading-relaxed text-muted">{text}</p>{/if}
	</div>
{/snippet}

<div class="flex max-w-4xl flex-col gap-4">
	<!-- profile -->
	<section class="card divide-y divide-line">
		<div class="flex items-center gap-4 p-6">
			<span class="grid size-14 place-items-center rounded-2xl bg-ink text-lg font-medium text-white">{initials}</span>
			<div class="min-w-0">
				<p class="truncate text-lg font-medium">{data.me.name || data.me.email}</p>
				<p class="truncate text-sm text-muted">{data.me.email}</p>
			</div>
		</div>

		<form method="POST" action="?/profile" use:enhance={keep('profile')} class="flex flex-col gap-4 p-6 md:flex-row md:items-start">
			{@render head(A.name)}
			<div class="flex flex-1 flex-col gap-2 sm:flex-row">
				<input class="input" name="name" value={data.me.name} aria-label={A.name} />
				<button class="btn btn-ghost shrink-0" disabled={busy === 'profile'}>{A.save}</button>
			</div>
		</form>
		{#if form?.saved}<p class="px-6 pb-4 text-sm text-good">{A.saved}</p>{/if}

		<div class="flex flex-col gap-4 p-6 md:flex-row md:items-start">
			{@render head(A.email)}
			<div class="flex flex-1 flex-col gap-3">
				{#if form?.emailChanged}
					<p class="rounded-2xl bg-good-bg px-4 py-3 text-sm text-good">{A.emailChanged(form.emailChanged)}</p>
				{/if}
				{#if pending}
					<!-- step 2: the code sent to the new address -->
					<p class="text-sm text-ink-2">{A.emailSent(pending)}</p>
					<form method="POST" action="?/emailConfirm" use:enhance={keep('confirm')} class="flex flex-col gap-2 sm:flex-row">
						<input class="input text-center text-lg tracking-[0.4em] sm:w-44" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="000000" aria-label={A.emailCode} required />
						<button class="btn btn-primary" disabled={busy === 'confirm'}>{A.emailConfirm}</button>
					</form>
					<div class="flex gap-4 text-[13px]">
						<form method="POST" action="?/emailResend" use:enhance={keep('resend')}><button class="text-muted underline hover:text-ink" disabled={busy === 'resend'}>{A.emailResend}</button></form>
						<form method="POST" action="?/emailCancel" use:enhance={keep('cancel')}><button class="text-muted underline hover:text-ink">{A.cancel}</button></form>
					</div>
				{:else if editingEmail || form?.emailError}
					<!-- step 1: new address (+ password) -->
					<form method="POST" action="?/emailStart" use:enhance={keep('start')} class="flex flex-col gap-2.5">
						<input class="input" type="email" name="email" value={form?.newEmail ?? ''} placeholder={A.emailNew} aria-label={A.emailNew} autocomplete="email" required />
						{#if data.hasPassword}<input class="input" type="password" name="current" placeholder={A.emailPw} aria-label={A.emailPw} autocomplete="current-password" required />{/if}
						<div class="flex gap-2">
							<button class="btn btn-primary" disabled={busy === 'start'}>{A.emailSend}</button>
							<button type="button" class="btn btn-ghost" onclick={() => (editingEmail = false)}>{A.cancel}</button>
						</div>
					</form>
				{:else}
					<div class="flex items-center gap-3">
						<p class="flex-1 truncate rounded-xl bg-tile px-4 py-3 text-[15px]">{data.me.email}</p>
						<button class="btn btn-ghost shrink-0" onclick={() => (editingEmail = true)}>{A.emailChange}</button>
					</div>
				{/if}
				{#if form?.emailError}<p class="rounded-2xl bg-bad-bg px-4 py-3 text-sm text-bad">{A.emailErr[form.emailError] ?? form.emailError}</p>{/if}
			</div>
		</div>
	</section>

	<!-- language -->
	<section class="card flex flex-col gap-4 p-6 md:flex-row md:items-start">
		{@render head(S.language, S.languageText)}
		<div class="flex flex-1 flex-wrap gap-2" role="group" aria-label={S.language}>
			{#each APP_LANGS as [l] (l)}
				<button class="rounded-xl border px-4 py-2.5 text-sm {data.lang === l ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink-2 hover:text-ink'}" aria-pressed={data.lang === l} onclick={() => setLang(l)}>{NAMES[l]}</button>
			{/each}
		</div>
	</section>

	<!-- security -->
	<section class="card divide-y divide-line">
		<div class="flex flex-col gap-4 p-6 md:flex-row md:items-start">
			{@render head(A.security, A.securityText)}
			<div class="flex flex-1 items-center gap-2"><span class="size-2 rounded-full bg-good"></span><span class="text-sm">{A.on}</span></div>
		</div>
		<form method="POST" action="?/password" use:enhance class="flex flex-col gap-4 p-6 md:flex-row md:items-start">
			{@render head(data.hasPassword ? A.password : A.addPassword, data.hasPassword ? undefined : A.google)}
			<div class="flex flex-1 flex-col gap-2.5">
				{#if data.hasPassword}<input class="input" type="password" name="current" autocomplete="current-password" placeholder={A.current} aria-label={A.current} required />{/if}
				<input class="input" type="password" name="password" minlength="8" autocomplete="new-password" placeholder="{A.newPw} · {A.min}" aria-label={A.newPw} required />
				{#if form?.pwError}<p class="rounded-2xl bg-bad-bg px-4 py-3 text-sm text-bad">{form.pwError}</p>{/if}
				{#if form?.pwSaved}<p class="rounded-2xl bg-good-bg px-4 py-3 text-sm text-good">{A.pwSaved}</p>{/if}
				<button class="btn btn-ghost self-start">{data.hasPassword ? A.change : A.savePw}</button>
			</div>
		</form>
	</section>

	<!-- session -->
	<form method="POST" action="/logout" class="card flex flex-col gap-4 p-6 md:flex-row md:items-center">
		{@render head(A.session, A.logoutText)}
		<div class="flex-1"><button class="btn btn-ghost">{A.logout}</button></div>
	</form>

	{#if data.role === 'owner'}
		<!-- danger zone -->
		<form method="POST" action="?/delete" onsubmit={() => (deleting = true)} class="card flex flex-col gap-4 border-bad/25 p-6 md:flex-row md:items-start">
			{@render head(A.danger, A.delText)}
			<div class="flex flex-1 flex-col gap-2.5">
				<input class="input" name="confirm" bind:value={confirm} autocomplete="off" placeholder={A.type} aria-label={A.type} />
				{#if form?.delError}<p class="rounded-2xl bg-bad-bg px-4 py-3 text-sm text-bad">{form.delError}</p>{/if}
				<button class="btn self-start border border-bad/40 text-bad" disabled={confirm !== 'DELETE' || deleting}>{deleting ? A.deleting : A.del}</button>
			</div>
		</form>
	{/if}
</div>
