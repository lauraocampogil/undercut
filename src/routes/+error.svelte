<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	// Any error (a page that doesn't exist, a server problem): a clear message and a way back, never a bare "Internal Error".
	import { page } from '$app/state';
	const lang = $derived((['en', 'fr', 'es'].includes(page.data?.lang) ? page.data.lang : 'es') as 'en' | 'fr' | 'es');
	const inApp = $derived(page.url.pathname.startsWith('/app'));
	const T = $derived(
		{
			en: { nf: 'This page doesn’t exist (yet)', nfSub: 'This app has no case study on Undercut yet, or the link is wrong.', err: 'Something went wrong', errSub: 'It’s on our side. Try again in a minute.', back: inApp ? 'Back to Breakdowns' : 'Back to Undercut' },
			fr: { nf: 'Cette page n’existe pas (encore)', nfSub: 'Cette app n’a pas encore d’étude de cas sur Undercut, ou le lien est faux.', err: 'Un problème est survenu', errSub: 'Ça vient de chez nous. Réessayez dans une minute.', back: inApp ? 'Retour aux Breakdowns' : 'Retour à Undercut' },
			es: { nf: 'Esta página no existe (todavía)', nfSub: 'Esta app aún no tiene case study en Undercut, o el enlace está mal.', err: 'Algo ha fallado', errSub: 'Es culpa nuestra. Vuelve a intentarlo en un minuto.', back: inApp ? 'Volver a Breakdowns' : 'Volver a Undercut' }
		}[lang]
	);
	const nf = $derived(page.status === 404);
</script>

<svelte:head><title>{nf ? T.nf : T.err} · Undercut</title></svelte:head>

<div class="grid min-h-[70dvh] place-items-center px-5">
	<div class="flex max-w-md flex-col items-center gap-4 text-center">
		<span class="grid size-16 place-items-center rounded-[20px] bg-[#fff1c2] text-[#8a6100]"><Icon name={nf ? 'search' : 'flag'} size={28} /></span>
		<h1 class="text-[28px] leading-tight font-semibold tracking-tight">{nf ? T.nf : T.err}</h1>
		<p class="text-ink-2">{nf ? T.nfSub : T.errSub}</p>
		<a href={inApp ? '/app/breakdowns' : '/'} class="btn btn-primary mt-2">{T.back}</a>
	</div>
</div>
