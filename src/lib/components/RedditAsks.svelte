<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	// What people ask for on public forums about this topic: real sentences, each with its link.
	import type { RedditAsk } from '#lib/server/reddit-asks.ts';
	let { asks, lang = 'en', searching = false }: { asks: RedditAsk[]; lang?: string; searching?: boolean } = $props();
	const lg = $derived((['en', 'fr', 'es'].includes(lang) ? lang : 'en') as 'en' | 'fr' | 'es');
	const L = $derived(
		{
			en: { eyebrow: 'Forums', title: 'What people ask for on forums', sub: 'Messages from public forums (Hacker News, Software Recommendations). Click to read the thread.', searching: 'Looking for what people ask for on forums… (about 20 seconds)', original: 'Original' },
			fr: { eyebrow: 'Forums', title: 'Ce que les gens demandent sur les forums', sub: 'Des messages de forums publics (Hacker News, Software Recommendations). Cliquez pour lire le fil.', searching: 'On cherche ce que les gens demandent sur les forums… (environ 20 secondes)', original: 'Original' },
			es: { eyebrow: 'Foros', title: 'Lo que pide la gente en los foros', sub: 'Mensajes de foros públicos (Hacker News, Software Recommendations). Haz clic para leer el hilo.', searching: 'Buscando lo que pide la gente en los foros… (unos 20 segundos)', original: 'Original' }
		}[lg]
	);
</script>

{#if asks.length || searching}
	<section class="card flex flex-col gap-5 p-6 sm:p-8">
		<div class="flex flex-col gap-1.5">
			<p class="flex items-center gap-2 text-[11px] font-semibold text-[#d93a00] "><span class="grid size-6 place-items-center rounded-lg bg-[#ffe9e0] text-[13px]"><span class="inline-flex translate-y-[2px]"><Icon name="chat" size={15} /></span> </span>{L.eyebrow}</p>
			<h2 class="text-[22px] leading-tight font-semibold tracking-tight">{L.title}</h2>
			<p class="text-sm text-muted">{L.sub}</p>
		</div>
		{#if asks.length}
			<div class="grid gap-3 md:grid-cols-2">
				{#each asks as a}
					<a href={a.url} target="_blank" rel="noopener nofollow" class="flex flex-col gap-2 rounded-2xl bg-[#fff4ef] p-4 hover:ring-2 hover:ring-[#ff4500]/30">
						<span class="text-xs font-semibold text-[#d93a00]">{a.sub} ↗</span>
						<blockquote class="text-[15px] leading-relaxed">“{a.tr[lg] || a.text}”</blockquote>
						{#if a.tr[lg] && a.tr[lg] !== a.text}<span class="text-xs text-muted">{L.original}: “{a.text}”</span>{/if}
					</a>
				{/each}
			</div>
		{:else}
			<p class="flex items-center gap-3 text-sm text-ink-2"><span class="size-2 animate-pulse rounded-full bg-[#ff4500]"></span>{L.searching}</p>
		{/if}
	</section>
{/if}
