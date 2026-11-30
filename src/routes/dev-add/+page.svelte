<script lang="ts">
	import Add from '../app/launch/+page.svelte';
	let { data } = $props();
</script>
<main class="mx-auto max-w-4xl p-8"><Add {data} form={null} /></main>
