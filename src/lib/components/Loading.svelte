<script lang="ts">
	// What Undercut shows whenever something is loading or being analysed: three dots that move, a short sentence and,
	// for a block that is coming, a few lines that shimmer where the text will appear. Never an empty space.
	let { text = '', dark = false, lines = 0, small = false }: { text?: string; dark?: boolean; lines?: number; small?: boolean } = $props();
</script>

<div class="flex flex-col gap-3" role="status" aria-live="polite">
	<p class="flex items-center gap-2.5 {small ? 'text-xs' : 'text-sm'} {dark ? 'text-white/75' : 'text-ink-2'}">
		<span class="uc-dots {dark ? 'text-[#ffd76a]' : 'text-ink'}" aria-hidden="true"><i></i><i></i><i></i></span>
		{text}
	</p>
	{#each Array(lines) as _, i (i)}
		<span class="uc-shimmer block h-3.5 rounded-full {dark ? 'bg-white/10' : 'bg-black/[0.06]'}" style="width:{[92, 78, 64, 85, 70][i % 5]}%"></span>
	{/each}
</div>

<style>
	.uc-dots {
		display: inline-flex;
		gap: 4px;
	}
	.uc-dots i {
		width: 6px;
		height: 6px;
		border-radius: 999px;
		background: currentColor;
		animation: uc-bounce 1s infinite ease-in-out;
	}
	.uc-dots i:nth-child(2) {
		animation-delay: 0.15s;
	}
	.uc-dots i:nth-child(3) {
		animation-delay: 0.3s;
	}
	@keyframes uc-bounce {
		0%,
		80%,
		100% {
			transform: translateY(0);
			opacity: 0.35;
		}
		40% {
			transform: translateY(-4px);
			opacity: 1;
		}
	}
	.uc-shimmer {
		position: relative;
		overflow: hidden;
	}
	.uc-shimmer::after {
		content: '';
		position: absolute;
		inset: 0;
		transform: translateX(-100%);
		background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.55), transparent);
		animation: uc-sweep 1.4s infinite;
	}
	@keyframes uc-sweep {
		100% {
			transform: translateX(100%);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.uc-dots i,
		.uc-shimmer::after {
			animation: none;
		}
	}
</style>
