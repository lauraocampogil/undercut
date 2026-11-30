<script lang="ts">
	import Db from '../app/database/+page.svelte';
	let { data } = $props();
</script>
<main class="mx-auto max-w-6xl p-8"><Db data={data as any} /></main>
