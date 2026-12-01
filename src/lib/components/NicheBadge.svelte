<script lang="ts">
	// The label of a niche (beatable leader, dominated, crowded, few apps), same colors everywhere.
	import { marketsT } from '#lib/markets-i18n.ts';
	let { label, lang = 'en' }: { label: 'beatable' | 'dominated' | 'crowded' | 'open' | null; lang?: string } = $props();
	const C = { beatable: 'bg-[#e3f6ea] text-[#1e7a46]', dominated: 'bg-[#fde8e8] text-[#c43d3d]', crowded: 'bg-[#fff0de] text-[#b45f06]', open: 'bg-[#e6efff] text-[#1a56db]' };
</script>

{#if label}<span class="inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-[12px] font-medium whitespace-nowrap {C[label]}">{marketsT(lang).labels[label]}</span>{/if}
