<script lang="ts">
	import Home from '../app/analyses/+page.svelte';
	let { data } = $props();
</script>
<main class="mx-auto max-w-5xl p-8"><Home {data} form={null} /></main>
