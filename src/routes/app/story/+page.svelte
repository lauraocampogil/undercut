<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { enhance } from '$app/forms';
	import { PUB } from '#lib/public-i18n.ts';
	let { data, form } = $props();
	const lang = $derived((data.lang as 'en' | 'fr' | 'es') ?? 'en');
	const T = $derived(PUB[lang].add);
	const L = $derived(
		{
			en: { titleOf: (n: string) => `Tell the story of ${n}`, title: 'Tell the story of your app', sub: 'How you built it, in your words. It goes on its case study with your real numbers, a link to your app and a badge for your site. Free, 5 minutes.', g: ['“Told by the founder” on its case study', 'A page on Google with a link to your app', 'A place in this week’s launches'], steps: ['Prove it’s yours', 'Tell your story'], which: 'Which app is yours?', other: 'Another app', back: (n: string) => `← ${n}’s case study`, short: 'Short answers are fine. We only publish what you write: nothing is invented.', name: 'Your name', link: 'Your X, LinkedIn or site (optional, https://…)', revenue: 'Revenue, if you want to share it (e.g. $300/month)', started: 'How did it start? Why this app?', firstUsers: 'How did you get your first users?', growth: 'What makes it grow now?', stack: 'What is it built with?', advice: 'One piece of advice for someone starting', day: 'Your launch day', dayHint: 'Your app shows in Launches from that day. Choose a day you can share it everywhere.', publish: 'Publish and launch', writing: 'Writing your case study… (about 15 seconds)', tooShort: 'Write a little more about how it started or your first users (a few sentences).', notYours: 'This app isn’t verified with your account.', told: 'Told', see: 'See the case study', edit: 'Edit', badge: 'Your badge, for your website', yours: 'Your apps' },
			fr: { titleOf: (n: string) => `Racontez l’histoire de ${n}`, title: 'Racontez l’histoire de votre app', sub: 'Comment vous l’avez construite, avec vos mots. Elle s’ajoute à son étude de cas, avec vos vrais chiffres, un lien vers votre app et un badge pour votre site. Gratuit, 5 minutes.', g: ['« Raconté par le fondateur » sur son étude de cas', 'Une page sur Google avec un lien vers votre app', 'Une place dans les lancements de la semaine'], steps: ['Prouvez qu’elle est à vous', 'Racontez votre histoire'], which: 'Quelle app est à vous ?', other: 'Une autre app', back: (n: string) => `← Étude de cas de ${n}`, short: 'Des réponses courtes suffisent. On publie seulement ce que vous écrivez : rien n’est inventé.', name: 'Votre nom', link: 'Votre X, LinkedIn ou site (facultatif, https://…)', revenue: 'Revenus, si vous voulez les partager (ex. 300 $/mois)', started: 'Comment ça a commencé ? Pourquoi cette app ?', firstUsers: 'Comment avez-vous eu vos premiers utilisateurs ?', growth: 'Qu’est-ce qui la fait grandir maintenant ?', stack: 'Avec quoi est-elle faite ?', advice: 'Un conseil pour quelqu’un qui commence', day: 'Votre jour de lancement', dayHint: 'Votre app apparaît dans les Lancements à partir de ce jour. Choisissez un jour où vous pouvez la partager partout.', publish: 'Publier et lancer', writing: 'On écrit votre étude de cas… (environ 15 secondes)', tooShort: 'Écrivez un peu plus sur le début ou vos premiers utilisateurs (quelques phrases).', notYours: 'Cette app n’est pas vérifiée avec votre compte.', told: 'Racontée', see: 'Voir l’étude de cas', edit: 'Modifier', badge: 'Votre badge, pour votre site', yours: 'Vos apps' },
			es: { titleOf: (n: string) => `Cuenta la historia de ${n}`, title: 'Cuenta la historia de tu app', sub: 'Cómo la construiste, con tus palabras. Se añade a su case study con tus números reales, un enlace a tu app y un badge para tu web. Gratis, 5 minutos.', g: ['“Contado por el founder” en su case study', 'Una página en Google con enlace a tu app', 'Un sitio en los lanzamientos de la semana'], steps: ['Demuestra que es tuya', 'Cuenta tu historia'], which: '¿Cuál es tu app?', other: 'Otra app', back: (n: string) => `← Case study de ${n}`, short: 'Basta con respuestas cortas. Solo publicamos lo que escribes: no inventamos nada.', name: 'Tu nombre', link: 'Tu X, LinkedIn o web (opcional, https://…)', revenue: 'Ingresos, si quieres compartirlos (ej. 300 $/mes)', started: '¿Cómo empezó? ¿Por qué esta app?', firstUsers: '¿Cómo conseguiste tus primeros usuarios?', growth: '¿Qué la hace crecer ahora?', stack: '¿Con qué está hecha?', advice: 'Un consejo para alguien que empieza', day: 'Tu día de lanzamiento', dayHint: 'Tu app sale en Lanzamientos desde ese día. Elige un día en que puedas compartirla en todas partes.', publish: 'Publicar y lanzar', writing: 'Escribiendo tu case study… (unos 15 segundos)', tooShort: 'Escribe un poco más sobre cómo empezó o tus primeros usuarios (unas frases).', notYours: 'Esta app no está verificada con tu cuenta.', told: 'Contada', see: 'Ver el case study', edit: 'Editar', badge: 'Tu badge, para tu web', yours: 'Tus apps' }
		}[lang]
	);
	// keep ?slug in the address after each step (the back link and the app stay)
	const act = (n: string) => (data.want ? `?/${n}&slug=${encodeURIComponent(data.want)}` : `?/${n}`);
	let busy = $state('');
	const go = (name: string) => () => {
		busy = name;
		return async ({ update }: { update: (o?: { reset?: boolean }) => Promise<void> }) => {
			await update({ reset: false });
			busy = '';
		};
	};
	const err = (k?: string | null) => {
		if (!k) return '';
		const v = T.err[k];
		return typeof v === 'function' ? v(data.pending?.domain ?? '') : (v ?? k);
	};
	let copied = $state('');
	const copy = (id: string, text: string) => navigator.clipboard?.writeText(text).then(() => ((copied = id), setTimeout(() => (copied = ''), 1500)));
	const badge = (slug: string, name: string) => `<a href="${data.site}/p/${slug}"><img src="${data.site}/p/${slug}/badge.svg" alt="${name} on Undercut" height="34"></a>`;
	let editing = $state<string | null>(null);
	const p = $derived(data.pending);
	const sentTo = $derived(form?.sent ?? p?.email ?? '');
	// the app this page talks about
	const story = $derived(editing ? (data.mine.find((m) => m.slug === editing) ?? null) : data.focus && !data.focus.story ? data.focus : null);
	const app = $derived(story ?? data.focus ?? p ?? null);
	const step = $derived(story ? 2 : data.focus?.story ? 3 : 1);
</script>

<svelte:head><title>{app ? L.titleOf(app.name) : L.title} · Undercut</title></svelte:head>

<section class="flex max-w-3xl flex-col gap-6">
	{#if data.want && app}<a href="/app/p/{data.want}" class="text-sm text-muted hover:text-ink">{L.back(app.name)}</a>{/if}

	<!-- header: the app, and what telling its story gives -->
	<header class="flex flex-col gap-4 rounded-[28px] bg-ink p-6 text-white sm:p-8">
		<div class="flex items-center gap-4">
			{#if app?.icon}<img src={app.icon} alt="" class="size-16 rounded-[18px] border border-white/10 bg-white" />{:else}<span class="grid size-16 place-items-center rounded-[18px] bg-white/10 text-3xl"><span class="inline-flex translate-y-[2px]"><Icon name="pen" size={15} /></span> </span>{/if}
			<h1 class="text-[30px] leading-tight font-semibold tracking-tight sm:text-[36px]">{app ? L.titleOf(app.name) : L.title}</h1>
		</div>
		<p class="max-w-2xl text-[15px] leading-relaxed text-white/75">{L.sub}</p>
		<ul class="flex flex-wrap gap-2">{#each L.g as g}<li class="rounded-full bg-white/10 px-3 py-1.5 text-sm"><span class="text-[#ffd76a]">✓</span> {g}</li>{/each}</ul>
	</header>

	<!-- the 2 steps -->
	<ol class="grid grid-cols-2 gap-2">
		{#each L.steps as label, i}
			<li class="flex items-center gap-2.5 rounded-2xl px-4 py-3 text-sm font-medium {step === i + 1 ? 'bg-white shadow-sm ring-2 ring-ink' : step > i + 1 ? 'bg-good-bg text-good' : 'bg-tile text-muted'}">
				<span class="grid size-6 shrink-0 place-items-center rounded-full text-xs {step === i + 1 ? 'bg-ink text-white' : step > i + 1 ? 'bg-good text-white' : 'bg-white'}">{step > i + 1 ? '✓' : i + 1}</span>{label}
			</li>
		{/each}
	</ol>

	{#if story}
		<!-- step 2: the story -->
		{@const s = (form?.slug === story.slug ? form?.answers : null) ?? story.story}
		<form method="POST" action={act('story')} use:enhance={go('story')} class="card flex flex-col gap-4 p-6 sm:p-8">
			<p class="rounded-2xl bg-[#fff8e1] px-4 py-3 text-sm text-ink-2"><span class="inline-flex translate-y-[2px]"><Icon name="bulb" size={15} /></span> {L.short}</p>
			<input type="hidden" name="slug" value={story.slug} />
			<div class="grid gap-3 sm:grid-cols-2">
				<label class="flex flex-col gap-1.5 text-sm font-medium">{L.name}<input name="name" class="input font-normal" required maxlength="80" value={s?.name ?? data.account?.name ?? ''} /></label>
				<label class="flex flex-col gap-1.5 text-sm font-medium">{L.link}<input name="link" class="input font-normal" maxlength="200" placeholder="https://" value={s?.link ?? ''} /></label>
			</div>
			<label class="flex flex-col gap-1.5 text-sm font-medium">{L.started}<textarea name="started" class="input min-h-24 font-normal" maxlength="700">{s?.started ?? ''}</textarea></label>
			<label class="flex flex-col gap-1.5 text-sm font-medium">{L.firstUsers}<textarea name="firstUsers" class="input min-h-24 font-normal" maxlength="700">{s?.firstUsers ?? ''}</textarea></label>
			<label class="flex flex-col gap-1.5 text-sm font-medium">{L.growth}<textarea name="growth" class="input min-h-20 font-normal" maxlength="700">{s?.growth ?? ''}</textarea></label>
			<div class="grid gap-3 sm:grid-cols-2">
				<label class="flex flex-col gap-1.5 text-sm font-medium">{L.revenue}<input name="revenue" class="input font-normal" maxlength="120" value={s?.revenue ?? ''} /></label>
				<label class="flex flex-col gap-1.5 text-sm font-medium">{L.stack}<input name="stack" class="input font-normal" maxlength="300" placeholder="SvelteKit, Supabase, RevenueCat…" value={s?.stack ?? ''} /></label>
			</div>
			<label class="flex flex-col gap-1.5 text-sm font-medium">{L.advice}<input name="advice" class="input font-normal" maxlength="400" value={s?.advice ?? ''} /></label>
			{#if !data.launched?.live}
				<label class="flex flex-col gap-1.5 rounded-2xl bg-[#fff8e1] p-4 text-sm font-medium"><span class="inline-flex translate-y-[2px]"><Icon name="rocket" size={15} /></span> {L.day}<input name="day" type="date" class="input font-normal sm:max-w-56" min={data.today} max={new Date(Date.parse(data.today) + 60 * 864e5).toISOString().slice(0, 10)} value={data.launched?.day ?? data.today} /><span class="text-xs font-normal text-muted">{L.dayHint}</span></label>
			{/if}
			{#if form?.storyError && form.slug === story.slug}<p class="rounded-2xl bg-bad-bg px-4 py-3 text-sm text-bad">{form.storyError === 'short' ? L.tooShort : L.notYours}</p>{/if}
			<button class="btn btn-primary justify-center py-3 text-[15px]" disabled={busy === 'story'}>{#if busy === 'story'}<span class="uc-spin mr-2"></span>{L.writing}{:else}{L.publish}{/if}</button>
		</form>
	{:else if !p}
		<!-- step 1a: which app -->
		<form method="POST" action="?/find" use:enhance={go('find')} class="card flex flex-col gap-3 p-6">
			<label for="add-url" class="text-sm font-medium">{L.which}</label>
			<div class="flex flex-col gap-2 sm:flex-row">
				<input id="add-url" name="url" class="input" value={form?.input ?? ''} placeholder="https://apps.apple.com/app/… · yourapp.com" required />
				<button class="btn btn-primary shrink-0" disabled={busy === 'find'}>{#if busy === 'find'}<span class="uc-spin"></span>{:else}{T.find}{/if}</button>
			</div>
			{#if form?.error}<p class="rounded-2xl bg-bad-bg px-4 py-3 text-sm text-bad">{err(form.error)}</p>{/if}
		</form>
	{:else}
		<!-- step 1b: prove it's yours -->
		{#if !p.domain}
			<div class="flex flex-col items-start gap-3 rounded-2xl bg-warn-bg px-5 py-4 text-sm text-warn">
				<p>{T.noDomain}</p>
				<form method="POST" action="?/reset" use:enhance={go('reset')}><button class="underline">{L.other}</button></form>
			</div>
		{:else}
			<div class="card flex flex-col gap-5 p-6 sm:p-8">
				<div class="flex flex-col gap-3">
					<p class="font-medium"><span class="inline-flex translate-y-[2px]"><Icon name="chat" size={15} /></span> {T.byEmail}</p>
					{#if sentTo}
						<p class="text-sm text-ink-2">{T.codeSent(sentTo)}</p>
						<form method="POST" action={act('code')} use:enhance={go('code')} class="flex flex-col gap-2 sm:flex-row">
							<input name="code" class="input text-center text-lg tracking-[0.4em] sm:w-44" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="000000" aria-label={T.code} required />
							<button class="btn btn-primary" disabled={busy === 'code'}>{#if busy === 'code'}<span class="uc-spin"></span>{:else}{T.confirm}{/if}</button>
						</form>
					{:else}
						<form method="POST" action={act('send')} use:enhance={go('send')} class="flex flex-col gap-2 sm:flex-row">
							<input name="email" type="email" class="input" value={form?.email ?? ''} placeholder={T.emailPh(p.domain)} required />
							<button class="btn btn-primary shrink-0" disabled={busy === 'send'}>{#if busy === 'send'}<span class="uc-spin"></span>{:else}{T.send}{/if}</button>
						</form>
					{/if}
				</div>
				<div class="flex flex-col gap-3 border-t border-line pt-5">
					<p class="font-medium"><span class="inline-flex translate-y-[2px]"><Icon name="tag" size={15} /></span> {T.byTag}</p>
					<p class="text-xs text-muted">{T.tagText}</p>
					<div class="flex items-center gap-2 rounded-xl bg-tile p-3">
						<code class="min-w-0 flex-1 truncate text-xs">{p.tag}</code>
						<button type="button" class="text-xs font-medium underline" onclick={() => copy('tag', p.tag)}>{copied === 'tag' ? T.copied : T.copy}</button>
					</div>
					<form method="POST" action={act('tag')} use:enhance={go('tag')}><button class="btn btn-ghost" disabled={busy === 'tag'}>{#if busy === 'tag'}<span class="uc-spin"></span>{:else}{T.check}{/if}</button></form>
				</div>
				{#if form?.error}<p class="rounded-2xl bg-bad-bg px-4 py-3 text-sm text-bad">{err(form.error)}</p>{/if}
				{#if !data.want}<form method="POST" action="?/reset" use:enhance={go('reset')}><button class="text-xs text-muted underline">{L.other}</button></form>{/if}
			</div>
		{/if}
	{/if}

	<!-- apps already told -->
	{#if data.mine.some((m) => m.story)}
		<div class="flex flex-col gap-3">
			<p class="text-sm font-medium text-muted">{L.yours}</p>
			{#each data.mine.filter((m) => m.story) as m (m.slug)}
				{@const code = badge(m.slug, m.name)}
				<div class="card flex flex-col gap-4 p-5">
					<div class="flex flex-wrap items-center gap-3">
						{#if m.icon}<img src={m.icon} alt="" class="size-10 rounded-xl border border-line" />{/if}
						<p class="flex-1 font-medium">{m.name} <span class="ml-1 rounded-full bg-good-bg px-2 py-0.5 text-xs text-good">✓ {L.told}</span></p>
						<button class="text-sm underline" onclick={() => (editing = m.slug)}>{L.edit}</button>
						<a href="/app/p/{m.slug}" class="btn btn-primary">{L.see}</a>
					</div>
					<p class="text-xs text-muted">{L.badge}</p>
					<img src="/p/{m.slug}/badge.svg" alt="" height="34" class="self-start" />
					<div class="flex items-center gap-2 rounded-xl bg-tile p-3">
						<code class="min-w-0 flex-1 truncate text-xs">{code}</code>
						<button type="button" class="text-xs font-medium underline" onclick={() => copy(m.slug, code)}>{copied === m.slug ? T.copied : T.copy}</button>
					</div>
				</div>
			{/each}
		</div>
	{/if}
</section>
