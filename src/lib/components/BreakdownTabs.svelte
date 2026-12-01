<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	// The Breakdowns tab has two views: the breakdowns (one every 3 days) and every case study.
	import { page } from '$app/state';
	let { lang = 'en', total = 0 }: { lang?: string; total?: number } = $props();
	const L = $derived(
		{ en: { bd: 'Breakdowns', all: 'All case studies' }, fr: { bd: 'Breakdowns', all: 'Toutes les études de cas' }, es: { bd: 'Breakdowns', all: 'Todos los case studies' } }[(['en', 'fr', 'es'].includes(lang) ? lang : 'en') as 'en' | 'fr' | 'es']
	);
	const on = (p: string) => page.url.pathname.startsWith(p);
</script>

<nav class="flex gap-1 self-start rounded-full bg-black/[0.05] p-1 text-sm" aria-label="Breakdowns">
	<a href="/app/breakdowns" class="rounded-full px-4 py-2 {on('/app/breakdowns') ? 'bg-white font-medium shadow-sm' : 'text-ink-2 hover:text-ink'}"><span class="inline-flex translate-y-[2px]"><Icon name="book" size={15} /></span> {L.bd}</a>
	<a href="/app/database" class="rounded-full px-4 py-2 {on('/app/database') ? 'bg-white font-medium shadow-sm' : 'text-ink-2 hover:text-ink'}"><span class="inline-flex translate-y-[2px]"><Icon name="grid" size={15} /></span> {L.all}{total ? ` · ${total}` : ''}</a>
</nav>
