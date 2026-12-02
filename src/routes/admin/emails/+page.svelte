<script lang="ts">
	// Email marketing (admin): audiences, a campaign written once (each person gets it in their language), the history,
	// and a test of every automatic email.
	import { enhance } from '$app/forms';
	let { data, form } = $props();
	const fmt = (d: string) => new Date(d).toLocaleDateString('es', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
	const site = 'https://getundercut.app';
	const TEMPLATES = $derived([
		{
			k: 'open',
			label: '🚪 Se abre una ronda',
			subject: 'Undercut abre sus puertas: quedan pocas plazas',
			body: `Hola {name},\n\nAbrimos una nueva ronda de Undercut${data.doors?.open ? ` y quedan ${data.doors.left} plazas` : ''}.\n\nPor 49 € al mes tienes un breakdown nuevo cada 3 días (por qué funciona una app, sus ingresos, su marketing exacto y lo que odian sus usuarios), la idea del día sacada de malas reseñas y tu plan de marketing cada lunes.\n\nLas plazas van por orden de la lista: si quieres entrar, no esperes.`,
			cta: 'Quiero mi plaza',
			url: `${site}/waitlist`
		},
		{
			k: 'next',
			label: '📅 Próxima ronda',
			subject: 'La próxima ronda de Undercut ya tiene fecha',
			body: `Hola {name},\n\nLa próxima ronda de Undercut abre${data.doors?.next ? ` el ${new Date(data.doors.next).toLocaleDateString('es', { day: 'numeric', month: 'long' })}` : ' pronto'}. Serán 60 plazas, por orden de la lista.\n\nMientras tanto, mira los breakdowns públicos y los lanzamientos de la semana.`,
			cta: 'Ver los lanzamientos',
			url: `${site}/launches`
		},
		{ k: 'news', label: '✍️ En blanco', subject: '', body: 'Hola {name},\n\n', cta: '', url: '' }
	]);
	let subject = $state('');
	let body = $state('');
	let cta = $state('');
	let url = $state('');
	let to = $state<string[]>(['member', 'free', 'waitlist']);
	$effect(() => {
		if (form?.subject !== undefined) ({ subject, body, cta, url } = form as { subject: string; body: string; cta: string; url: string });
	});
	const use = (t: (typeof TEMPLATES)[number]) => ({ subject, body, cta, url } = t);
	const total = $derived(to.reduce((s, k) => s + (data.counts[k as keyof typeof data.counts] ?? 0), 0));
	let busy = $state('');
	const go = (k: string) => () => {
		busy = k;
		return async ({ update }: { update: (o?: { reset?: boolean }) => Promise<void> }) => {
			await update({ reset: false });
			busy = '';
		};
	};
	const ERR: Record<string, string> = { short: 'Escribe un asunto y un mensaje.', url: 'El botón necesita un enlace que empiece por https://', to: 'Elige a quién enviarlo.', confirm: 'Marca la casilla de confirmación.' };
	const AUTO = [
		['breakdown', '📚 Breakdown (cada 3 días)', 'El último breakdown del dashboard. Se envía solo cuando sale uno nuevo, a miembros, cuentas gratis que dijeron sí y la lista de espera.'],
		['market', '📈 Mercado de la semana (lunes 10:00)', 'Cada lunes a las 10:00: por continente, las categorías que más se movieron, las apps que suben y un nicho con líder batible. A miembros, cuentas gratis que dijeron sí y la lista de espera.'],
		['idea', '💡 Idea del día', 'Cada día a las 12:00 a miembros y cuentas gratis que dijeron sí, con el top 3 de lanzamientos.'],
		['welcome', '👋 Bienvenida de miembro', 'Cuando un miembro crea su cuenta.'],
		['maker', '🚀 Bienvenida de founder', 'Cuando alguien crea una cuenta gratis para lanzar su app.']
	];
</script>

<svelte:head><title>Emails · Admin · Undercut</title></svelte:head>

<div class="mx-auto flex max-w-[1000px] flex-col gap-8 px-5 py-10 sm:px-8">
	<header class="flex flex-wrap items-end justify-between gap-3">
		<div>
			<a href="/admin/waitlist" class="text-sm text-muted">← Lista de espera</a> <a href="/admin/social" class="ml-3 text-sm text-muted underline">Redes sociales</a>
			<h1 class="mt-2 text-[36px] font-semibold tracking-tight">Email marketing</h1>
			<p class="text-ink-2">Escribe una vez, en tu idioma: cada persona lo recibe traducido al suyo. Cada email lleva su enlace para darse de baja.</p>
		</div>
		{#if !data.ready}<p class="rounded-2xl bg-bad-bg px-4 py-3 text-sm text-bad">Falta RESEND_API_KEY: no se puede enviar.</p>{/if}
	</header>

	<!-- audiences -->
	<section class="grid gap-3 sm:grid-cols-3">
		{#each [['member', '👥 Miembros', 'Clientes. Reciben breakdowns, ideas y campañas.'], ['free', '🚀 Cuentas gratis', 'Cuentas sin plan de pago. Las creadas para lanzar, solo si marcaron "Envíame los emails".'], ['waitlist', '⏳ Lista de espera', 'Aún sin cuenta y sin darse de baja.']] as [k, label, sub]}
			<div class="card p-5"><p class="text-sm text-muted">{label}</p><p class="big mt-1 text-4xl">{data.counts[k as keyof typeof data.counts]}</p><p class="mt-1 text-xs text-muted">{sub}</p></div>
		{/each}
	</section>

	<!-- a campaign -->
	<section class="card flex flex-col gap-5 p-6 sm:p-8">
		<div class="flex flex-wrap items-center justify-between gap-3">
			<h2 class="text-xl font-semibold">Nueva campaña</h2>
			<div class="flex flex-wrap gap-2">{#each TEMPLATES as t}<button type="button" class="rounded-full border border-line px-3 py-1.5 text-sm hover:border-ink" onclick={() => use(t)}>{t.label}</button>{/each}</div>
		</div>
		<form method="POST" action="?/campaign" use:enhance={go('campaign')} class="flex flex-col gap-4">
			<label class="flex flex-col gap-1.5 text-sm font-medium">Asunto<input name="subject" class="input font-normal" bind:value={subject} maxlength="200" /></label>
			<label class="flex flex-col gap-1.5 text-sm font-medium">Mensaje <span class="font-normal text-muted">({'{'}name{'}'} se cambia por el nombre de cada persona; una línea en blanco = nuevo párrafo)</span><textarea name="body" class="input min-h-56 font-normal" bind:value={body} maxlength="8000"></textarea></label>
			<div class="grid gap-3 sm:grid-cols-2">
				<label class="flex flex-col gap-1.5 text-sm font-medium">Texto del botón (opcional)<input name="cta" class="input font-normal" bind:value={cta} maxlength="60" /></label>
				<label class="flex flex-col gap-1.5 text-sm font-medium">Enlace del botón<input name="url" class="input font-normal" bind:value={url} placeholder="https://" /></label>
			</div>
			<fieldset class="flex flex-wrap gap-2">
				{#each [['member', 'Miembros'], ['free', 'Cuentas gratis'], ['waitlist', 'Lista de espera']] as [k, label]}
					<label class="flex items-center gap-2 rounded-full border px-3.5 py-2 text-sm {to.includes(k) ? 'border-ink bg-ink text-white' : 'border-line'}"><input type="checkbox" name="to" value={k} bind:group={to} class="sr-only" />{label} · {data.counts[k as keyof typeof data.counts]}</label>
				{/each}
			</fieldset>
			{#if form?.error}<p class="rounded-2xl bg-bad-bg px-4 py-3 text-sm text-bad">{ERR[form.error] ?? form.error}</p>{/if}
			{#if form?.tested !== undefined}<p class="rounded-2xl px-4 py-3 text-sm {form.tested ? 'bg-good-bg text-good' : 'bg-bad-bg text-bad'}">{form.tested ? `✓ Prueba enviada a ${data.me}` : 'No se pudo enviar la prueba.'}</p>{/if}
			{#if form?.sentTo !== undefined}<p class="rounded-2xl bg-good-bg px-4 py-3 text-sm text-good">✓ Enviando a {form.sentTo} personas (unas 2 por segundo). Mira el progreso abajo.</p>{/if}
			<div class="flex flex-wrap items-center gap-3 border-t border-line pt-4">
				<button name="test" value="1" class="btn btn-ghost" disabled={busy === 'campaign'}>Enviarme una prueba</button>
				<label class="flex items-center gap-2 text-sm"><input type="checkbox" name="confirm" value="yes" class="size-4 accent-black" />Confirmo: enviar a {total} personas</label>
				<button class="btn btn-primary" disabled={busy === 'campaign' || !total}>{busy === 'campaign' ? '…' : `Enviar a ${total}`}</button>
			</div>
		</form>
	</section>

	<!-- history -->
	{#if data.campaigns.length}
		<section class="flex flex-col gap-3">
			<h2 class="text-xl font-semibold">Campañas enviadas</h2>
			<div class="card divide-y divide-line">
				{#each data.campaigns as c}
					<div class="flex flex-wrap items-center gap-3 px-5 py-3.5 text-sm">
						<span class="w-40 shrink-0 text-muted">{fmt(c.at)}</span>
						<span class="min-w-0 flex-1 truncate font-medium">{c.subject}</span>
						<span class="text-muted">{c.to.join(', ')}</span>
						<span class="rounded-full px-2.5 py-0.5 text-xs {c.status === 'sent' ? 'bg-good-bg text-good' : 'bg-[#fff1c2] text-[#8a6100]'}">{c.status === 'sent' ? '✓' : '…'} {c.sent}/{c.total}{c.failed ? ` · ${c.failed} fallos` : ''}</span>
					</div>
				{/each}
			</div>
		</section>
	{/if}

	<!-- automatic emails -->
	<section class="flex flex-col gap-3">
		<h2 class="text-xl font-semibold">Emails automáticos</h2>
		<p class="-mt-2 text-sm text-muted">Salen solos. Pulsa para recibir uno de prueba en {data.me}.</p>
		<div class="grid gap-3 sm:grid-cols-2">
			{#each AUTO as [k, label, sub]}
				<form method="POST" action="?/auto" use:enhance={go(`auto-${k}`)} class="card flex flex-col items-start gap-2 p-5">
					<input type="hidden" name="which" value={k} />
					<p class="font-semibold">{label}</p>
					<p class="text-sm text-ink-2">{sub}</p>
					<button class="btn btn-ghost mt-auto" disabled={busy === `auto-${k}`}>{busy === `auto-${k}` ? '…' : form?.autoSent === k ? (form.autoOk ? '✓ Enviado' : 'No se pudo enviar') : 'Enviarme una prueba'}</button>
				</form>
			{/each}
		</div>
		<p class="text-xs text-muted">También automáticos: confirmación de la lista, acceso a una ronda (al abrir puertas), código de verificación y "nuevo comentario" para el founder.</p>
	</section>
</div>
