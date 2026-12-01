<script lang="ts">
	import { page } from '$app/state';
	import Logo from '#lib/components/Logo.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { appT } from '#lib/app-i18n.ts';
	let { data, children } = $props();
	const L = $derived(appT(data.lang));

	let drawer = $state(false); // mobile sidebar
	$effect(() => {
		document.documentElement.style.overflow = drawer ? 'hidden' : '';
		return () => (document.documentElement.style.overflow = '');
	});
	let menu = $state(false);
	const path = $derived(page.url.pathname);
	const initial = (s: string) => s.trim().slice(0, 1).toUpperCase() || 'U';

	// Undercut: five tabs. Each one also lights up on the pages it leads to. A free account (made to launch an app)
	// opens Launches only: the other tabs show a lock and lead to the members page.
	const nav = $derived([
		{ href: '/app/breakdowns', label: L.nav.breakdowns, icon: 'book', also: ['/app/database', '/app/p'], members: true },
		{ href: '/app/analyses', label: L.nav.idea, icon: 'flame', also: ['/app/idea', '/app/start'], members: true },
		{ href: '/app/markets', label: L.nav.markets, icon: 'chart', also: [] as string[], members: true },
		{ href: '/app/launch', label: L.nav.launch, icon: 'rocket', also: [] as string[], members: true },
		{ href: '/app/launches', label: L.nav.launches, icon: 'megaphone', also: ['/app/story'], members: false }
	]);
	const isActive = (it: { href: string; also: string[] }) => [it.href, ...it.also].some((h) => path === h || path.startsWith(h + '/'));

	$effect(() => {
		path;
		drawer = false;
		menu = false;
	});
</script>

<div class="app-shell min-h-dvh lg:grid lg:grid-cols-[248px_1fr]">
	<!-- mobile top bar -->
	<header class="no-print sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-white/60 bg-white/50 px-4 py-3 backdrop-blur-xl lg:hidden">
		<button class="icon-btn" onclick={() => (drawer = true)} aria-label="Open menu"><Icon name="menu" /></button>
		<a href="/app"><Logo size={26} /></a>
		<span class="size-10"></span>
	</header>

	<!-- sidebar -->
	<aside class="no-print fixed inset-y-0 left-0 z-50 flex w-[272px] flex-col gap-1 overflow-y-auto border-r border-white/60 bg-white/80 px-3 py-4 backdrop-blur-2xl transition-transform lg:sticky lg:top-0 lg:z-40 lg:h-dvh lg:w-auto lg:translate-x-0 lg:bg-white/40" class:-translate-x-full={!drawer}>
		<div class="flex items-center justify-between px-2 pb-3">
			<a href="/app"><Logo /></a>
			<button class="icon-btn size-9 lg:hidden" onclick={() => (drawer = false)} aria-label="Close menu"><Icon name="x" /></button>
		</div>

		<nav class="mt-3 flex flex-col gap-0.5" aria-label="Main">
			{#each nav as it (it.href)}
				<a href={it.href} class="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] transition-colors {isActive(it) ? 'bg-black/[0.06] font-medium text-ink' : 'text-ink-2 hover:bg-black/[0.04]'}" aria-current={isActive(it) ? 'page' : undefined}>
					<Icon name={it.icon} />
					<span class="flex-1 truncate">{it.label}</span>
					{#if data.maker && it.members}<span class="text-muted" title={L.nav.members}><Icon name="lock" /></span>{/if}
				</a>
			{/each}
		</nav>

		<div class="mt-auto flex flex-col gap-2 pt-4">
			<!-- members give feedback: it decides what gets built next -->
			<a href="/app/feedback" class="rounded-2xl border bg-white p-4 text-sm {path === '/app/feedback' ? 'border-ink' : 'border-line'}">
				<span class="block font-medium">{L.feedback.nav}</span>
				<span class="mt-1 block text-xs leading-relaxed text-muted">{L.feedback.card}</span>
			</a>

			<!-- account & settings -->
			<div class="relative">
				{#if menu}
					<div class="absolute right-0 bottom-full left-0 z-40 mb-2 rounded-[20px] bg-white py-2 text-sm shadow-[0_20px_60px_-20px_rgba(0,0,0,.35)]">
						<a href="/app/settings/account" class="flex items-center gap-3 px-4 py-2 hover:bg-tile"><span class="grid w-6 place-items-center"><Icon name="cog" /></span>{L.nav.account}</a>
						<a href="/app/settings/billing" class="flex items-center gap-3 px-4 py-2 hover:bg-tile"><span class="grid w-6 place-items-center"><Icon name="bill" /></span>{L.nav.billing}</a>
						<div class="my-2 border-t border-line"></div>
						<form method="POST" action="/logout"><button class="flex w-full items-center gap-3 px-4 py-2 text-left hover:bg-tile"><span class="grid w-6 place-items-center"><Icon name="logout" /></span>{L.nav.logout}</button></form>
					</div>
				{/if}
				<button class="flex w-full items-center gap-3 rounded-2xl p-2 text-left text-sm hover:bg-white {menu ? 'bg-white' : ''}" onclick={() => (menu = !menu)} aria-expanded={menu} aria-label="Account and settings">
					<span class="grid size-9 shrink-0 place-items-center rounded-full bg-accent-soft text-xs font-semibold text-ink">{initial(data.account.name)}</span>
					<span class="min-w-0 flex-1"><span class="block truncate font-medium">{data.account.name}</span><span class="block truncate text-xs text-muted">{data.full ? L.nav.full : L.nav.free}</span></span>
					<Icon name="cog" size={15} />
				</button>
			</div>
		</div>
	</aside>

	{#if drawer}<button class="fixed inset-0 z-40 bg-black/30 lg:hidden" aria-label="Close menu" onclick={() => (drawer = false)}></button>{/if}
	{#if menu}<button class="fixed inset-0 z-30 cursor-default" aria-label="Close" onclick={() => (menu = false)}></button>{/if}

	<main class="min-w-0 px-4 py-6 sm:px-8 lg:py-10">
		<div class="mx-auto max-w-[1100px] pb-20">
			{@render children()}
		</div>
	</main>
</div>
