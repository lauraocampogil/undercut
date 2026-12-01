<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	// The members page: what the 3 member tabs give, the price, and the next round of doors.
	import { enhance } from '$app/forms';
	let { data, form } = $props();
	const lang = $derived((data.lang as 'en' | 'fr' | 'es') ?? 'en');
	const T = $derived(
		{
			en: { title: 'This part of Undercut is for members', sub: 'Your free account is for launching your app. Members get the rest, for €49 a month:', items: [['book', 'Breakdowns', 'Every 3 days, one app taken apart: why it works, its revenue, its exact marketing and what its users hate.'], ['bulb', 'Ideas', 'The idea of the day from bad reviews, and the gap of any market you type.'], ['rocket', 'Your app', 'Every Monday: the unhappy users of your competitors, a tactic from the latest breakdown and 3 tasks.'], ['megaphone', 'Your launch, all of it', 'A place in the weekly ranking, votes, feedback from builders and the launch kit.']], open: (n: number) => `The doors are open: ${n} seats left.`, closed: 'Members get in by rounds of 60 people.', next: (d: string) => `Next round: ${d}.`, join: 'Save my place for the next round', joined: 'Your place is saved. We’ll email you when the doors open.', place: (n: number) => `You are #${n} in line.`, back: '← Back to Launches' },
			fr: { title: 'Cette partie d’Undercut est réservée aux membres', sub: 'Votre compte gratuit sert à lancer votre app. Les membres ont le reste, pour 49 € par mois :', items: [['book', 'Breakdowns', 'Tous les 3 jours, une app décortiquée : pourquoi elle marche, ses revenus, son marketing exact et ce que ses utilisateurs détestent.'], ['bulb', 'Idées', 'L’idée du jour tirée des mauvais avis, et le trou de n’importe quel marché.'], ['rocket', 'Votre app', 'Chaque lundi : les utilisateurs mécontents de vos concurrents, une tactique du dernier breakdown et 3 tâches.'], ['megaphone', 'Votre lancement complet', 'Une place dans le classement de la semaine, des votes, les retours de builders et le kit de lancement.']], open: (n: number) => `Les portes sont ouvertes : ${n} places restantes.`, closed: 'Les membres entrent par vagues de 60 personnes.', next: (d: string) => `Prochaine vague : ${d}.`, join: 'Réserver ma place pour la prochaine vague', joined: 'Votre place est réservée. On vous écrit quand les portes s’ouvrent.', place: (n: number) => `Vous êtes n° ${n} dans la file.`, back: '← Retour aux Lancements' },
			es: { title: 'Esta parte de Undercut es para miembros', sub: 'Tu cuenta gratis sirve para lanzar tu app. Los miembros tienen el resto, por 49 € al mes:', items: [['book', 'Breakdowns', 'Cada 3 días, una app desmontada: por qué funciona, sus ingresos, su marketing exacto y lo que odian sus usuarios.'], ['bulb', 'Ideas', 'La idea del día sacada de las malas reseñas, y el hueco de cualquier mercado que escribas.'], ['rocket', 'Tu app', 'Cada lunes: los usuarios descontentos de tus competidores, una táctica del último breakdown y 3 tareas.'], ['megaphone', 'Tu lanzamiento completo', 'Un sitio en el ranking de la semana, votos, feedback de builders y el kit de lanzamiento.']], open: (n: number) => `Las puertas están abiertas: quedan ${n} plazas.`, closed: 'Los miembros entran por rondas de 60 personas.', next: (d: string) => `Próxima ronda: ${d}.`, join: 'Guardar mi sitio para la próxima ronda', joined: 'Tu sitio está guardado. Te escribimos cuando se abran las puertas.', place: (n: number) => `Eres el n.º ${n} de la lista.`, back: '← Volver a Lanzamientos' }
		}[lang]
	);
	const fmt = (d: string) => new Date(d).toLocaleDateString(lang, { day: 'numeric', month: 'long' });
	let busy = $state(false);
</script>

<svelte:head><title>{T.title} · Undercut</title></svelte:head>

<section class="flex max-w-3xl flex-col gap-6">
	<a href="/app/launches" class="text-sm text-muted hover:text-ink">{T.back}</a>
	<header class="flex flex-col gap-3 rounded-[28px] bg-ink p-6 text-white sm:p-10">
		<span class="self-start rounded-full bg-[#ffd76a] px-2.5 py-1 text-xs font-semibold text-black"><span class="inline-flex translate-y-[2px]"><Icon name="lock" size={15} /></span> {data.doors?.open ? T.open(data.doors.left) : T.closed}</span>
		<h1 class="text-[30px] leading-tight font-semibold tracking-tight sm:text-[38px]">{T.title}</h1>
		<p class="text-[16px] text-white/75">{T.sub}</p>
	</header>
	<div class="grid gap-3 sm:grid-cols-2">
		{#each T.items as [icon, title, text]}
			<div class="card flex flex-col gap-2 p-5"><span class="grid size-10 place-items-center rounded-xl bg-[#fff1c2] text-[#8a6100]"><Icon name={icon as any} size={20} /></span><p class="font-semibold">{title}</p><p class="text-sm leading-snug text-ink-2">{text}</p></div>
		{/each}
	</div>
	<div class="card flex flex-col items-start gap-3 p-6">
		{#if data.doors?.next && !data.doors.open}<p class="text-sm text-ink-2">{T.next(fmt(data.doors.next))}</p>{/if}
		{#if data.place || form?.joined}
			<p class="rounded-2xl bg-good-bg px-4 py-3 text-sm font-medium text-good">✓ {T.joined}{data.place ? ` ${T.place(data.place.place)}` : ''}</p>
		{:else}
			<form method="POST" action="?/join" use:enhance={() => { busy = true; return async ({ update }) => { await update(); busy = false; }; }}>
				<button class="btn btn-primary" disabled={busy}>{#if busy}<span class="uc-spin"></span>{:else}{T.join}{/if}</button>
			</form>
		{/if}
	</div>
</section>
