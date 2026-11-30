<script lang="ts">
	// The small colored label above a section, then its title: the same look as the case study.
	import { TONE, type Tone } from '#lib/tones.ts';
	let { tone, eyebrow, title, sub = '' }: { tone: Tone; eyebrow: string; title?: string; sub?: string } = $props();
	const c = $derived(TONE[tone]);
</script>

<div class="flex flex-col gap-1.5">
	<p class="flex items-center gap-2 text-[11px] font-semibold tracking-wider uppercase" style="color:{c.fg}"><span class="grid size-6 place-items-center rounded-lg text-[13px]" style="background:{c.bg}">{c.icon}</span>{eyebrow}</p>
	{#if title}<h2 class="text-[22px] leading-tight font-semibold tracking-tight">{title}</h2>{/if}
	{#if sub}<p class="text-sm text-muted">{sub}</p>{/if}
</div>
