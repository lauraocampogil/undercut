<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	// Any error (a page that doesn't exist, a server problem): a clear message and a way back, never a bare "Internal Error".
	import { page } from '$app/state';
	const lang = $derived((['en', 'fr', 'es'].includes(page.data?.lang) ? page.data.lang : 'es') as 'en' | 'fr' | 'es');
	const inApp = $derived(page.url.pathname.startsWith('/app'));
	const T = $derived(
		{
			en: { nf: 'This page doesn’t exist (yet)', nfSub: 'This app has no case study on Undercut yet, or the link is wrong.', err: 'Something went wrong', errSub: 'It’s on our side. Try again in a minute.', no: 'This page is not for this account', noSub: 'Log in with the account that has access to it.', login: 'Log in with another account', back: inApp ? 'Back to Breakdowns' : 'Back to Undercut' },
			fr: { nf: 'Cette page n’existe pas (encore)', nfSub: 'Cette app n’a pas encore d’étude de cas sur Undercut, ou le lien est faux.', err: 'Un problème est survenu', errSub: 'Ça vient de chez nous. Réessayez dans une minute.', no: 'Cette page n’est pas pour ce compte', noSub: 'Connectez-vous avec le compte qui y a accès.', login: 'Se connecter avec un autre compte', back: inApp ? 'Retour aux Breakdowns' : 'Retour à Undercut' },
			es: { nf: 'Esta página no existe (todavía)', nfSub: 'Esta app aún no tiene case study en Undercut, o el enlace está mal.', err: 'Algo ha fallado', errSub: 'Es culpa nuestra. Vuelve a intentarlo en un minuto.', no: 'Esta página no es para esta cuenta', noSub: 'Entra con la cuenta que tiene acceso.', login: 'Entrar con otra cuenta', back: inApp ? 'Volver a Breakdowns' : 'Volver a Undercut' }
		}[lang]
	);
	const nf = $derived(page.status === 404);
	const no = $derived(page.status === 401 || page.status === 403); // signed in, but not with an account that may open it (e.g. admin pages)
</script>

<svelte:head><title>{nf ? T.nf : no ? T.no : T.err} · Undercut</title></svelte:head>

<div class="grid min-h-[70dvh] place-items-center px-5">
	<div class="flex max-w-md flex-col items-center gap-4 text-center">
		<span class="grid size-16 place-items-center rounded-[20px] bg-[#fff1c2] text-[#8a6100]"><Icon name={nf ? 'search' : no ? 'lock' : 'flag'} size={28} /></span>
		<h1 class="text-[28px] leading-tight font-semibold tracking-tight">{nf ? T.nf : no ? T.no : T.err}</h1>
		<p class="text-ink-2">{nf ? T.nfSub : no ? T.noSub : T.errSub}</p>
		{#if no}<form method="POST" action="/logout"><button class="btn btn-primary mt-2">{T.login}</button></form>{:else}<a href={inApp ? '/app/breakdowns' : '/'} class="btn btn-primary mt-2">{T.back}</a>{/if}
	</div>
</div>
