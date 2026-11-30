<script lang="ts">
	import { page } from '$app/state';
	import { appT } from '#lib/app-i18n.ts';
	let { children } = $props();
	const S = $derived(appT(page.data.lang).settings);
	const tabs = $derived([
		{ href: '/app/settings/account', label: S.account },
		{ href: '/app/settings/billing', label: S.billing }
	]);
</script>

<h1 class="display text-4xl sm:text-5xl">{S.title}</h1>
<nav class="mt-5 flex w-fit gap-1 rounded-full bg-tile p-1">
	{#each tabs as tb (tb.href)}<a href={tb.href} class="rounded-full px-4 py-2 text-sm transition {page.url.pathname === tb.href ? 'bg-white font-medium shadow-sm' : 'text-ink-2 hover:text-ink'}">{tb.label}</a>{/each}
</nav>
<div class="mt-6">{@render children()}</div>
