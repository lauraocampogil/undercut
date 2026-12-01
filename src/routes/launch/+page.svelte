<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import Logo from '#lib/components/Logo.svelte';
	import GoogleButton from '#lib/components/GoogleButton.svelte';
	let { data, form } = $props();
	const lang = $derived((data.lang as 'en' | 'fr' | 'es') ?? 'en');
	const T = $derived(
		{
			en: { title: 'Launch your app on Undercut', sub: 'Free: your app gets its case study on Google, with your story and your real numbers. Members also get the weekly ranking, votes, feedback from builders and the launch kit.', g: [['rocket', 'Launch for free', 'Prove the app is yours and tell how you built it, in 3 minutes.'], ['trend', 'A case study on Google', 'Your story, your numbers from the stores, a link to your app.'], ['chat', 'Members: ranking and feedback', 'With the membership, your launch enters the weekly ranking, gets votes and feedback from builders.'], ['megaphone', 'Members: the launch kit', 'Posts ready to copy, an image to share and a badge for your site.']], google: 'Continue with Google', or: 'or with email', name: 'Your name', email: 'Email', password: 'Password', pwPh: 'At least 8 characters', consent: 'Send me Undercut’s emails: when the doors open for members, new breakdowns and tips (unsubscribe in one click).', create: 'Create my free account', terms: 'By continuing you agree to the', and: 'and', termsL: 'Terms', privacy: 'Privacy policy', login: 'Already have an account?', loginL: 'Log in', week: 'Launched this week', err: { fields: 'Fill in your name and a valid email.', password: 'The password needs at least 8 characters.', exists: 'An account with this email already exists: log in instead.', tries: 'Too many tries. Wait 15 minutes.', db: 'Accounts are not available here.' } },
			fr: { title: 'Lancez votre app sur Undercut', sub: 'Gratuit : votre app a son étude de cas sur Google, avec votre histoire et vos vrais chiffres. Les membres ont aussi le classement de la semaine, les votes, les retours de builders et le kit de lancement.', g: [['rocket', 'Lancez gratuitement', 'Prouvez que l’app est à vous et racontez comment vous l’avez construite, en 3 minutes.'], ['trend', 'Une étude de cas sur Google', 'Votre histoire, vos chiffres des stores, un lien vers votre app.'], ['chat', 'Membres : classement et retours', 'Avec l’abonnement, votre lancement entre dans le classement de la semaine, avec votes et retours de builders.'], ['megaphone', 'Membres : le kit de lancement', 'Des posts prêts à copier, une image à partager et un badge pour votre site.']], google: 'Continuer avec Google', or: 'ou avec un email', name: 'Votre nom', email: 'Email', password: 'Mot de passe', pwPh: 'Au moins 8 caractères', consent: 'Envoyez-moi les emails d’Undercut : quand les portes s’ouvrent aux membres, les nouveaux breakdowns et des conseils (désinscription en un clic).', create: 'Créer mon compte gratuit', terms: 'En continuant, vous acceptez les', and: 'et la', termsL: 'Conditions', privacy: 'Politique de confidentialité', login: 'Déjà un compte ?', loginL: 'Se connecter', week: 'Lancées cette semaine', err: { fields: 'Indiquez votre nom et un email valide.', password: 'Le mot de passe doit avoir au moins 8 caractères.', exists: 'Un compte existe déjà avec cet email : connectez-vous.', tries: 'Trop d’essais. Attendez 15 minutes.', db: 'Les comptes ne sont pas disponibles ici.' } },
			es: { title: 'Lanza tu app en Undercut', sub: 'Gratis: tu app tiene su case study en Google, con tu historia y tus números reales. Los miembros tienen además el ranking de la semana, votos, feedback de builders y el kit de lanzamiento.', g: [['rocket', 'Lanza gratis', 'Demuestra que la app es tuya y cuenta cómo la construiste, en 3 minutos.'], ['trend', 'Un case study en Google', 'Tu historia, tus números de las tiendas y un enlace a tu app.'], ['chat', 'Miembros: ranking y feedback', 'Con la membresía, tu lanzamiento entra en el ranking de la semana, con votos y feedback de builders.'], ['megaphone', 'Miembros: el kit de lanzamiento', 'Posts listos para copiar, una imagen para compartir y un badge para tu web.']], google: 'Continuar con Google', or: 'o con email', name: 'Tu nombre', email: 'Email', password: 'Contraseña', pwPh: 'Al menos 8 caracteres', consent: 'Envíame los emails de Undercut: cuando se abran las puertas para miembros, los nuevos breakdowns y consejos (te das de baja con un clic).', create: 'Crear mi cuenta gratis', terms: 'Al continuar aceptas los', and: 'y la', termsL: 'Términos', privacy: 'Política de privacidad', login: '¿Ya tienes cuenta?', loginL: 'Entrar', week: 'Lanzadas esta semana', err: { fields: 'Escribe tu nombre y un email válido.', password: 'La contraseña necesita al menos 8 caracteres.', exists: 'Ya existe una cuenta con este email: entra con ella.', tries: 'Demasiados intentos. Espera 15 minutos.', db: 'Las cuentas no están disponibles aquí.' } }
		}[lang]
	);
	let consent = $state(false);
	$effect(() => {
		if (form?.consent) consent = true;
	});
</script>

<svelte:head><title>{T.title} · Undercut</title><meta name="description" content={T.sub} /></svelte:head>

<div class="grid min-h-dvh bg-[#f6f6f4] lg:grid-cols-[1.1fr_1fr]" lang={lang}>
	<!-- what you get -->
	<div class="flex flex-col gap-8 px-5 py-6 sm:px-10">
		<a href="/"><Logo /></a>
		<div class="my-auto flex flex-col gap-6 py-6">
			<h1 class="max-w-xl text-[40px] leading-[1.08] font-semibold tracking-tight sm:text-[52px]">{T.title}</h1>
			<p class="max-w-xl text-[17px] leading-relaxed text-ink-2">{T.sub}</p>
			<div class="grid max-w-2xl gap-3 sm:grid-cols-2">
				{#each T.g as [icon, title, text]}
					<div class="card flex flex-col gap-1.5 p-5"><span class="grid size-10 place-items-center rounded-xl bg-[#fff1c2] text-[#8a6100]"><Icon name={icon as any} size={20} /></span><p class="font-semibold">{title}</p><p class="text-sm leading-snug text-ink-2">{text}</p></div>
				{/each}
			</div>
			{#if data.top.length}
				<div class="flex flex-col gap-2">
					<p class="text-sm font-medium text-muted">{T.week}</p>
					<div class="flex flex-wrap gap-2">
						{#each data.top as r}<a href="/p/{r.slug}" class="flex items-center gap-2 rounded-full border border-line bg-white py-1 pr-3 pl-1 text-sm hover:border-black/25">{#if r.icon}<img src={r.icon} alt="" class="size-6 rounded-full" />{/if}{r.name} <span class="text-muted">▲ {r.votes}</span></a>{/each}
					</div>
				</div>
			{/if}
		</div>
	</div>

	<!-- the free account -->
	<div class="flex items-center px-5 pb-10 sm:px-10 lg:py-10">
		<div class="card mx-auto flex w-full max-w-md flex-col gap-5 p-6 sm:p-8">
			<label class="flex items-start gap-3 rounded-2xl bg-tile p-3.5 text-sm leading-snug text-ink-2">
				<input type="checkbox" class="mt-0.5 size-4 shrink-0 accent-black" bind:checked={consent} />
				<span>{T.consent}</span>
			</label>
			{#if data.google}
				<GoogleButton href="/auth/google?mode=login&maker=1{consent ? '&consent=1' : ''}&next={encodeURIComponent(data.next)}" label={T.google} />
				<p class="flex items-center gap-3 text-xs text-muted"><span class="h-px flex-1 bg-line"></span>{T.or}<span class="h-px flex-1 bg-line"></span></p>
			{/if}
			<form method="POST" class="flex flex-col gap-4">
				{#if form?.error}<p class="rounded-2xl bg-bad-bg p-3 text-sm text-bad">{T.err[form.error as keyof typeof T.err] ?? form.error}</p>{/if}
				<input type="hidden" name="consent" value={consent ? 'on' : ''} />
				<input type="hidden" name="next" value={data.next} />
				<label class="flex flex-col gap-1.5 text-sm font-medium">{T.name}<input class="input font-normal" name="name" value={form?.name ?? ''} autocomplete="name" required /></label>
				<label class="flex flex-col gap-1.5 text-sm font-medium">{T.email}<input class="input font-normal" type="email" name="email" value={form?.email ?? ''} autocomplete="email" required /></label>
				<label class="flex flex-col gap-1.5 text-sm font-medium">{T.password}<input class="input font-normal" type="password" name="password" minlength="8" autocomplete="new-password" placeholder={T.pwPh} required /></label>
				<button class="btn btn-primary w-full justify-center py-3 text-base">{T.create}</button>
			</form>
			<p class="text-center text-xs text-muted">{T.terms} <a href="/terms" class="underline">{T.termsL}</a> {T.and} <a href="/privacy" class="underline">{T.privacy}</a>.</p>
			<p class="text-center text-sm text-ink-2">{T.login} <a href="/login?next={encodeURIComponent(data.next)}" class="font-medium underline">{T.loginL}</a></p>
		</div>
	</div>
</div>
