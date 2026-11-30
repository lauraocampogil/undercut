<script lang="ts">
	import Logo from '#lib/components/Logo.svelte';
	let { data } = $props();
	const T = $derived(
		{
			en: { okT: 'You’re on the list ✓', okP: 'Your email is confirmed and your place is kept. Undercut opens in rounds: when the doors open, you’ll get your access by email. Invite friends with your link to move up.', back: 'See my place', badT: 'This link doesn’t work', badP: 'It may be incomplete. Open the link from the email again, or join the list with your email: you’ll get a new one.', badB: 'Back to the waitlist' },
			fr: { okT: 'Vous êtes sur la liste ✓', okP: 'Votre email est confirmé et votre place est gardée. Undercut ouvre par vagues : à l’ouverture des portes, vous recevrez votre accès par email. Invitez des amis avec votre lien pour monter dans la file.', back: 'Voir ma place', badT: 'Ce lien ne marche pas', badP: 'Il est peut-être incomplet. Rouvrez le lien de l’email, ou rejoignez la liste avec votre email : vous en recevrez un nouveau.', badB: 'Retour à la liste' },
			es: { okT: 'Estás en la lista ✓', okP: 'Tu email está confirmado y tu plaza guardada. Undercut abre por tandas: cuando abramos las puertas te llegará tu acceso por email. Invita a amigos con tu enlace para subir en la lista.', back: 'Ver mi plaza', badT: 'Este enlace no funciona', badP: 'Puede que esté incompleto. Vuelve a abrir el enlace del email o apúntate a la lista con tu email: te llegará uno nuevo.', badB: 'Volver a la lista' }
		}[(data.lang as 'en' | 'fr' | 'es') ?? 'en']
	);
</script>

<svelte:head><title>Undercut</title></svelte:head>

<main class="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-5 px-6">
	<Logo />
	{#if data.waiting}
		<h1 class="text-2xl font-medium tracking-tight">{T.okT}</h1>
		<p class="text-ink-2">{T.okP}</p>
		<a href="/waitlist" class="btn btn-primary self-start">{T.back}</a>
	{:else}
		<h1 class="text-2xl font-medium tracking-tight">{T.badT}</h1>
		<p class="text-ink-2">{T.badP}</p>
		<a href="/waitlist" class="btn btn-primary self-start">{T.badB}</a>
	{/if}
</main>
