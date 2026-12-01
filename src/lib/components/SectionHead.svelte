<script lang="ts">
	// A section's head: its colored icon, then its title, in one line (the same look as the case study).
	import Icon from '#lib/components/Icon.svelte';
	import { TONE, type Tone } from '#lib/tones.ts';
	let { tone, eyebrow, title, sub = '' }: { tone: Tone; eyebrow: string; title?: string; sub?: string } = $props();
	const c = $derived(TONE[tone]);
	const ICON: Record<string, string> = { problem: 'bug', who: 'team', money: 'bill', why: 'bulb', build: 'grid', market: 'target', users: 'megaphone', quotes: 'chat', week: 'calendar', apply: 'check' };
</script>

<div class="flex flex-col gap-1.5">
	<h2 class="flex items-center gap-3 text-[22px] leading-tight font-semibold tracking-tight"><span class="grid size-9 shrink-0 place-items-center rounded-xl" style="background:{c.bg};color:{c.fg}"><Icon name={ICON[tone] ?? 'book'} size={17} /></span>{title || eyebrow}</h2>
	{#if sub}<p class="text-sm text-muted sm:pl-12">{sub}</p>{/if}
</div>
