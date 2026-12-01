<script lang="ts">
	// Pages of 10 instead of an endless list: ‹ 1 2 3 … ›
	let { page = $bindable(0), total, size = 10, lang = 'en' }: { page?: number; total: number; size?: number; lang?: string } = $props();
	const pages = $derived(Math.max(1, Math.ceil(total / size)));
	const L = $derived({ en: { prev: 'Previous', next: 'Next', of: (a: number, b: number, n: number) => `${a}–${b} of ${n}` }, fr: { prev: 'Précédent', next: 'Suivant', of: (a: number, b: number, n: number) => `${a}–${b} sur ${n}` }, es: { prev: 'Anterior', next: 'Siguiente', of: (a: number, b: number, n: number) => `${a}–${b} de ${n}` } }[(['en', 'fr', 'es'].includes(lang) ? lang : 'en') as 'en' | 'fr' | 'es']);
	// the pages shown: first, last, and two around the current one
	const shown = $derived.by(() => {
		const out: (number | null)[] = [];
		for (let i = 0; i < pages; i++) {
			if (i === 0 || i === pages - 1 || Math.abs(i - page) <= 1) out.push(i);
			else if (out.at(-1) !== null) out.push(null);
		}
		return out;
	});
	const go = (i: number) => (page = Math.max(0, Math.min(pages - 1, i)));
</script>

{#if pages > 1}
	<nav class="flex flex-wrap items-center justify-between gap-3 text-sm" aria-label="Pages">
		<span class="text-muted">{L.of(page * size + 1, Math.min(total, (page + 1) * size), total)}</span>
		<span class="flex items-center gap-1">
			<button class="grid h-9 min-w-9 place-items-center rounded-full px-3 hover:bg-black/[0.06] disabled:opacity-30" disabled={page === 0} onclick={() => go(page - 1)} aria-label={L.prev}>‹</button>
			{#each shown as i, k (k)}
				{#if i === null}<span class="px-1 text-muted">…</span>{:else}<button class="grid size-9 place-items-center rounded-full {i === page ? 'bg-ink font-medium text-white' : 'hover:bg-black/[0.06]'}" onclick={() => go(i)} aria-current={i === page ? 'page' : undefined}>{i + 1}</button>{/if}
			{/each}
			<button class="grid h-9 min-w-9 place-items-center rounded-full px-3 hover:bg-black/[0.06] disabled:opacity-30" disabled={page >= pages - 1} onclick={() => go(page + 1)} aria-label={L.next}>›</button>
		</span>
	</nav>
{/if}
