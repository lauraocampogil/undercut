<script lang="ts">
	import Account from '../app/settings/account/+page.svelte';
	import Billing from '../app/settings/billing/+page.svelte';
	let { data } = $props();
</script>
<main class="mx-auto flex max-w-5xl flex-col gap-10 p-8">
	<Account data={{ ...data.account, lang: data.lang }} form={null} />
	<Billing data={{ ...data.billing, lang: data.lang }} form={null} />
</main>
