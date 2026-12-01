<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	// A launch on its case study: the votes, and the feedback of builders (members comment, the founder answers).
	import { enhance } from '$app/forms';
	type C = { id: string; at: string; name: string; text: string; reply: { at: string; text: string } | null; mine: boolean };
	let { launch, comments, member, founder, signedIn, inApp, lang = 'en', slug, app, form = null }: { launch: { day: string; live: boolean; votes: number; mine: boolean; rank: number | null }; comments: C[]; member: boolean; founder: boolean; signedIn: boolean; inApp: boolean; lang?: string; slug: string; app: string; form?: any } = $props();
	const lg = $derived((['en', 'fr', 'es'].includes(lang) ? lang : 'en') as 'en' | 'fr' | 'es');
	const T = $derived(
		{
			en: { eyebrow: 'Launch', live: (n: number | null) => (n ? `Launched · #${n} this week` : 'Launched'), soon: (d: string) => `Launches on ${d}`, vote: 'Vote', voted: 'Voted', fb: 'Feedback from builders', fbSub: (a: string) => `What would you improve in ${a}? Would you pay for it? The founder reads every comment.`, ph: 'What would you improve? Would you pay for it?', send: 'Send', none: 'No comment yet. Be the first to give feedback.', reply: 'Answer', replyPh: 'Your answer…', founderTag: 'Founder', remove: 'Delete', membersOnly: 'Members vote and comment.', join: 'Become a member', signIn: 'Sign in to vote and comment', short: 'Write a little more.', tries: 'Too many comments. Wait a few minutes.' },
			fr: { eyebrow: 'Lancement', live: (n: number | null) => (n ? `Lancée · n° ${n} cette semaine` : 'Lancée'), soon: (d: string) => `Lancement le ${d}`, vote: 'Voter', voted: 'Voté', fb: 'Retours de builders', fbSub: (a: string) => `Qu’amélioreriez-vous dans ${a} ? La paieriez-vous ? Le fondateur lit chaque commentaire.`, ph: 'Qu’amélioreriez-vous ? La paieriez-vous ?', send: 'Envoyer', none: 'Pas encore de commentaire. Soyez le premier à donner votre avis.', reply: 'Répondre', replyPh: 'Votre réponse…', founderTag: 'Fondateur', remove: 'Supprimer', membersOnly: 'Les membres votent et commentent.', join: 'Devenir membre', signIn: 'Connectez-vous pour voter et commenter', short: 'Écrivez un peu plus.', tries: 'Trop de commentaires. Attendez quelques minutes.' },
			es: { eyebrow: 'Lanzamiento', live: (n: number | null) => (n ? `Lanzada · #${n} esta semana` : 'Lanzada'), soon: (d: string) => `Se lanza el ${d}`, vote: 'Votar', voted: 'Votado', fb: 'Feedback de builders', fbSub: (a: string) => `¿Qué mejorarías de ${a}? ¿Pagarías por ella? El founder lee cada comentario.`, ph: '¿Qué mejorarías? ¿Pagarías por ella?', send: 'Enviar', none: 'Todavía no hay comentarios. Sé el primero en dar tu opinión.', reply: 'Responder', replyPh: 'Tu respuesta…', founderTag: 'Founder', remove: 'Borrar', membersOnly: 'Los miembros votan y comentan.', join: 'Hazte miembro', signIn: 'Entra para votar y comentar', short: 'Escribe un poco más.', tries: 'Demasiados comentarios. Espera unos minutos.' }
		}[lg]
	);
	const fmt = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString(lg, { weekday: 'long', day: 'numeric', month: 'long' });
	const ago = (d: string) => new Date(d).toLocaleDateString(lg, { day: 'numeric', month: 'short' });
	const canTalk = $derived(member || founder);
	let busy = $state('');
	let replying = $state('');
	const go = (k: string) => () => {
		busy = k;
		return async ({ update }: { update: (o?: { reset?: boolean }) => Promise<void> }) => {
			await update();
			busy = '';
			replying = '';
		};
	};
</script>

<section id="launch" class="flex scroll-mt-20 flex-col gap-5 rounded-[28px] bg-white p-6 shadow-sm sm:p-8">
	<div class="flex flex-wrap items-center justify-between gap-4">
		<div class="flex flex-col gap-1.5">
			<p class="flex items-center gap-2 text-[11px] font-semibold text-[#8a6100] "><span class="grid size-6 place-items-center rounded-lg bg-[#fff1c2] text-[13px]"><span class="inline-flex translate-y-[2px]"><Icon name="rocket" size={15} /></span> </span>{T.eyebrow}</p>
			<h2 class="text-[22px] leading-tight font-semibold tracking-tight">{launch.live ? T.live(launch.rank) : T.soon(fmt(launch.day))}</h2>
		</div>
		{#if launch.live}
			{#if member}
				<form method="POST" action="?/vote" use:enhance={go('vote')}>
					<button class="flex items-center gap-2 rounded-2xl border-2 px-5 py-3 font-semibold transition-colors {launch.mine ? 'border-ink bg-ink text-white' : 'border-ink hover:bg-ink hover:text-white'}" disabled={busy === 'vote'}>▲ {launch.mine ? T.voted : T.vote} · {launch.votes}</button>
				</form>
			{:else}
				<span class="flex items-center gap-2 rounded-2xl border-2 border-line px-5 py-3 font-semibold text-muted">▲ {launch.votes}</span>
			{/if}
		{/if}
	</div>

	<div id="comments" class="flex scroll-mt-20 flex-col gap-4 border-t border-line pt-5">
		<div><p class="text-lg font-semibold"><span class="inline-flex translate-y-[2px]"><Icon name="chat" size={15} /></span> {T.fb} · {comments.length}</p><p class="text-sm text-muted">{T.fbSub(app)}</p></div>

		{#if canTalk}
			<form method="POST" action="?/comment" use:enhance={go('comment')} class="flex flex-col gap-2">
				<textarea name="text" class="input min-h-20" maxlength="1000" placeholder={T.ph} required></textarea>
				{#if form?.commentError}<p class="text-sm text-bad">{form.commentError === 'tries' ? T.tries : T.short}</p>{/if}
				<button class="btn btn-primary self-end" disabled={busy === 'comment'}>{#if busy === 'comment'}<span class="uc-spin"></span>{:else}{T.send}{/if}</button>
			</form>
		{:else}
			<div class="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-tile p-4 text-sm">
				<span class="text-ink-2"><span class="inline-flex translate-y-[2px]"><Icon name="lock" size={15} /></span> {T.membersOnly}</span>
				{#if signedIn}<a href={inApp ? '/app/members' : '/waitlist'} class="btn btn-primary">{T.join}</a>{:else}<a href="/login?next={encodeURIComponent(`/app/p/${slug}#comments`)}" class="btn btn-primary">{T.signIn}</a>{/if}
			</div>
		{/if}

		{#each comments as c (c.id)}
			<div class="flex flex-col gap-2 rounded-2xl bg-[#fafaf8] p-4">
				<div class="flex items-center gap-2 text-sm"><b class="font-semibold">{c.name}</b><span class="text-xs text-muted">· {ago(c.at)}</span>
					{#if c.mine}<form method="POST" action="?/remove" use:enhance={go(`rm-${c.id}`)} class="ml-auto"><input type="hidden" name="id" value={c.id} /><button class="text-xs text-muted underline">{T.remove}</button></form>{/if}
				</div>
				<p class="text-[15px] leading-relaxed whitespace-pre-line">{c.text}</p>
				{#if c.reply}
					<div class="mt-1 ml-4 rounded-xl bg-[#fff8e1] p-3 text-sm"><span class="mb-1 inline-block rounded-full bg-[#fff1c2] px-2 py-0.5 text-[11px] font-semibold text-[#8a6100]">{T.founderTag}</span><p class="leading-relaxed whitespace-pre-line">{c.reply.text}</p></div>
				{:else if founder}
					{#if replying === c.id}
						<form method="POST" action="?/reply" use:enhance={go(`r-${c.id}`)} class="flex flex-col gap-2">
							<input type="hidden" name="id" value={c.id} />
							<textarea name="text" class="input min-h-16" maxlength="1000" placeholder={T.replyPh} required></textarea>
							<button class="btn btn-primary self-end" disabled={busy === `r-${c.id}`}>{T.send}</button>
						</form>
					{:else}
						<button class="self-start text-sm font-medium underline" onclick={() => (replying = c.id)}>{T.reply}</button>
					{/if}
				{/if}
			</div>
		{:else}
			<p class="text-sm text-muted">{T.none}</p>
		{/each}
	</div>
</section>
