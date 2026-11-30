<script lang="ts">
	// dev only: replays a scan to check the animation without spending an analysis
	import { dev } from '$app/environment';
	import ScanScreen from '#lib/components/ScanScreen.svelte';
	import { appT } from '#lib/app-i18n.ts';
	const t = appT('es');
	const ic = 'https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/0b/5e/6e/0b5e6e4f-6f1b-7a8f-3d9b-1b5a8b5b6a7b/AppIcon.png/100x100bb.jpg';
	const m = (name: string) => ({ name, icon: '', genre: 'Productividad', rating: 4.5, count: 1000 });
	const sm = [{ text: 'La suscripción se renovó sin avisar y no hay forma de cancelar desde la app, muy frustrante', stars: 1, source: 'appstore' }, { text: 'Se queda congelada al abrir y pierdo las tareas del día, necesito que funcione offline', stars: 2, source: 'googleplay' }, { text: 'Me pide valorar la app antes de haberla usado, eso no tiene sentido', stars: 2, source: 'appstore' }];
	const plan: [number, any][] = [
		[900, { stage: 'product', app: m('Tiimo') }],
		[3500, { stage: 'competitors', competitors: [m('Todoist'), m('Sunsama'), m('Structured')] }],
		[4500, { stage: 'read', index: 2, kept: 200, sources: { appstore: 117, googleplay: 158, hackernews: 4 }, badShare: 38, samples: sm }],
		[5500, { stage: 'read', index: 0, kept: 600, sources: { appstore: 1315, googleplay: 212, hackernews: 9 }, badShare: 31, samples: sm }],
		[5800, { stage: 'read', index: 1, kept: 200, sources: { appstore: 2000, googleplay: 1200, github: 30 }, badShare: 22, samples: sm }],
		[6000, { stage: 'read', index: 3, kept: 200, sources: { appstore: 1500, googleplay: 1200 }, badShare: 27, samples: sm }],
		[6100, { stage: 'group', total: 1200 }],
		[16000, { stage: 'themes', labels: [{ label: 'Poder cancelar la suscripción desde la app', kind: 'pricing', n: 61 }, { label: 'Reembolsar las pruebas cobradas', kind: 'pricing', n: 44 }, { label: 'Dejar de pedir valoraciones al empezar', kind: 'ux', n: 30 }, { label: 'Modo sin conexión', kind: 'feature', n: 22 }, { label: 'Widgets en la pantalla de inicio', kind: 'feature', n: 15 }] }]
	];
	let events = $state<any[]>([]);
	let done = $state(false);
	const stop = Number(new URLSearchParams(typeof location !== 'undefined' ? location.search : '').get('stop') ?? 1e9);
	$effect(() => {
		if (!dev) return;
		const ids = plan.filter(([at]) => at <= stop).map(([at, e]) => setTimeout(() => (events = [...events, e]), at));
		return () => ids.forEach(clearTimeout);
	});
</script>

{#if dev}<main class="mx-auto max-w-5xl p-8"><ScanScreen {t} input="tiimo.co" {events} {done} /></main>{/if}
