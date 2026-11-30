<script lang="ts">
	import IdeaFull from '#lib/components/IdeaFull.svelte';
	let { data } = $props();
	const T = $derived(
		{
			en: { back: '← Idea of the day', locked: 'Past ideas are in the paid plan, with the whole idea database.', unlock: 'Unlock' },
			fr: { back: '← Idée du jour', locked: 'Les idées précédentes sont dans l’offre payante, avec toute la base d’idées.', unlock: 'Débloquer' },
			es: { back: '← Idea del día', locked: 'Las ideas anteriores están en el plan de pago, con toda la base de ideas.', unlock: 'Desbloquear' }
		}[(data.lang as 'en' | 'fr' | 'es') ?? 'en']
	);
</script>

<svelte:head><title>{data.teaser.title} · Undercut</title></svelte:head>

<section class="flex flex-col gap-6">
	<a href="/app/idea" class="text-sm text-muted">{T.back}</a>
	{#if data.open && data.idea}
		<IdeaFull idea={data.idea} lang={data.lang} money={data.money} reddit={data.reddit} redditSearching={data.redditSearching} pages={data.pages} />
	{:else}
		<div class="card flex flex-col gap-4 p-8">
			<p class="text-xs text-muted">{data.date}</p>
			<h1 class="text-3xl font-medium tracking-tight">{data.teaser.title}</h1>
			<p class="text-ink-2">{data.teaser.oneLiner}</p>
			<div class="flex gap-1.5">{#each data.teaser.apps as a}{#if a.icon}<img src={a.icon} alt={a.name} class="size-7 rounded-lg" />{/if}{/each}</div>
			<div class="mt-2 flex flex-wrap items-center gap-4 rounded-2xl bg-tile p-5">
				<p class="flex-1 text-sm">{T.locked}</p>
				<a href="/app/settings/billing" class="btn btn-primary">{T.unlock}</a>
			</div>
		</div>
	{/if}
</section>
