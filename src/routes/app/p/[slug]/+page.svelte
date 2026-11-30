<script lang="ts">
	import CaseStudy from '../../../p/[slug]/+page.svelte';
	let { data, form } = $props();
</script>

<CaseStudy {data} {form} />
