<script lang="ts">
	import A from '../app/analyses/[id]/+page.svelte';
	let { data } = $props();
</script>
<main class="mx-auto max-w-6xl p-8"><A data={data as any} form={null} /></main>
