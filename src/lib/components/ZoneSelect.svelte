<script lang="ts">
	// The zone of Markets (North America, Europe, Asia…): a GET form, so the page reloads its numbers for those countries
	// without jumping back to the top. The same zone everywhere on the page.
	let { zones, zone, label = '' }: { zones: { key: string; name: string }[]; zone: string; label?: string } = $props();
</script>

<form method="GET" data-sveltekit-noscroll data-sveltekit-keepfocus class="relative" title={label}>
	<span class="sr-only">Zone</span>
	<select name="zona" value={zone} onchange={(e) => e.currentTarget.form?.requestSubmit()} class="appearance-none rounded-full border border-line bg-white py-2 pr-9 pl-4 text-sm font-medium hover:border-black/30 focus:border-ink focus:outline-none">
		{#each zones as z (z.key)}<option value={z.key}>App Store · {z.name}</option>{/each}
	</select>
	<span class="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-sm text-muted">▾</span>
</form>
