<script lang="ts">
	// Redes sociales (admin), por días: lo que sale hoy a las 9:00, 12:00 y 18:00 (Instagram solo, TikTok a borradores),
	// la única tarea a mano (el post de X) y lo que viene los próximos días.
	import { enhance } from '$app/forms';
	import Icon from '#lib/components/Icon.svelte';
	let { data, form } = $props();
	const DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
	const dayName = (day: string, weekday: number) => `${DAYS[weekday]} ${Number(day.slice(8))} de ${new Date(`${day}T12:00:00`).toLocaleString('es', { month: 'long' })}`;
	const chans = $derived(Array.isArray(data.channels) ? data.channels : []);
	const NAMES: Record<string, string> = { x: 'X', instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube' };
	// the X post of the day = the idea of the day (12:00)
	const xSlot = $derived(data.slots.find((s) => s.kind === 'tip' && s.post) ?? data.slots.find((s) => s.post));
	let open = $state<string>('');
	let busy = $state('');
	let copied = $state('');
	const copy = async (t: string, k: string) => {
		await navigator.clipboard.writeText(t).catch(() => null);
		copied = k;
		setTimeout(() => (copied = ''), 1500);
	};
	// the X images, one after the other (the browser may ask once to allow several downloads)
	const grabImages = async (kind: string, slides: number[]) => {
		copied = 'img';
		for (const i of slides) {
			const a = Object.assign(document.createElement('a'), { href: `/admin/social/image?kind=${kind}&i=${i}`, download: '' });
			document.body.appendChild(a);
			a.click();
			a.remove();
			await new Promise((r) => setTimeout(r, 700));
		}
		copied = '';
	};
	const STATUS: Record<string, [string, string]> = {
		sent: ['Publicado', 'bg-good-bg text-good'],
		error: ['Ha fallado', 'bg-bad-bg text-bad'],
		late: ['Sale en unos minutos', 'bg-warn-bg text-warn'],
		none: ['Hoy no sale', 'bg-tile text-muted'],
		waiting: ['Programado', 'bg-tile text-ink-2']
	};
</script>

<svelte:head><title>Redes · Admin · Undercut</title></svelte:head>

<div class="mx-auto flex max-w-[860px] flex-col gap-8 px-5 py-10 sm:px-8">
	<header class="flex flex-col gap-2">
		<a href="/admin/emails" class="text-sm text-muted">← Email marketing</a>
		<h1 class="text-[36px] font-semibold tracking-tight">Redes sociales</h1>
		<p class="text-lg text-ink-2">Hoy, {dayName(data.day, data.weekday)}</p>
		{#if !data.ready}
			<p class="text-sm text-bad">Falta conectar Postiz: añade <code>POSTIZ_API_URL</code> y <code>POSTIZ_API_KEY</code> en Coolify.</p>
		{:else if typeof data.channels === 'string'}
			<p class="text-sm text-bad">Postiz no responde: {data.channels}</p>
		{:else if chans.length}
			<p class="flex flex-wrap items-center gap-2 text-sm text-muted">Sale solo en: {#each chans as c}<span class="rounded-full bg-good-bg px-2.5 py-0.5 font-medium text-good">{NAMES[c.kind]}</span>{/each}</p>
		{/if}
	</header>

	{#if form?.error}<p class="rounded-2xl bg-bad-bg px-4 py-3 text-sm text-bad">{form.error}</p>{/if}
	{#if form?.ok && form.ok !== 'today'}<p class="rounded-2xl bg-good-bg px-4 py-3 text-sm text-good">Publicado en {form.sent.map((s: string) => NAMES[s]).join(', ')}.</p>{/if}

	<!-- ============ the button of the day ============ -->
	<section class="card flex flex-col gap-3 p-6">
		<h2 class="text-xl font-semibold">Botón del día</h2>
		{#if form?.ok === 'today'}<p class="rounded-xl bg-good-bg px-3 py-2 text-sm text-good">{form.sentEmails} emails enviados.</p>{/if}
		<p class="text-sm text-ink-2"><b>{data.outreach.emails}</b> emails a founders listos para enviar (desde Undercut; las respuestas te llegan a hello@getundercut.app){data.outreach.sent ? ` (${data.outreach.sent} ya enviados)` : ''}. {#if data.outreach.byHand}{data.outreach.byHand} founders de hoy solo tienen X: están en Notion → Outreach, para escribirles a mano.{/if}</p>
		<form method="POST" action="?/today" use:enhance={() => { busy = 'today'; return async ({ update }) => { await update({ reset: false }); busy = ''; }; }}>
			<button class="btn btn-primary" disabled={busy !== '' || !data.outreach.emails}>{busy === 'today' ? 'Enviando…' : `Enviar los ${data.outreach.emails} emails de hoy`}</button>
		</form>
	</section>

	<!-- ============ what Laura does today: only 2 things ============ -->
	<section class="card flex flex-col gap-5 p-6">
		<h2 class="text-xl font-semibold">Lo que tienes que hacer hoy</h2>
		<div class="flex flex-col gap-3">
			<p class="flex items-start gap-3"><span class="grid size-7 shrink-0 place-items-center rounded-full bg-ink text-sm font-semibold text-white">1</span><span><b>X: publica 1 post</b> (30 segundos).</span></p>
			{#if xSlot?.post}
				<div class="flex flex-col gap-3 sm:pl-10">
					<pre class="whitespace-pre-wrap rounded-xl bg-paper p-3 font-sans text-sm text-ink-2">{xSlot.post.x.text}</pre>
					<div class="flex flex-wrap gap-2">
						<button type="button" class="btn btn-ghost py-1.5" onclick={() => grabImages(xSlot.kind, xSlot.post!.x.slides)}><Icon name="image" size={15} /> {copied === 'img' ? 'Descargando…' : `a. Descargar las ${xSlot.post.x.slides.length} imágenes`}</button>
						<a class="btn btn-primary py-1.5" href={`https://x.com/intent/post?text=${encodeURIComponent(xSlot.post.x.text)}`} target="_blank" rel="noreferrer">b. Abrir X con el texto</a>
					</div>
					<p class="text-sm text-muted">c. Arrastra las imágenes de Descargas al post y pulsa <b>Post</b>.</p>
				</div>
			{:else}
				<p class="text-sm text-muted sm:pl-10">El post de X sale a las 12:00, con los tips del día. Vuelve después de esa hora.</p>
			{/if}
			<p class="flex items-start gap-3"><span class="grid size-7 shrink-0 place-items-center rounded-full bg-ink text-sm font-semibold text-white">2</span><span><b>TikTok: publica los borradores.</b> A las 9:00, 12:00 y 18:00 te llega un aviso de TikTok. Abre la app → el aviso (o Perfil → Borradores) → <b>Publicar</b>.</span></p>
			<p class="flex items-start gap-3 text-muted"><span class="grid size-7 shrink-0 place-items-center rounded-full bg-good-bg text-good"><Icon name="check" size={15} /></span><span>Instagram: nada, sale solo.</span></p>
		</div>
	</section>

	<!-- ============ the promo video: one click ============ -->
	<section class="card flex flex-col gap-4 p-6">
		<div class="flex flex-wrap items-center justify-between gap-3">
			<h2 class="text-xl font-semibold">Vídeo promo</h2>
			{#if data.promoSent}<span class="rounded-full bg-good-bg px-3 py-1 text-xs font-medium text-good">Enviado el {new Date(data.promoSent).toLocaleString('es', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}</span>{/if}
		</div>
		<video src="/promo/undercut-promo-9x16.mp4" controls playsinline class="w-48 rounded-xl border border-line"></video>
		<p class="text-sm text-ink-2">Un clic: sale en <b>Instagram</b> (reel) y <b>YouTube</b> (Short), y llega a tus <b>borradores de TikTok</b>. X, a mano: <a class="underline" href="/promo/undercut-promo-16x9.mp4" download>descarga la versión horizontal</a> y súbela.</p>
		<form method="POST" action="?/promo" use:enhance={() => { busy = 'promo'; return async ({ update }) => { await update({ reset: false }); busy = ''; }; }}>
			<button class="btn btn-primary" disabled={!data.ready || busy !== ''}>{busy === 'promo' ? 'Subiendo el vídeo…' : data.promoSent ? 'Publicarlo otra vez' : 'Publicar el vídeo ahora'}</button>
		</form>
	</section>

	<!-- ============ today, hour by hour ============ -->
	<section class="flex flex-col gap-3">
		<h2 class="text-xl font-semibold">Hoy sale</h2>
		{#each data.slots as s (s.hour)}
			{@const st = STATUS[s.status]}
			<div class="card flex flex-col gap-4 p-5">
				<div class="flex flex-wrap items-center gap-3">
					<span class="w-14 text-lg font-semibold tabular-nums">{s.hour}:00</span>
					<span class="flex-1 font-medium">{s.name}{#if s.post}<span class="block text-sm font-normal text-muted">{s.post.title}</span>{/if}</span>
					<span class="rounded-full px-3 py-1 text-xs font-medium {st[1]}">{st[0]}</span>
					{#if s.post}<button type="button" class="text-sm font-medium underline" onclick={() => (open = open === s.kind ? '' : s.kind)}>{open === s.kind ? 'Cerrar' : 'Ver el post'}</button>{/if}
				</div>
				{#if s.error}<p class="rounded-xl bg-bad-bg px-3 py-2 text-sm text-bad">{s.error}. Pulsa «Ver el post» → «Publicar ahora».</p>{/if}
				{#if !s.post}<p class="text-sm text-muted">Todavía no hay contenido para este post (se prepara con los datos del día).</p>{/if}
				{#if s.post && open === s.kind}
					<div class="flex gap-3 overflow-x-auto pb-2">
						{#each s.post.slides as html, i}
							<div class="flex shrink-0 flex-col gap-1.5">
								<div class="relative overflow-hidden rounded-xl border border-line" style="width:216px;height:270px">
									<iframe title="slide" srcdoc={html} style="width:1080px;height:1350px;transform:scale(.2);transform-origin:0 0;border:0;pointer-events:none"></iframe>
								</div>
								<a class="text-xs font-medium underline" href="/admin/social/image?kind={s.kind}&i={i}" download>Descargar {i + 1}</a>
							</div>
						{/each}
					</div>
					<div class="rounded-xl bg-paper p-4"><pre class="whitespace-pre-wrap font-sans text-sm text-ink-2">{s.post.caption}</pre><button type="button" class="mt-2 text-xs font-medium underline" onclick={() => copy(s.post!.caption, s.kind)}>{copied === s.kind ? 'Copiado' : 'Copiar el texto'}</button></div>
					{#if s.status !== 'sent'}
						<form method="POST" action="?/publish" use:enhance={() => { busy = s.kind; return async ({ update }) => { await update({ reset: false }); busy = ''; }; }} class="flex items-center gap-3">
							<input type="hidden" name="kind" value={s.kind} />
							<button class="btn btn-primary" disabled={!data.ready || !chans.length || busy !== ''}>{busy === s.kind ? 'Publicando…' : 'Publicar ahora'}</button>
							<span class="text-xs text-muted">Solo si no ha salido solo: se publica de verdad.</span>
						</form>
					{/if}
				{/if}
			</div>
		{/each}
	</section>

	<!-- ============ the next days ============ -->
	<section class="flex flex-col gap-3">
		<h2 class="text-xl font-semibold">Próximos días</h2>
		<p class="text-sm text-muted">Cada día lo mismo: X a mano y los borradores de TikTok. El contenido se prepara esa mañana con los datos del día.</p>
		<div class="card divide-y divide-line">
			{#each data.next as d (d.day)}
				<div class="flex flex-col gap-1 p-4 sm:flex-row sm:gap-6">
					<span class="w-44 shrink-0 font-medium first-letter:uppercase">{dayName(d.day, d.weekday)}</span>
					<span class="flex flex-col gap-0.5 text-sm text-ink-2">{#each d.posts as p}<span>{p}</span>{/each}</span>
				</div>
			{/each}
		</div>
	</section>
</div>
