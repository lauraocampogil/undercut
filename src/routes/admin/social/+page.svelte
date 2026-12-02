<script lang="ts">
	// Redes sociales (admin): lo que Undercut publica solo en Instagram, TikTok y X a través de Postiz,
	// la vista previa de cada post (diapositivas, texto y hilo de X) y un botón para publicarlo ya.
	import { enhance } from '$app/forms';
	let { data, form } = $props();
	const KINDS = [
		['rising', 'App que sube', '09:00 (días impares; lunes: mercado)'],
		['niche', 'Nicho batible', '09:00 (días pares; lunes: mercado)'],
		['market', 'Mercado de la semana', 'Lunes 09:00'],
		['idea', 'Idea del día', '12:00 · y el post de X del día'],
		['breakdown', 'Breakdown', '18:00 (el nuevo, o uno anterior)']
	] as const;
	let open = $state<string>('idea');
	let busy = $state('');
	const post = $derived(data.posts[open]);
	const chans = $derived(Array.isArray(data.channels) ? data.channels : []);
	const NAMES: Record<string, string> = { x: 'X', instagram: 'Instagram', tiktok: 'TikTok' };
	let copied = $state('');
	const copy = async (t: string, k: string) => {
		await navigator.clipboard.writeText(t).catch(() => null);
		copied = k;
		setTimeout(() => (copied = ''), 1500);
	};
	const fmt = (d: string) => new Date(d).toLocaleString('es', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
</script>

<svelte:head><title>Redes · Admin · Undercut</title></svelte:head>

<div class="mx-auto flex max-w-[1100px] flex-col gap-8 px-5 py-10 sm:px-8">
	<header class="flex flex-col gap-2">
		<a href="/admin/emails" class="text-sm text-muted">← Email marketing</a>
		<h1 class="text-[36px] font-semibold tracking-tight">Redes sociales</h1>
		<p class="text-ink-2">Undercut publica solo, en inglés, 3 veces al día en Instagram y TikTok (9:00, 12:00 y 18:00) a través de tu Postiz. X, una vez al día y a mano: copia el hilo de la idea del día y descarga sus imágenes. Sin IA: todo sale de los datos de Undercut.</p>
	</header>

	<section class="card flex flex-wrap items-center gap-3 p-5 text-sm">
		{#if !data.ready}
			<p class="text-bad">Falta conectar Postiz: añade <code>POSTIZ_API_URL</code> y <code>POSTIZ_API_KEY</code> a <code>.env</code> (y en Coolify).</p>
		{:else if typeof data.channels === 'string'}
			<p class="text-bad">Postiz no responde: {data.channels}</p>
		{:else if !chans.length}
			<p class="text-warn">Postiz está conectado, pero no tiene ningún canal de Instagram, TikTok o X.</p>
		{:else}
			<span class="text-muted">Publica en:</span>
			{#each chans as c}<span class="rounded-full bg-good-bg px-3 py-1 font-medium text-good">{NAMES[c.kind]} · {c.name}</span>{/each}
		{/if}
	</section>

	<div class="flex flex-wrap gap-6 border-b border-line">
		{#each KINDS as [k, label, when]}
			<button type="button" class="-mb-px border-b-2 pb-3 text-left {open === k ? 'border-ink' : 'border-transparent text-muted'}" onclick={() => (open = k)}>
				<span class="block font-semibold">{label}</span><span class="text-xs text-muted">{when}{data.last[k]?.done ? ` · último: ${data.last[k].done}` : ''}</span>
			</button>
		{/each}
	</div>

	{#if data.last[open]?.error}<p class="rounded-2xl bg-bad-bg px-4 py-3 text-sm text-bad">Último error ({fmt(data.last[open].error.at)}): {data.last[open].error.error}</p>{/if}
	{#if form?.error}<p class="rounded-2xl bg-bad-bg px-4 py-3 text-sm text-bad">{form.error}</p>{/if}
	{#if form?.ok}<p class="rounded-2xl bg-good-bg px-4 py-3 text-sm text-good">Publicado en {form.sent.map((s: string) => NAMES[s]).join(', ')}.</p>{/if}

	{#if !post}
		<p class="card p-6 text-muted">Ahora no hay contenido para este post (todavía no está lista la idea de hoy, el breakdown o los datos del mercado).</p>
	{:else}
		<section class="flex flex-col gap-3">
			<h2 class="text-xl font-semibold">Diapositivas ({post.slides.length})</h2>
			<div class="flex gap-4 overflow-x-auto pb-2">
				{#each post.slides as html, i}
					<div class="flex shrink-0 flex-col gap-1.5">
						<div class="relative overflow-hidden rounded-xl border border-line" style="width:270px;height:337.5px">
							<iframe title="slide" srcdoc={html} style="width:1080px;height:1350px;transform:scale(.25);transform-origin:0 0;border:0;pointer-events:none"></iframe>
						</div>
						<a class="text-xs font-medium underline" href="/admin/social/image?kind={open}&i={i}" download>Descargar imagen {i + 1}</a>
					</div>
				{/each}
			</div>
		</section>
		<section class="grid gap-4 md:grid-cols-2">
			<div class="card p-5"><h3 class="mb-2 font-semibold">Texto (Instagram y TikTok)</h3><pre class="whitespace-pre-wrap font-sans text-sm text-ink-2">{post.caption}</pre><button type="button" class="mt-2 text-xs font-medium underline" onclick={() => copy(post.caption, 'cap')}>{copied === 'cap' ? 'Copiado' : 'Copiar'}</button></div>
			<div class="card p-5">
				<h3 class="mb-1 font-semibold">Hilo de X <span class="text-xs font-normal text-muted">(a mano: copia cada parte y pégala en X)</span></h3>
				<p class="mb-3 text-xs text-muted">En el primer post, añade las imágenes 1 a 4: <a class="underline" href="https://x.com/compose/post" target="_blank" rel="noreferrer">abrir X</a></p>
				{#each post.thread as t, i}
					<div class="mb-3 border-l-2 border-line pl-3">
						<pre class="whitespace-pre-wrap font-sans text-sm text-ink-2"><span class="text-muted">{i + 1}.</span> {t}</pre>
						<button type="button" class="mt-1 text-xs font-medium underline" onclick={() => copy(t, `t${i}`)}>{copied === `t${i}` ? 'Copiado' : 'Copiar'}</button>
					</div>
				{/each}
			</div>
		</section>
		<form method="POST" action="?/publish" use:enhance={() => { busy = open; return async ({ update }) => { await update({ reset: false }); busy = ''; }; }} class="flex items-center gap-3">
			<input type="hidden" name="kind" value={open} />
			<button class="btn btn-primary" disabled={!data.ready || !chans.length || busy !== ''}>{#if busy}<span class="uc-spin mr-2 inline-block size-4 rounded-full border-2 border-white/40 border-t-white"></span>Publicando…{:else}Publicar ahora{/if}</button>
			<span class="text-xs text-muted">Se publica de verdad en todos los canales conectados.</span>
		</form>
	{/if}
</div>
